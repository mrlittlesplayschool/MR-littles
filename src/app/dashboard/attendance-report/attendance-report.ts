import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { UiService } from '../../core/services/ui.service';
import { PROGRAMS, avatarColor, initials, programColor, todayISO } from '../../core/school';

type Mode = 'children' | 'staff';
type Range = 'month' | '6m' | '12m';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Attendance report.
 * Children: per term — days attended (present + late) out of working days since they joined.
 * Staff (owner): this month / last 6 months / last 12 months.
 */
@Component({
  selector: 'app-attendance-report',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './attendance-report.html',
  styleUrl: './attendance-report.scss',
})
export class AttendanceReportComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private ui = inject(UiService);

  readonly isOwner = this.auth.getUserRole() === 'owner';
  programs = PROGRAMS; initials = initials; avatarColor = avatarColor; programColor = programColor;

  mode = signal<Mode>('children');
  loading = signal(true);

  // Children
  terms = signal<any[]>([]);
  term = signal<any | null>(null);
  kids = signal<any[]>([]);
  program = signal('');
  shownKids = computed(() => this.kids().filter(k => !this.program() || k.program === this.program()));
  // Children who have left don't pull the class average down
  classAvg = computed(() => avg(this.shownKids().filter(k => k.status === 'Active')));

  // Staff
  range = signal<Range>('month');
  month = signal(todayISO().slice(0, 7));
  staff = signal<any[]>([]);
  staffInfo = signal<{ from: string; to: string; working_days: number } | null>(null);
  staffAvg = computed(() => avg(this.staff()));
  months = (() => {
    const out: { v: string; l: string }[] = [];
    const d = new Date(); d.setDate(1);
    for (let i = 0; i < 18; i++) {
      out.push({ v: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, l: `${MON[d.getMonth()]} ${d.getFullYear()}` });
      d.setMonth(d.getMonth() - 1);
    }
    return out;
  })();

  ngOnInit() { this.loadKids(); }

  setMode(m: Mode) {
    if (m === this.mode()) return;
    this.mode.set(m);
    m === 'staff' ? this.loadStaff() : this.loadKids();
  }

  loadKids(termId?: number) {
    this.loading.set(true);
    this.api.getTermReport(termId).subscribe({
      next: r => { this.terms.set(r.terms); this.term.set(r.term); this.kids.set(r.rows); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the attendance report.'); },
    });
  }

  private staffRange(): [string, string] {
    const today = todayISO();
    if (this.range() === 'month') {
      const [y, m] = this.month().split('-').map(Number);
      const last = new Date(y, m, 0).getDate();
      return [`${this.month()}-01`, `${this.month()}-${String(last).padStart(2, '0')}`];
    }
    const back = this.range() === '6m' ? 6 : 12;
    const d = new Date(today + 'T00:00:00'); d.setMonth(d.getMonth() - back); d.setDate(d.getDate() + 1);
    return [todayISO(d), today];
  }

  loadStaff() {
    const [from, to] = this.staffRange();
    this.loading.set(true);
    this.api.getStaffReport(from, to).subscribe({
      next: r => { this.staff.set(r.rows); this.staffInfo.set({ from: r.from, to: r.to, working_days: r.working_days }); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the staff report.'); },
    });
  }
  setRange(r: Range) { this.range.set(r); this.loadStaff(); }
  setMonth(m: string) { this.month.set(m); this.loadStaff(); }

  nice(iso: string) { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; }
  tone(p: number | null) { return p == null ? 'none' : p >= 85 ? 'good' : p >= 70 ? 'mid' : 'low'; }
  countKids(p: string) { return this.kids().filter(k => !p || k.program === p).length; }

  /** Download what's on screen as a CSV for Excel. */
  download() {
    const staff = this.mode() === 'staff';
    const list = staff ? this.staff() : this.shownKids();
    const head = staff ? ['Name', 'Role', 'Working days', 'Present', 'Late', 'Absent', 'Leave', 'Not marked', 'Attendance %']
                       : ['Name', 'Class', 'Joined', 'Working days', 'Present', 'Late', 'Absent', 'Not marked', 'Attendance %'];
    const rows = list.map(r => staff
      ? [r.name, r.staff_type, r.working_days, r.present, r.late, r.absent, r.leave, r.not_marked, r.percent ?? '']
      : [r.name, r.program, r.joined_on, r.working_days, r.present, r.late, r.absent, r.not_marked, r.percent ?? '']);
    const csv = [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const name = staff ? `staff-attendance-${this.staffInfo()?.from}-to-${this.staffInfo()?.to}.csv`
                       : `attendance-${this.term()?.name}-${this.term()?.academic_year}.csv`.replace(/\s+/g, '-');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
}

function avg(list: any[]) {
  const days = list.reduce((s, r) => s + r.working_days, 0);
  const att = list.reduce((s, r) => s + r.attended, 0);
  return days ? Math.round((att / days) * 1000) / 10 : null;
}

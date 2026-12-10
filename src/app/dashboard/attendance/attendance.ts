import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiService } from '../../core/services/ui.service';
import { PROGRAMS, avatarColor, initials, programColor, todayISO } from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';

type Mark = '' | 'present' | 'late' | 'absent' | 'leave';
type Mode = 'children' | 'staff';

interface Row {
  id: number;
  name: string;
  program: string;
  status: Mark;     // what's on screen
  saved: Mark;      // what the server has
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [DateField, FormsModule, RouterLink],
  templateUrl: './attendance.html',
  styleUrl: './attendance.scss'
})
export class AttendanceComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private perms = inject(PermissionService);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);

  readonly isOwner = this.auth.getUserRole() === 'owner';
  readonly canEdit = this.isOwner || this.perms.hasPermission('attendanceEdit');
  programs: readonly string[] = PROGRAMS;
  initials = initials; avatarColor = avatarColor; programColor = programColor;
  private childMarks: { value: Mark; label: string; key: string }[] = [
    { value: 'present', label: 'Present', key: 'P' },
    { value: 'late',    label: 'Late',    key: 'L' },
    { value: 'absent',  label: 'Absent',  key: 'A' },
  ];
  private staffMarks = [...this.childMarks, { value: 'leave' as Mark, label: 'Leave', key: 'Lv' }];

  /** Children (students) or Staff (teachers — owner only). */
  mode = signal<Mode>('children');
  get marks() { return this.mode() === 'staff' ? this.staffMarks : this.childMarks; }
  get who() { return this.mode() === 'staff' ? 'staff member' : 'student'; }

  today = todayISO();
  date = signal(todayISO());
  program = signal('');
  search = signal('');
  rows = signal<Row[]>([]);
  loading = signal(true);
  saving = signal(false);

  visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.rows().filter(r =>
      (!this.program() || r.program === this.program()) && (!q || r.name.toLowerCase().includes(q)));
  });
  count = (m: Mark) => this.visible().filter(r => r.status === m).length;
  dirty = computed(() => this.rows().filter(r => r.status !== r.saved));
  allMarked = computed(() => this.rows().length > 0 && this.rows().every(r => r.status));
  countFor = (p: string) => this.rows().filter(r => !p || r.program === p).length;

  get dateLabel() {
    const d = new Date(this.date() + 'T00:00:00');
    const label = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    return this.date() === this.today ? `Today · ${label}` : label;
  }
  get isSunday() { return new Date(this.date() + 'T00:00:00').getDay() === 0; }

  ngOnInit() {
    if (this.isOwner && this.route.snapshot.queryParamMap.get('who') === 'staff') this.mode.set('staff');
    this.load();
  }

  load() {
    this.loading.set(true);
    if (this.mode() === 'staff') { this.loadStaff(); return; }
    forkJoin({ students: this.api.getStudents(), records: this.api.getAttendance(this.date()) }).subscribe({
      next: ({ students, records }) => {
        const byStudent = new Map(records.map((r: any) => [r.student_id, r.status as Mark]));
        this.rows.set(students
          .filter((s: any) => (s.status || 'Active') === 'Active' || byStudent.has(s.id))
          .map((s: any) => {
            const st = (byStudent.get(s.id) || '') as Mark;
            return { id: s.id, name: s.name, program: s.program, status: st, saved: st };
          }));
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load attendance.'); }
    });
  }

  private loadStaff() {
    forkJoin({ teachers: this.api.getTeachers(), records: this.api.getStaffAttendance(this.date()) }).subscribe({
      next: ({ teachers, records }) => {
        const byTeacher = new Map(records.map((r: any) => [r.teacher_id, r.status as Mark]));
        this.rows.set(teachers.map((t: any) => {
          const st = (byTeacher.get(t.id) || '') as Mark;
          return { id: t.id, name: t.name, program: t.staff_type || 'Teacher', status: st, saved: st };
        }));
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load staff attendance.'); }
    });
  }

  async switchMode(m: Mode) {
    if (m === this.mode()) return;
    if (!(await this.discardOk())) return;
    this.mode.set(m);
    this.program.set('');
    this.search.set('');
    this.rows.set([]);
    this.load();
  }

  private async discardOk(): Promise<boolean> {
    if (!this.dirty().length) return true;
    return this.ui.confirm({
      title: 'Discard unsaved marks?',
      message: `You have ${this.dirty().length} unsaved change(s) for this day.`,
      confirmLabel: 'Discard', danger: true,
    });
  }

  async changeDate(next: string) {
    if (!next || next === this.date()) return;
    if (next > this.today) { this.ui.error('You can’t mark attendance for a future date.'); return; }
    if (!(await this.discardOk())) return;
    this.date.set(next);
    this.load();
  }

  shift(days: number) {
    const d = new Date(this.date() + 'T00:00:00');
    d.setDate(d.getDate() + days);
    this.changeDate(todayISO(d));
  }

  set(row: Row, m: Mark) {
    if (!this.canEdit) return;
    this.rows.update(list => list.map(r => r.id === row.id ? { ...r, status: r.status === m ? '' : m } : r));
  }

  markRest(m: Mark) {
    const ids = new Set(this.visible().filter(r => !r.status).map(r => r.id));
    if (!ids.size) { this.ui.toast('Everyone shown here is already marked.', 'info'); return; }
    this.rows.update(list => list.map(r => ids.has(r.id) ? { ...r, status: m } : r));
  }

  reset() { this.rows.update(list => list.map(r => ({ ...r, status: r.saved }))); }

  save() {
    const changed = this.dirty().filter(r => r.status);
    if (!changed.length) {
      this.ui.toast(this.dirty().length ? 'Clearing a mark isn’t saved — choose Present, Late or Absent.' : 'Nothing to save.', 'info');
      return;
    }
    this.saving.set(true);
    const req = this.mode() === 'staff'
      ? this.api.saveStaffAttendance(this.date(), changed.map(r => ({ teacher_id: r.id, status: r.status })))
      : this.api.saveAttendance(this.date(), changed.map(r => ({ student_id: r.id, status: r.status, remark: '' })));
    req.subscribe({
      next: () => {
        this.saving.set(false);
        const savedIds = new Set(changed.map(r => r.id));
        this.rows.update(list => list.map(r => savedIds.has(r.id) ? { ...r, saved: r.status } : r));
        this.ui.ok(`Attendance saved for ${changed.length} ${this.who}${changed.length === 1 ? '' : 's'}.`);
      },
      error: err => { this.saving.set(false); this.ui.errorFrom(err, 'Could not save attendance.'); }
    });
  }
}

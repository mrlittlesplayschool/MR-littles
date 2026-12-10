import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiService } from '../../core/services/ui.service';
import {
  PROGRAMS, avatarColor, initials, niceDate, programColor, rupees, rupeesShort, todayISO,
} from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';

const EVENT_TAGS = ['Event', 'Holiday', 'Meeting', 'Finance', 'Other'];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DateField, RouterLink, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private perms = inject(PermissionService);
  private ui = inject(UiService);

  readonly isOwner = this.auth.getUserRole() === 'owner';
  readonly firstName = (this.auth.getUser()?.name || '').split(' ')[0] || (this.isOwner ? 'there' : 'teacher');
  readonly can = (p: string) => this.isOwner || this.perms.hasPermission(p);
  readonly canAdmit = this.can('admissionAdd');
  readonly canCollect = this.can('feesCollect');

  loading = signal(true);
  students = signal<any[]>([]);
  fees = signal<any[]>([]);
  attendance = signal<any[]>([]);
  enquiries = signal<any[]>([]);
  events = signal<any[]>([]);

  // helpers for the template
  rupees = rupees; rupeesShort = rupeesShort; niceDate = niceDate;
  initials = initials; avatarColor = avatarColor; programColor = programColor;
  eventTags = EVENT_TAGS;

  // ── Derived numbers ─────────────────────────────
  activeStudents = computed(() => this.students().filter(s => (s.status || 'Active') === 'Active'));

  programs = computed(() => {
    const list = this.activeStudents();
    const names = [...PROGRAMS, ...new Set(list.map(s => s.program).filter(p => p && !PROGRAMS.includes(p)))];
    return names.map(name => {
      const count = list.filter(s => s.program === name).length;
      return { name, count, pct: list.length ? Math.round(count / list.length * 100) : 0, color: programColor(name) };
    }).filter(p => p.count || PROGRAMS.includes(p.name as any));
  });

  collected = computed(() => this.fees().reduce((s, f) => s + Number(f.paid_amount || 0), 0));
  outstanding = computed(() => this.fees().reduce((s, f) => s + Math.max(Number(f.total_fee || 0) - Number(f.paid_amount || 0), 0), 0));

  dueList = computed(() => this.fees()
    .map(f => ({ ...f, balance: Number(f.total_fee || 0) - Number(f.paid_amount || 0) }))
    .filter(f => f.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5));
  dueCount = computed(() => new Set(this.fees()
    .filter(f => Number(f.total_fee) > Number(f.paid_amount)).map(f => f.student_id)).size);

  present = computed(() => this.attendance().filter(a => a.status === 'present' || a.status === 'late').length);
  attendanceMarked = computed(() => this.attendance().length > 0);
  attendancePct = computed(() => this.attendance().length
    ? Math.round(this.present() / this.attendance().length * 100) : 0);

  newEnquiries = computed(() => this.enquiries().filter(e => e.status === 'New'));

  recentAdmissions = computed(() => [...this.students()]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '') || b.id - a.id)
    .slice(0, 5));

  get greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }

  // ── Event form ──────────────────────────────────
  showEventForm = false;
  savingEvent = false;
  newEvent = { title: '', event_date: '', tag: 'Event' };
  minDate = todayISO();

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    const safe = (obs: any) => obs.pipe(catchError(() => of([])));
    forkJoin({
      students:   this.can('studentsView')   ? safe(this.api.getStudents())   : of([]),
      fees:       this.can('feesView')       ? safe(this.api.getFees())       : of([]),
      attendance: this.can('attendanceView') ? safe(this.api.getAttendance(todayISO())) : of([]),
      enquiries:  this.can('enquiriesView')  ? safe(this.api.getEnquiries())  : of([]),
      events:     safe(this.api.getEvents()),
    }).subscribe((r: any) => {
      this.students.set(r.students);
      this.fees.set(r.fees);
      this.attendance.set(r.attendance);
      this.enquiries.set(r.enquiries);
      this.events.set(r.events);
      this.loading.set(false);
    });
  }

  openEventForm() {
    this.newEvent = { title: '', event_date: '', tag: 'Event' };
    this.showEventForm = true;
  }

  saveEvent() {
    if (!this.newEvent.title.trim()) return this.ui.error('Give the event a title.');
    if (!this.newEvent.event_date)   return this.ui.error('Pick a date for the event.');
    this.savingEvent = true;
    this.api.createEvent({ ...this.newEvent, title: this.newEvent.title.trim() }).subscribe({
      next: saved => {
        this.events.update(list => [...list, saved].sort((a, b) => String(a.event_date).localeCompare(String(b.event_date))));
        this.savingEvent = false;
        this.showEventForm = false;
        this.ui.ok('Event added.');
      },
      error: err => { this.savingEvent = false; this.ui.errorFrom(err, 'Could not save the event.'); }
    });
  }

  async deleteEvent(e: any) {
    const ok = await this.ui.confirm({ title: `Delete "${e.title}"?`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.deleteEvent(e.id).subscribe({
      next: () => { this.events.update(list => list.filter(x => x.id !== e.id)); this.ui.ok('Event deleted.'); },
      error: err => this.ui.errorFrom(err, 'Could not delete the event.')
    });
  }

  eventDay(raw: string) {
    const d = new Date(String(raw).slice(0, 10) + 'T00:00:00');
    return { day: d.getDate(), mon: d.toLocaleDateString('en-IN', { month: 'short' }), wk: d.toLocaleDateString('en-IN', { weekday: 'short' }) };
  }
  tagClass(tag: string) {
    return ({ Holiday: 'ui-badge--warn', Meeting: 'ui-badge--info', Finance: 'ui-badge--ok' } as any)[tag] || '';
  }
}

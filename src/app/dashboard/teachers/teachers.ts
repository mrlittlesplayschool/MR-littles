import { ChangeDetectorRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { PROGRAMS, avatarColor, cleanPhone, initials, isMobile, programColor, rupees } from '../../core/school';
import { NotifyResultComponent, NotifyResult } from '../../shared/notify-result/notify-result';

/**
 * Access a teacher can be given. Each switch is checked by the API too.
 * Raising bills, prices, staff and expenses stay with the owner.
 */
const ACCESS = [
  { key: 'studentsView',   label: 'See students',        hint: 'Names, parents and phone numbers' },
  { key: 'admissionAdd',   label: 'New admissions',      hint: 'Admit children and take the admission payment', needs: 'studentsView' },
  { key: 'attendanceView', label: 'See attendance',      hint: 'Children’s attendance' },
  { key: 'attendanceEdit', label: 'Mark attendance',     hint: 'Needs “See attendance”', needs: 'attendanceView' },
  { key: 'feesView',       label: 'See fees',            hint: 'Bills and balances' },
  { key: 'feesCollect',    label: 'Collect fees',        hint: 'Record payments on bills. Needs “See fees”', needs: 'feesView' },
  { key: 'enquiriesView',  label: 'See enquiries',       hint: '' },
  { key: 'enquiriesEdit',  label: 'Handle enquiries',    hint: 'Add, update and delete', needs: 'enquiriesView' },
  { key: 'reportsView',    label: 'See analytics',       hint: 'Money in and out, admissions' },
];
/** Teachers sign in; care takers are on the payroll only (name, mobile, salary). */
export const CARE_TAKER = 'Care Taker';

function emptyPermissions(): Record<string, boolean> {
  return {
    studentsView: true, studentsEdit: false, attendanceView: true, attendanceEdit: true,
    feesView: false, feesEdit: false, feeStructureView: false, feeStructureEdit: false,
    enquiriesView: false, enquiriesEdit: false, teachersView: false, teachersEdit: false,
    reportsView: false, admissionAdd: false, feesCollect: false, fullAccess: false,
  };
}

@Component({
  selector: 'app-teachers',
  standalone: true,
  imports: [NotifyResultComponent, FormsModule, RouterLink],
  templateUrl: './teachers.html',
  styleUrl: './teachers.scss'
})
export class TeachersComponent implements OnInit {
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private ui = inject(UiService);

  access = ACCESS; CARE_TAKER = CARE_TAKER; programs: readonly string[] = PROGRAMS;
  rupees = rupees; initials = initials; avatarColor = avatarColor; programColor = programColor;
  Number = Number;
  thisMonth = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  teachers = signal<any[]>([]);
  /** This month's attendance per teacher id: { present, late, absent, leave }. */
  monthAttendance = signal<Record<number, any>>({});
  thisMonthName = new Date().toLocaleDateString('en-IN', { month: 'long' });
  loading = signal(true);
  search = signal('');

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.teachers().filter(t => !q || [t.name, t.email, t.staff_type, t.program, t.phone].some(v => (v || '').toLowerCase().includes(q)));
  });
  payroll = computed(() => this.teachers().reduce((s, t) => s + Number(t.salary || 0), 0));
  unpaid = computed(() => this.teachers().filter(t => t.salary_status !== 'Paid' && Number(t.salary) > 0));
  unpaidTotal = computed(() => this.unpaid().reduce((s, t) => s + Number(t.salary || 0), 0));

  isCareTaker = (t: any) => t?.staff_type === CARE_TAKER;
  /** "Little Explorers, Little Juniors" → ['Little Explorers', 'Little Juniors'] */
  classesOf = (t: any): string[] => String(t?.program || '').split(',').map(x => x.trim()).filter(Boolean);
  toggleClass(p: string, on: boolean) {
    const set = new Set<string>(this.form.programs);
    on ? set.add(p) : set.delete(p);
    this.form.programs = this.programs.filter(x => set.has(x));   // keep the usual order
  }
  careTakers = computed(() => this.teachers().filter(t => this.isCareTaker(t)).length);

  accessSummary(t: any): string[] {
    const p = t.permissions || {};
    return ACCESS.filter(a => p[a.key]).map(a => a.label);
  }

  ngOnInit() { this.load(); this.loadOwners(); }

  // ── Owners (full access, sign in with Google) ──
  owners = signal<any[]>([]);
  ownerForm = { name: '', email: '' };
  ownerFormOpen = false;
  ownerError = '';
  ownerSaving = false;

  loadOwners() {
    this.api.getOwners().subscribe({ next: l => this.owners.set(l), error: () => {} });
  }

  saveOwner() {
    const name = this.ownerForm.name.trim(), email = this.ownerForm.email.trim().toLowerCase();
    if (!name) { this.ownerError = 'Enter their name.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { this.ownerError = 'Enter a valid Gmail address.'; return; }
    this.ownerSaving = true; this.ownerError = '';
    this.api.addOwner({ name, email }).subscribe({
      next: () => {
        this.ownerSaving = false; this.ownerFormOpen = false; this.ownerForm = { name: '', email: '' };
        this.ui.ok(`${name} is now an owner. They sign in with Google using ${email}.`);
        this.loadOwners();
      },
      error: err => { this.ownerSaving = false; this.ownerError = err?.error?.error || 'Could not add the owner.'; this.cdr.markForCheck(); }
    });
  }

  async removeOwner(o: any) {
    const ok = await this.ui.confirm({
      title: `Remove ${o.name} as owner?`,
      message: `${o.email} loses all access straight away. Anything they recorded is kept.`,
      confirmLabel: 'Remove owner', danger: true,
    });
    if (!ok) return;
    this.api.removeOwner(o.id).subscribe({
      next: () => { this.owners.update(l => l.filter(x => x.id !== o.id)); this.ui.ok(`${o.name} is no longer an owner.`); },
      error: err => this.ui.errorFrom(err, 'Could not remove the owner.')
    });
  }

  load() {
    this.loading.set(true);
    this.api.getTeachers().subscribe({
      next: l => { this.teachers.set(l); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load teachers.'); }
    });
    this.api.getStaffAttendanceSummary().subscribe({
      next: r => this.monthAttendance.set(Object.fromEntries(r.rows.map(x => [x.teacher_id, x]))),
      error: () => {}   // the cards still work without it
    });
  }

  /** Shown after a salary is marked paid: email result + WhatsApp button. */
  salaryResult = signal<{ name: string; amount: number; notify: NotifyResult | null; careTaker: boolean } | null>(null);

  async markPaid(t: any) {
    const ok = await this.ui.confirm({
      title: `Mark ${t.name}'s salary as paid?`,
      message: `${rupees(t.salary)} for ${this.thisMonth}. It's also added to Expenses as a Salary expense.`,
      confirmLabel: 'Mark as paid',
    });
    if (!ok) return;
    this.api.updateSalary(t.id, this.thisMonth).subscribe({
      next: (res: any) => {
        this.teachers.update(l => l.map(x => x.id === t.id ? { ...x, salary_status: 'Paid', salary_month: this.thisMonth } : x));
        this.salaryResult.set({ name: t.name, amount: Number(t.salary), notify: res?.notify || null, careTaker: this.isCareTaker(t) });
      },
      error: err => this.ui.errorFrom(err, 'Could not record the salary.')
    });
  }

  async remove(t: any) {
    const ok = await this.ui.confirm({
      title: `Remove ${t.name}?`,
      message: this.isCareTaker(t) ? 'They’re removed from staff and payroll. Past salary expenses are kept.'
        : 'Their login stops working straight away. Attendance they marked is kept.',
      confirmLabel: 'Remove', danger: true,
    });
    if (!ok) return;
    this.api.deleteTeacher(t.id).subscribe({
      next: () => { this.teachers.update(l => l.filter(x => x.id !== t.id)); this.ui.ok(`${t.name} was removed.`); },
      error: err => this.ui.errorFrom(err, 'Could not remove the teacher.')
    });
  }

  // ── Add / edit ──
  showForm = false;
  editId: number | null = null;
  form: any = {};
  perms: Record<string, boolean> = emptyPermissions();
  showPassword = false;
  changePassword = false;
  formError = '';
  saving = false;

  openAdd() {
    this.editId = null;
    this.form = { type: 'Teacher', name: '', email: '', phone: '', programs: [] as string[], salary: null, password: '' };
    this.perms = emptyPermissions();
    this.changePassword = true;
    this.showPassword = false;
    this.formError = '';
    this.showForm = true;
  }

  openEdit(t: any) {
    this.editId = t.id;
    this.form = { type: t.staff_type || 'Teacher', name: t.name, email: t.email || '', phone: t.phone || '', programs: this.classesOf(t), salary: Number(t.salary) || null, password: '' };
    this.perms = { ...emptyPermissions(), ...(t.permissions || {}) };
    this.changePassword = false;
    this.showPassword = false;
    this.formError = '';
    this.showForm = true;
  }

  toggle(key: string, on: boolean) {
    this.perms[key] = on;
    const a = ACCESS.find(x => x.key === key)!;
    if (on && a.needs) this.perms[a.needs] = true;                         // "mark" needs "see"
    if (!on) ACCESS.filter(x => x.needs === key).forEach(x => this.perms[x.key] = false);
    this.perms['fullAccess'] = false;   // retired: every ability is its own switch now
  }

  generatePassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const bytes = crypto.getRandomValues(new Uint32Array(12));
    this.form.password = Array.from(bytes, b => chars[b % chars.length]).join('');
    this.showPassword = true;
  }

  copyPassword() {
    navigator.clipboard.writeText(this.form.password).then(() => this.ui.ok('Password copied — share it with the teacher.'));
  }

  save() {
    const f = this.form;
    if (f.type === CARE_TAKER) return this.saveCareTaker();
    if (!f.name.trim()) { this.formError = 'Enter the teacher’s name.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) { this.formError = 'Enter a valid email — it’s their login.'; return; }
    if (f.phone && !isMobile(f.phone)) { this.formError = 'Enter a 10-digit mobile number.'; return; }
    if ((this.changePassword || !this.editId) && (f.password || '').length < 8) { this.formError = 'The password needs at least 8 characters.'; return; }
    if (f.salary !== null && f.salary !== '' && Number(f.salary) < 0) { this.formError = 'Salary can’t be negative.'; return; }

    const body: any = {
      name: f.name.trim(), email: f.email.trim().toLowerCase(), phone: cleanPhone(f.phone) || null,
      program: f.programs.length ? f.programs.join(', ') : '', salary: f.salary === null || f.salary === '' ? 0 : Number(f.salary),
      permissions: this.perms,
    };
    if (this.changePassword || !this.editId) body.password = f.password;

    this.saving = true;
    const req = this.editId ? this.api.updateTeacher(this.editId, body) : this.api.createTeacher(body);
    req.subscribe({
      next: () => {
        this.saving = false; this.showForm = false;
        this.ui.ok(this.editId ? 'Teacher updated.' : `${body.name} can now sign in at the teacher login.`);
        this.load();
      },
      error: err => { this.saving = false; this.formError = err?.error?.error || 'Could not save the teacher.'; this.cdr.markForCheck(); }
    });
  }

  /** Care taker: name, mobile and salary only — no login, no email. */
  private saveCareTaker() {
    const f = this.form;
    if (!f.name.trim()) { this.formError = 'Enter the care taker’s name.'; return; }
    if (!isMobile(f.phone)) { this.formError = 'Enter a 10-digit mobile number.'; return; }
    if (f.salary !== null && f.salary !== '' && Number(f.salary) < 0) { this.formError = 'Salary can’t be negative.'; return; }
    const body = {
      staff_type: CARE_TAKER, name: f.name.trim(), phone: cleanPhone(f.phone),
      salary: f.salary === null || f.salary === '' ? 0 : Number(f.salary),
    };
    this.saving = true;
    const req = this.editId ? this.api.updateTeacher(this.editId, body) : this.api.createTeacher(body);
    req.subscribe({
      next: () => {
        this.saving = false; this.showForm = false;
        this.ui.ok(this.editId ? 'Care taker updated.' : `${body.name} was added as a care taker.`);
        this.load();
      },
      error: err => { this.saving = false; this.formError = err?.error?.error || 'Could not save the care taker.'; this.cdr.markForCheck(); }
    });
  }
}

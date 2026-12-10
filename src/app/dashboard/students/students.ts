import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiService } from '../../core/services/ui.service';
import {
  PROGRAMS, avatarColor, cleanPhone, downloadCsv, feeBadge, initials, isMobile, niceDate,
  programColor, rupees, todayISO,
} from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';
import { studentCode } from '../../shared/student-id';

const STATUSES = ['Active', 'Inactive', 'Graduated', 'Withdrawn'];

/**
 * Student list + profile drawer.
 * New students are added on the Admission page; money is changed only on the
 * Fees page (so every rupee has a payment record). Here you look people up
 * and edit their details.
 */
@Component({
  selector: 'app-students',
  standalone: true,
  imports: [DateField, FormsModule, RouterLink],
  templateUrl: './students.html',
  styleUrl: './students.scss'
})
export class StudentsComponent implements OnInit {
  /** Date-of-birth calendar opens around a typical playschool age (3 years ago). */
  readonly dobOpenAt = (() => { const d = new Date(); return `${d.getFullYear() - 3}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; })();
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private perms = inject(PermissionService);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);

  readonly isOwner = this.auth.getUserRole() === 'owner';
  readonly canEdit = this.isOwner;               // the API only lets the owner edit students
  readonly canSeeFees = this.isOwner || this.perms.hasPermission('feesView');
  readonly canAdmit = this.isOwner || this.perms.hasPermission('admissionAdd');
  readonly canCollect = this.isOwner || this.perms.hasPermission('feesCollect');

  programs: readonly string[] = PROGRAMS;
  Number = Number;
  statuses = STATUSES;
  rupees = rupees; niceDate = niceDate; initials = initials;
  avatarColor = avatarColor; programColor = programColor; feeBadge = feeBadge;

  students = signal<any[]>([]);
  loading = signal(true);

  // filters
  search = signal('');
  readonly studentCode = studentCode;
  program = signal('');
  feeFilter = signal<'' | 'due' | 'paid'>('');
  showLeft = signal(false);

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.students().filter(s => {
      const active = (s.status || 'Active') === 'Active';
      if (this.showLeft() ? active : !active) return false;
      if (this.program() && s.program !== this.program()) return false;
      if (this.feeFilter() === 'due' && !(Number(s.remaining) > 0)) return false;
      if (this.feeFilter() === 'paid' && Number(s.remaining) > 0) return false;
      if (!q) return true;
      return [s.name, studentCode(s.id), s.parent_name, s.phone, s.emergency_phone].some(v => (v || '').toLowerCase().includes(q));
    });
  });

  countFor(program: string) {
    return this.students().filter(s => (s.status || 'Active') === 'Active' && (!program || s.program === program)).length;
  }
  leftCount = computed(() => this.students().filter(s => (s.status || 'Active') !== 'Active').length);

  // drawer
  selected = signal<any | null>(null);
  detailLoading = signal(false);
  editing = false;
  saving = false;
  form: any = {};
  errors: Record<string, string> = {};
  maxDob = todayISO();

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    if (q.get('program')) this.program.set(q.get('program')!);
    this.load(q.get('id') ? Number(q.get('id')) : null);
  }

  load(openId: number | null = null) {
    this.loading.set(true);
    this.api.getStudents().subscribe({
      next: list => {
        this.students.set(list);
        this.loading.set(false);
        if (openId) { const s = list.find(x => x.id === openId); if (s) this.open(s); }
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load students.'); }
    });
  }

  age(s: any): string {
    if (!s.dob) return s.age ? String(s.age) : '';
    const b = new Date(String(s.dob).slice(0, 10) + 'T00:00:00');
    const now = new Date();
    let m = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
    if (now.getDate() < b.getDate()) m--;
    if (m < 0) return '';
    return m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr ${m % 12 ? (m % 12) + ' mo' : ''}`.trim();
  }

  paidPct(s: any) {
    const t = Number(s.total_fees) || 0;
    return t ? Math.min(100, Math.round(Number(s.total_paid || 0) / t * 100)) : 0;
  }

  // ── Drawer ──────────────────────────────────────
  open(s: any) {
    this.editing = false;
    this.selected.set(s);
    this.detailLoading.set(true);
    this.api.getStudent(s.id).subscribe({
      next: full => { if (this.selected()?.id === s.id) this.selected.set(full); this.detailLoading.set(false); },
      error: () => this.detailLoading.set(false)
    });
  }
  close() { this.selected.set(null); this.editing = false; }

  firstOpenBill(s: any) {
    return (s.fees || []).find((f: any) => Number(f.total_fee) > Number(f.paid_amount));
  }

  startEdit() {
    const s = this.selected();
    this.form = {
      // Older records without separate parts: first word / the rest
      first_name: s.first_name ?? (s.name || '').trim().split(/\s+/)[0] ?? '',
      last_name: s.first_name != null ? (s.last_name || '') : (s.name || '').trim().split(/\s+/).slice(1).join(' '),
      dob: s.dob ? String(s.dob).slice(0, 10) : '',
      program: s.program || '',
      parent_name: s.parent_name || '',
      phone: s.phone || '',
      emergency_phone: s.emergency_phone || '',
      parent_email: s.parent_email || '',
      address: s.address || '',
      status: s.status || 'Active',
    };
    this.errors = {};
    this.editing = true;
  }

  validate() {
    const e: Record<string, string> = {};
    if (!this.form.first_name.trim()) e['first_name'] = 'Enter the child’s first name.';
    if (!this.form.parent_name.trim()) e['parent_name'] = 'Enter a parent’s name.';
    if (!isMobile(this.form.phone)) e['phone'] = 'Enter a 10-digit mobile number.';
    if (this.form.emergency_phone && !isMobile(this.form.emergency_phone)) e['emergency_phone'] = 'Enter a 10-digit mobile number.';
    if (!this.form.parent_email.trim()) e['parent_email'] = 'Enter the parent’s email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(this.form.parent_email.trim())) e['parent_email'] = 'That email address doesn’t look right.';
    this.errors = e;
    return !Object.keys(e).length;
  }

  save() {
    if (!this.validate()) return;
    const id = this.selected().id;
    const body = {
      ...this.form,
      first_name: this.form.first_name.replace(/\s+/g, ' ').trim(),
      last_name: this.form.last_name.replace(/\s+/g, ' ').trim(),
      parent_name: this.form.parent_name.trim(),
      phone: cleanPhone(this.form.phone),
      emergency_phone: cleanPhone(this.form.emergency_phone),
      parent_email: this.form.parent_email.trim(),
      address: this.form.address.trim(),
      dob: this.form.dob || null,
    };
    this.saving = true;
    this.api.updateStudent(id, body).subscribe({
      next: res => {
        this.saving = false;
        this.editing = false;
        const updated = res.data;
        this.students.update(list => list.map(x => x.id === id ? updated : x));
        this.selected.update(cur => ({ ...cur, ...updated }));
        this.ui.ok('Student details saved.');
      },
      error: err => { this.saving = false; this.ui.errorFrom(err, 'Could not save the changes.'); }
    });
  }

  async remove() {
    const s = this.selected();
    const ok = await this.ui.confirm({
      title: `Delete ${s.name}?`,
      message: 'This permanently removes the student with their attendance, bills and payment history. ' +
               'If they have left the school, set their status to “Withdrawn” instead to keep the records.',
      confirmLabel: 'Delete permanently',
      danger: true,
    });
    if (!ok) return;
    this.api.deleteStudent(s.id).subscribe({
      next: () => {
        this.students.update(list => list.filter(x => x.id !== s.id));
        this.close();
        this.ui.ok(`${s.name} was deleted.`);
      },
      error: err => this.ui.errorFrom(err, 'Could not delete the student.')
    });
  }

  exportCsv() {
    downloadCsv(`students-${todayISO()}.csv`, [
      ['Name', 'Program', 'Date of birth', 'Parent', 'Mobile', 'Emergency', 'Address', 'Status', 'Total fees', 'Paid', 'Balance'],
      ...this.filtered().map(s => [
        s.name, s.program, s.dob ? String(s.dob).slice(0, 10) : '', s.parent_name, s.phone, s.emergency_phone,
        s.address, s.status || 'Active', s.total_fees, s.total_paid, s.remaining,
      ]),
    ]);
  }
}

import { ChangeDetectorRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiService } from '../../core/services/ui.service';
import { PROGRAMS, avatarColor, cleanPhone, initials, isMobile, niceDate, programColor } from '../../core/school';

const STAGES = [
  { value: 'New',             cls: 'ui-badge--info' },
  { value: 'Contacted',       cls: 'ui-badge--warn' },
  { value: 'Visit Scheduled', cls: 'ui-badge--warn' },
  { value: 'Visited',         cls: 'ui-badge--warn' },
  { value: 'Converted',       cls: 'ui-badge--ok' },
  { value: 'Not Interested',  cls: '' },
];
const SOURCES = ['Walk-in', 'Phone', 'WhatsApp', 'Referral', 'Website', 'Instagram', 'Other'];

@Component({
  selector: 'app-enquiries',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './enquiries.html',
  styleUrl: './enquiries.scss'
})
export class EnquiriesComponent implements OnInit {
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private auth = inject(AuthService);
  private perms = inject(PermissionService);
  private ui = inject(UiService);
  private router = inject(Router);

  readonly isOwner = this.auth.getUserRole() === 'owner';
  readonly canEdit = this.isOwner || this.perms.hasPermission('enquiriesEdit');
  readonly canAdmit = this.isOwner || this.perms.hasPermission('admissionAdd');
  stages = STAGES; sources = SOURCES; programs: readonly string[] = PROGRAMS;
  initials = initials; avatarColor = avatarColor; programColor = programColor; niceDate = niceDate;

  list = signal<any[]>([]);
  loading = signal(true);
  stage = signal('open');
  search = signal('');

  isOpen = (e: any) => !['Converted', 'Enrolled', 'Not Interested', 'Closed'].includes(e.status);
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.list().filter(e =>
      (this.stage() === 'all' || (this.stage() === 'open' ? this.isOpen(e) : e.status === this.stage())) &&
      (!q || [e.parent_name, e.child_name, e.phone].some(v => (v || '').toLowerCase().includes(q))));
  });
  count = (st: string) => this.list().filter(e => st === 'all' ? true : st === 'open' ? this.isOpen(e) : e.status === st).length;
  badge = (st: string) => STAGES.find(s => s.value === st)?.cls ?? '';

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.api.getEnquiries().subscribe({
      next: l => { this.list.set(l); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load enquiries.'); }
    });
  }

  daysAgo(raw: string) {
    const d = Math.floor((Date.now() - new Date(raw).getTime()) / 864e5);
    return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : niceDate(raw);
  }

  whatsapp(e: any) {
    const p = cleanPhone(e.phone);
    if (p.length !== 10) return null;
    const text = `Hello ${e.parent_name || ''}, thank you for your interest in MR. Littles Playschool` +
      `${e.child_name ? ' for ' + e.child_name : ''}. When would be a good time to visit us?`;
    return `https://wa.me/91${p}?text=${encodeURIComponent(text)}`;
  }

  setStatus(e: any, status: string) {
    const prev = e.status;
    this.list.update(l => l.map(x => x.id === e.id ? { ...x, status } : x));
    this.api.updateEnquiryStatus(e.id, status).subscribe({
      next: () => this.ui.ok(`Marked as ${status}.`),
      error: err => {
        this.list.update(l => l.map(x => x.id === e.id ? { ...x, status: prev } : x));
        this.ui.errorFrom(err, 'Could not update the status.');
      }
    });
  }

  /** Opens the admission form filled in from this enquiry; it's marked Converted once the admission is saved. */
  admit(e: any) {
    this.router.navigate(['/dashboard/admission'], { queryParams: {
      enquiry: e.id, child: e.child_name || null, parent: e.parent_name || null,
      phone: cleanPhone(e.phone) || null, program: PROGRAMS.includes(e.program) ? e.program : null,
    }});
  }

  async remove(e: any) {
    const ok = await this.ui.confirm({ title: `Delete the enquiry from ${e.parent_name || e.phone}?`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.deleteEnquiry(e.id).subscribe({
      next: () => { this.list.update(l => l.filter(x => x.id !== e.id)); this.ui.ok('Enquiry deleted.'); },
      error: err => this.ui.errorFrom(err, 'Could not delete the enquiry.')
    });
  }

  // ── Add ──
  showForm = false;
  saving = false;
  form: any = {};
  formError = '';

  openForm() {
    this.form = { parent_name: '', phone: '', child_name: '', child_age: '', program: '', source: 'Walk-in', message: '' };
    this.formError = '';
    this.showForm = true;
  }

  save() {
    if (!this.form.parent_name.trim()) { this.formError = 'Enter the parent’s name.'; return; }
    if (!isMobile(this.form.phone)) { this.formError = 'Enter a 10-digit mobile number.'; return; }
    this.saving = true;
    this.api.createEnquiry({ ...this.form, phone: cleanPhone(this.form.phone) }).subscribe({
      next: e => { this.saving = false; this.showForm = false; this.list.update(l => [e, ...l]); this.stage.set('open'); this.ui.ok('Enquiry added.'); },
      error: err => { this.saving = false; this.formError = err?.error?.error || 'Could not save the enquiry.'; this.cdr.markForCheck(); }
    });
  }
}

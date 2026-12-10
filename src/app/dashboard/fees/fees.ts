import { ChangeDetectorRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth';
import { PermissionService } from '../../core/services/permission.service';
import { UiService } from '../../core/services/ui.service';
import {
  PROGRAMS, avatarColor, cleanPhone, downloadCsv, initials, niceDate, programColor, rupees, rupeesShort, todayISO,
} from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';
import { NotifyResultComponent, NotifyResult } from '../../shared/notify-result/notify-result';

type View = '' | 'due' | 'overdue' | 'paid';

const METHODS = ['Cash', 'UPI', 'Card', 'Bank transfer', 'Cheque'];
const BILL_ITEMS = [
  { value: 'term',            label: 'Term fee' },
  { value: 'daycare-monthly', label: 'Daycare · month' },
  { value: 'daycare-yearly',  label: 'Daycare · year' },
  { value: 'other',           label: 'Other' },
];

@Component({
  selector: 'app-fees',
  standalone: true,
  imports: [NotifyResultComponent, DateField, FormsModule, RouterLink],
  templateUrl: './fees.html',
  styleUrl: './fees.scss'
})
export class FeesComponent implements OnInit {
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private auth = inject(AuthService);
  private perms = inject(PermissionService);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly isOwner = this.auth.getUserRole() === 'owner';   // only the owner raises or deletes bills (API rule)
  readonly canCollect = this.isOwner || this.perms.hasPermission('feesCollect');
  programs: readonly string[] = PROGRAMS;
  methods = METHODS;
  billItems = BILL_ITEMS;
  Math = Math;
  rupees = rupees; rupeesShort = rupeesShort; niceDate = niceDate;
  initials = initials; avatarColor = avatarColor; programColor = programColor;
  today = todayISO();

  bills = signal<any[]>([]);
  students = signal<any[]>([]);
  prices = signal<any>(null);
  loading = signal(true);

  search = signal('');
  view = signal<View>('');
  program = signal('');

  // ── Derived ──────────────────────────────────────
  private enrich(f: any) {
    const total = Number(f.total_fee) || 0;
    const paid = Number(f.paid_amount) || 0;
    const balance = Math.max(total - paid, 0);
    const due = f.due_date ? String(f.due_date).slice(0, 10) : '';
    const overdue = balance > 0 && !!due && due < this.today;
    const label = f.fee_plan === 'Total Payment' || !f.fee_plan ? 'Admission package' : f.fee_plan;
    return { ...f, total, paid, balance, due, overdue, label, pct: total ? Math.round(paid / total * 100) : 0 };
  }
  rows = computed(() => this.bills().map(f => this.enrich(f)));

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.rows().filter(f => {
      if (this.program() && f.program !== this.program()) return false;
      if (this.view() === 'due' && !(f.balance > 0)) return false;
      if (this.view() === 'overdue' && !f.overdue) return false;
      if (this.view() === 'paid' && f.balance > 0) return false;
      if (!q) return true;
      return [f.student_name, f.parent_name, f.phone, f.month].some(v => (v || '').toLowerCase().includes(q));
    }).sort((a, b) => (Number(b.overdue) - Number(a.overdue)) || (b.balance > 0 ? 1 : 0) - (a.balance > 0 ? 1 : 0) || a.due.localeCompare(b.due));
  });

  billed = computed(() => this.rows().reduce((s, f) => s + f.total, 0));
  collected = computed(() => this.rows().reduce((s, f) => s + f.paid, 0));
  outstanding = computed(() => this.rows().reduce((s, f) => s + f.balance, 0));
  overdueAmount = computed(() => this.rows().filter(f => f.overdue).reduce((s, f) => s + f.balance, 0));
  collectedPct = computed(() => this.billed() ? Math.round(this.collected() / this.billed() * 100) : 0);
  countView = (v: View) => this.rows().filter(f =>
    v === '' ? true : v === 'due' ? f.balance > 0 : v === 'overdue' ? f.overdue : f.balance === 0).length;

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    const st = q.get('status');
    if (st === 'due' || st === 'overdue' || st === 'paid') this.view.set(st);
    this.load(q.get('collect') ? Number(q.get('collect')) : null);
  }

  load(collectId: number | null = null) {
    this.loading.set(true);
    forkJoin({
      bills: this.api.getFees(),
      students: this.isOwner ? this.api.getStudents().pipe(catchError(() => of([]))) : of([]),
      prices: this.isOwner ? this.api.getPriceList().pipe(catchError(() => of(null))) : of(null),
    }).subscribe({
      next: r => {
        this.bills.set(r.bills);
        this.students.set(r.students);
        this.prices.set(r.prices);
        this.loading.set(false);
        if (collectId) {
          const bill = this.rows().find(f => f.id === collectId);
          if (bill && bill.balance > 0) this.openCollect(bill);
          this.router.navigate([], { queryParams: { collect: null }, queryParamsHandling: 'merge', replaceUrl: true });
        }
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load fees.'); }
    });
  }

  // ── Bill drawer (details + payment history) ─────
  selected = signal<any | null>(null);
  payments = signal<any[]>([]);
  paymentsLoading = signal(false);

  openBill(f: any) {
    this.selected.set(f);
    this.payments.set([]);
    this.paymentsLoading.set(true);
    this.api.getFeePayments(f.id).subscribe({
      next: list => { this.payments.set(list); this.paymentsLoading.set(false); },
      error: () => this.paymentsLoading.set(false)
    });
  }

  whatsappLink(f: any) {
    const phone = cleanPhone(f.phone);
    if (phone.length !== 10) return null;
    const text = `Hello ${f.parent_name || ''}, this is MR.Littles Playschool. ` +
      `A reminder that ${rupees(f.balance)} is due for ${f.student_name} (${f.label}${f.month ? ', ' + f.month : ''})` +
      `${f.due ? ', due on ' + niceDate(f.due) : ''}. Thank you!`;
    return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
  }

  async deleteBill(f: any) {
    const ok = await this.ui.confirm({
      title: 'Delete this bill?',
      message: `${f.label} for ${f.student_name} (${rupees(f.total)}). Only bills with no payments can be deleted.`,
      confirmLabel: 'Delete bill', danger: true,
    });
    if (!ok) return;
    this.api.deleteFee(f.id).subscribe({
      next: () => { this.selected.set(null); this.ui.ok('Bill deleted.'); this.load(); },
      error: err => this.ui.errorFrom(err, 'Could not delete the bill.')
    });
  }

  /** Email one payment's receipt again. */
  emailing = signal<number | null>(null);
  emailAgain(p: any) {
    this.emailing.set(p.id);
    this.api.emailReceipt(p.id).subscribe({
      next: r => { this.emailing.set(null); this.ui.ok(`Receipt emailed to ${r.to}.`); },
      error: err => { this.emailing.set(null); this.ui.errorFrom(err, 'Could not send the email.'); },
    });
  }

  // ── Collect payment ──────────────────────────────
  collecting = signal<any | null>(null);
  pay = { amount: 0, method: 'Cash', receipt: '', notes: '' };
  payError = '';
  savingPay = false;
  /** Shown after a payment: email result + WhatsApp receipt button. */
  paidResult = signal<{ name: string; amount: number; notify: NotifyResult | null } | null>(null);

  openCollect(f: any) {
    this.pay = { amount: f.balance, method: 'Cash', receipt: '', notes: '' };
    this.payError = '';
    this.collecting.set(f);
  }

  submitPayment() {
    const f = this.collecting();
    const amount = Number(this.pay.amount);
    if (!amount || amount <= 0) { this.payError = 'Enter an amount above zero.'; return; }
    if (amount > f.balance) { this.payError = `That's more than the balance of ${rupees(f.balance)}.`; return; }
    this.payError = '';
    this.savingPay = true;
    this.api.collectFee(f.id, amount, {
      method: this.pay.method, receipt_number: this.pay.receipt.trim() || undefined, notes: this.pay.notes.trim() || undefined,
    }).subscribe({
      next: res => {
        this.savingPay = false;
        this.collecting.set(null);
        this.bills.update(list => list.map(b => b.id === f.id ? { ...b, ...res.data } : b));
        if (this.selected()?.id === f.id) this.openBill(this.rows().find(b => b.id === f.id));
        this.paidResult.set({ name: f.student_name, amount, notify: res.notify || null });
      },
      error: err => { this.savingPay = false; this.payError = err?.error?.error || 'Could not record the payment.'; this.cdr.markForCheck(); }
    });
  }

  // ── Raise a bill ─────────────────────────────────
  showNewBill = false;
  bill: any = {};
  billError = '';
  savingBill = false;
  activeStudents = computed(() => this.students().filter(s => (s.status || 'Active') === 'Active'));

  openNewBill(studentId?: number) {
    this.bill = { student_id: studentId ?? '', item: 'term', amount: null, month: '', due_date: '' };
    this.billError = '';
    this.refreshBillAmount();
    this.showNewBill = true;
  }

  suggestedAmount(): number | null {
    const p = this.prices();
    if (!p) return null;
    const s = this.students().find(x => x.id === Number(this.bill.student_id));
    switch (this.bill.item) {
      case 'term': return s ? p.programs[s.program]?.term ?? null : null;
      case 'daycare-monthly': return p.daycare.monthly;
      case 'daycare-yearly': return p.daycare.yearly;
      default: return null;
    }
  }
  refreshBillAmount() { this.bill.amount = this.suggestedAmount(); }

  submitBill() {
    if (!this.bill.student_id) { this.billError = 'Choose a student.'; return; }
    if (!(Number(this.bill.amount) > 0)) { this.billError = 'Enter the amount.'; return; }
    if (this.bill.item === 'other' && !this.bill.month.trim()) { this.billError = 'Say what this bill is for.'; return; }
    this.billError = '';
    this.savingBill = true;
    this.api.createFee({
      student_id: Number(this.bill.student_id),
      item: this.bill.item,
      amount: Number(this.bill.amount),
      month: this.bill.month.trim() || undefined,
      due_date: this.bill.due_date || undefined,
    }).subscribe({
      next: () => { this.savingBill = false; this.showNewBill = false; this.ui.ok('Bill created.'); this.load(); },
      error: err => { this.savingBill = false; this.billError = err?.error?.error || 'Could not create the bill.'; this.cdr.markForCheck(); }
    });
  }

  exportCsv() {
    downloadCsv(`fees-${this.today}.csv`, [
      ['Student', 'Program', 'Parent', 'Mobile', 'Bill', 'Period', 'Due date', 'Total', 'Paid', 'Balance', 'Status'],
      ...this.filtered().map(f => [f.student_name, f.program, f.parent_name, f.phone, f.label, f.month,
        f.due, f.total, f.paid, f.balance, f.overdue ? 'Overdue' : f.status]),
    ]);
  }

  statusOf(f: any): { text: string; cls: string } {
    if (f.balance === 0) return { text: 'Paid', cls: 'ui-badge--ok' };
    if (f.overdue) return { text: 'Overdue', cls: 'ui-badge--due' };
    if (f.paid > 0) return { text: 'Part paid', cls: 'ui-badge--warn' };
    return { text: 'Due', cls: 'ui-badge--info' };
  }
}

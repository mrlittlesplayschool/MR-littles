import { ChangeDetectorRef, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { downloadCsv, niceDate, rupees, rupeesShort, todayISO } from '../../core/school';
import { DateField } from '../../shared/date-field/date-field';

const CATEGORIES: { name: string; icon: string; color: string }[] = [
  { name: 'Salary',      icon: '👩‍🏫', color: '#e8820c' },
  { name: 'Rent',        icon: '🏠', color: '#1a8fd1' },
  { name: 'Utilities',   icon: '💡', color: '#22a05a' },
  { name: 'Supplies',    icon: '✏️', color: '#e0467c' },
  { name: 'Food',        icon: '🍎', color: '#7c5cd6' },
  { name: 'Maintenance', icon: '🔧', color: '#0f9b9b' },
  { name: 'Marketing',   icon: '📣', color: '#b7791f' },
  { name: 'Transport',   icon: '🚐', color: '#4d6cc0' },
  { name: 'Insurance',   icon: '🛡️', color: '#6b7080' },
  { name: 'Other',       icon: '📝', color: '#8a8f9c' },
];
const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [DateField, FormsModule],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class ExpensesComponent implements OnInit {
  private api = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);
  private ui = inject(UiService);

  categories = CATEGORIES; methods = METHODS;
  rupees = rupees; rupeesShort = rupeesShort; niceDate = niceDate;
  today = todayISO();
  thisMonth = this.today.slice(0, 7);

  list = signal<any[]>([]);
  loading = signal(true);
  month = signal(this.thisMonth);     // 'YYYY-MM' or '' for all
  category = signal('');
  search = signal('');

  cat = (name: string) => CATEGORIES.find(c => c.name === name) ?? CATEGORIES[CATEGORIES.length - 1];
  ym = (e: any) => String(e.date).slice(0, 7);

  months = computed(() => {
    const set = new Set([this.thisMonth, ...this.list().map(e => this.ym(e))]);
    return [...set].sort().reverse().map(m => ({
      value: m,
      label: new Date(m + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    }));
  });

  inMonth = computed(() => this.list().filter(e => !this.month() || this.ym(e) === this.month()));
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.inMonth().filter(e =>
      (!this.category() || e.category === this.category()) &&
      (!q || [e.description, e.vendor_name, e.bill_number, e.notes].some(v => (v || '').toLowerCase().includes(q))));
  });
  total = computed(() => this.inMonth().reduce((s, e) => s + Number(e.amount || 0), 0));
  shownTotal = computed(() => this.filtered().reduce((s, e) => s + Number(e.amount || 0), 0));
  byCategory = computed(() => {
    const m = new Map<string, number>();
    for (const e of this.inMonth()) m.set(e.category, (m.get(e.category) || 0) + Number(e.amount || 0));
    return [...m.entries()].map(([name, amount]) => ({ name, amount, pct: this.total() ? amount / this.total() * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);
  });
  yearTotal = computed(() => {
    const d = new Date();
    const start = `${d.getMonth() < 3 ? d.getFullYear() - 1 : d.getFullYear()}-04-01`;
    return this.list().filter(e => String(e.date).slice(0, 10) >= start).reduce((s, e) => s + Number(e.amount || 0), 0);
  });
  monthLabel = computed(() => this.months().find(m => m.value === this.month())?.label ?? 'All time');

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.api.get('expenses').subscribe({
      next: l => { this.list.set(l); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load expenses.'); }
    });
  }

  // ── Add / edit ──
  showForm = false;
  editId: number | null = null;
  form: any = {};
  formError = '';
  saving = false;

  openAdd() {
    this.editId = null;
    this.form = { category: 'Supplies', description: '', amount: null, date: this.today, payment_method: 'Cash', vendor_name: '', bill_number: '', notes: '' };
    this.formError = '';
    this.showForm = true;
  }
  openEdit(e: any) {
    this.editId = e.id;
    this.form = {
      category: e.category, description: e.description, amount: Number(e.amount), date: String(e.date).slice(0, 10),
      payment_method: e.payment_method || 'Cash', vendor_name: e.vendor_name || '', bill_number: e.bill_number || '', notes: e.notes || '',
    };
    this.formError = '';
    this.showForm = true;
  }

  save() {
    if (!this.form.description.trim()) { this.formError = 'Say what the money was spent on.'; return; }
    if (!(Number(this.form.amount) > 0)) { this.formError = 'Enter an amount above zero.'; return; }
    if (!this.form.date || this.form.date > this.today) { this.formError = 'Pick a date that isn’t in the future.'; return; }
    const body = { ...this.form, description: this.form.description.trim(), amount: Number(this.form.amount), status: 'Paid' };
    this.saving = true;
    const req = this.editId ? this.api.put(`expenses/${this.editId}`, body) : this.api.post('expenses', body);
    req.subscribe({
      next: () => {
        this.saving = false; this.showForm = false;
        this.ui.ok(this.editId ? 'Expense updated.' : 'Expense added.');
        this.month.set(body.date.slice(0, 7));
        this.load();
      },
      error: err => { this.saving = false; this.formError = err?.error?.error || 'Could not save the expense.'; this.cdr.markForCheck(); }
    });
  }

  async remove(e: any) {
    const ok = await this.ui.confirm({ title: 'Delete this expense?', message: `${e.description} · ${rupees(e.amount)}`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.api.delete(`expenses/${e.id}`).subscribe({
      next: () => { this.list.update(l => l.filter(x => x.id !== e.id)); this.ui.ok('Expense deleted.'); },
      error: err => this.ui.errorFrom(err, 'Could not delete the expense.')
    });
  }

  exportCsv() {
    downloadCsv(`expenses-${this.month() || 'all'}.csv`, [
      ['Date', 'Category', 'Description', 'Amount', 'Paid by', 'Vendor', 'Bill no.', 'Notes'],
      ...this.filtered().map(e => [String(e.date).slice(0, 10), e.category, e.description, e.amount, e.payment_method, e.vendor_name, e.bill_number, e.notes]),
    ]);
  }
}

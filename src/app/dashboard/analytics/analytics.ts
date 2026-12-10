import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { programColor, rupees, rupeesShort, todayISO } from '../../core/school';
import { ChartPoint, MonthChartComponent } from '../../shared/month-chart/month-chart';
import { DateField } from '../../shared/date-field/date-field';

type Preset = 'month' | '3m' | '12m' | 'ay' | 'custom';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [DateField, FormsModule, MonthChartComponent],
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss'
})
export class AnalyticsComponent implements OnInit {
  private api = inject(ApiService);
  private ui = inject(UiService);

  rupees = rupees; rupeesShort = rupeesShort; programColor = programColor;
  Math = Math;
  moneyFmt = (n: number) => rupeesShort(n);
  countFmt = (n: number) => String(Math.round(n * 10) / 10);
  moneySeries = [{ name: 'Collected', color: '#1a8fd1' }, { name: 'Expenses', color: '#e8820c' }];
  peopleSeries = [{ name: 'Enquiries', color: '#1a8fd1' }, { name: 'Admissions', color: '#e8820c' }];

  presets: { value: Preset; label: string }[] = [
    { value: 'month', label: 'This month' },
    { value: '3m',    label: '3 months' },
    { value: '12m',   label: '12 months' },
    { value: 'ay',    label: 'Academic year' },
    { value: 'custom', label: 'Custom' },
  ];
  preset = signal<Preset>('12m');
  from = '';
  to = todayISO();

  loading = signal(true);
  report = signal<any>(null);

  private monthLabel(ym: string) {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short' }) + ` ’${String(y).slice(2)}`;
  }
  moneyData = computed<ChartPoint[]>(() => (this.report()?.monthly || [])
    .map((m: any) => ({ label: this.monthLabel(m.month), values: [m.collected, m.expenses] })));
  peopleData = computed<ChartPoint[]>(() => (this.report()?.monthly || [])
    .map((m: any) => ({ label: this.monthLabel(m.month), values: [m.enquiries, m.admissions] })));

  max = (rows: any[], key: string) => Math.max(1, ...(rows || []).map(r => +r[key] || 0));

  get rangeLabel() {
    const r = this.report()?.range;
    if (!r) return '';
    const f = (s: string) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${f(r.from)} – ${f(r.to)}`;
  }

  ngOnInit() { this.choose('12m'); }

  choose(p: Preset) {
    this.preset.set(p);
    const now = new Date();
    const ymd = todayISO;
    this.to = ymd(now);
    if (p === 'month') this.from = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
    if (p === '3m')    this.from = ymd(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    if (p === '12m')   this.from = ymd(new Date(now.getFullYear(), now.getMonth() - 11, 1));
    if (p === 'ay')    this.from = ymd(new Date(now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear(), 3, 1));
    if (p !== 'custom') this.load();
  }

  applyCustom() {
    if (!this.from || !this.to) return this.ui.error('Choose both dates.');
    if (this.from > this.to) return this.ui.error('The start date must be before the end date.');
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get('analytics/report', { from: this.from, to: this.to }).subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the report.'); }
    });
  }

  statusBadge(s: string) {
    return ({ Paid: 'ui-badge--ok', Overdue: 'ui-badge--due', 'Part paid': 'ui-badge--warn' } as any)[s] || 'ui-badge--info';
  }

  print() { window.print(); }
}

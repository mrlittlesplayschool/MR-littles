import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { DateField } from '../../shared/date-field/date-field';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const COLORS = ['#2f8fd8', '#e8820c', '#1f9a55'];

/** School calendar: academic years (June → May), three terms, holidays, working days (Mon–Fri). */
@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [FormsModule, DateField],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class CalendarComponent implements OnInit {
  private api = inject(ApiService);
  private ui = inject(UiService);

  loading = signal(true);
  year = signal<string | null>(null);
  years = signal<string[]>([]);
  terms = signal<any[]>([]);
  holidays = signal<any[]>([]);
  current = signal<any | null>(null);
  /** Edited dates per term id, until saved. */
  edits: Record<number, { start_date: string; end_date: string }> = {};
  savingTerm = signal<number | null>(null);

  newHoliday = { date: '', reason: '' };
  addingHoliday = signal(false);

  totalDays = computed(() => this.terms().reduce((s, t) => s + t.working_days, 0));
  nextYear = computed(() => {
    const ys = this.years();
    const last = ys[ys.length - 1];
    if (!last) return null;
    const a = Number(last.slice(0, 4)) + 1;
    return `${a}-${String(a + 1).slice(2)}`;
  });
  holidayRange = computed(() => {
    const t = this.terms();
    return t.length ? { min: t[0].start_date, max: t[t.length - 1].end_date } : { min: '', max: '' };
  });

  ngOnInit() { this.load(); }

  load(year?: string) {
    this.loading.set(true);
    this.api.getCalendar(year).subscribe({
      next: r => {
        this.year.set(r.year); this.years.set(r.years); this.terms.set(r.terms);
        this.holidays.set(r.holidays); this.current.set(r.current);
        this.edits = Object.fromEntries(r.terms.map((t: any) => [t.id, { start_date: t.start_date, end_date: t.end_date }]));
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the school calendar.'); },
    });
  }

  color = (n: number) => COLORS[(n - 1) % 3];
  nice(iso: string, withDay = false) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return `${withDay ? DAY[d.getDay()] + ', ' : ''}${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  }
  isWeekend = (iso: string) => { const d = new Date(iso + 'T00:00:00').getDay(); return d === 0 || d === 6; };
  changed = (t: any) => this.edits[t.id] && (this.edits[t.id].start_date !== t.start_date || this.edits[t.id].end_date !== t.end_date);

  saveTerm(t: any) {
    const e = this.edits[t.id];
    this.savingTerm.set(t.id);
    this.api.updateTerm(t.id, e).subscribe({
      next: () => { this.savingTerm.set(null); this.ui.ok(`${t.name} dates saved.`); this.load(this.year()!); },
      error: err => { this.savingTerm.set(null); this.ui.errorFrom(err, 'Could not save the term.'); },
    });
  }

  async addYear() {
    const y = this.nextYear();
    if (!y) return;
    const ok = await this.ui.confirm({
      title: `Add academic year ${y}?`,
      message: 'It starts with the usual dates — Term 1 Jun–Aug, Term 2 Sep–Dec, Term 3 Jan–Apr. You can change the dates after.',
      confirmLabel: 'Add year',
    });
    if (!ok) return;
    this.api.addAcademicYear(y).subscribe({
      next: () => { this.ui.ok(`${y} added.`); this.load(y); },
      error: err => this.ui.errorFrom(err, 'Could not add the year.'),
    });
  }

  addHoliday() {
    const { date, reason } = this.newHoliday;
    if (!date) { this.ui.error('Pick the holiday date.'); return; }
    if (!reason.trim()) { this.ui.error('Add a reason, e.g. Pongal.'); return; }
    this.addingHoliday.set(true);
    this.api.addHoliday({ date, reason: reason.trim() }).subscribe({
      next: () => {
        this.addingHoliday.set(false); this.newHoliday = { date: '', reason: '' };
        this.ui.ok(`Holiday added: ${this.nice(date)}.`); this.load(this.year()!);
      },
      error: err => { this.addingHoliday.set(false); this.ui.errorFrom(err, 'Could not add the holiday.'); },
    });
  }

  async removeHoliday(h: any) {
    const ok = await this.ui.confirm({ title: `Remove ${h.reason}?`, message: `${this.nice(h.date, true)} becomes a working day again.`, confirmLabel: 'Remove', danger: true });
    if (!ok) return;
    this.api.removeHoliday(h.id).subscribe({
      next: () => { this.ui.ok('Holiday removed.'); this.load(this.year()!); },
      error: err => this.ui.errorFrom(err, 'Could not remove the holiday.'),
    });
  }
}

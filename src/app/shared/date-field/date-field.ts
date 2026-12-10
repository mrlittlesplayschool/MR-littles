import {
  ChangeDetectionStrategy, Component, OnDestroy, ElementRef, HostListener, computed, forwardRef, inject, input, signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

type View = 'day' | 'month' | 'year';
interface Cell { iso: string; day: number; inMonth: boolean; disabled: boolean; today: boolean; selected: boolean; }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s: string | null | undefined): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};

/**
 * A calendar date box that works with [(ngModel)]. The value is a 'YYYY-MM-DD' string,
 * the same as a browser date box, so it drops in where <input type="date"> was.
 */
@Component({
  selector: 'app-date-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateField), multi: true }],
  templateUrl: './date-field.html',
  styleUrl: './date-field.scss',
  host: { '[class.lg]': "size() === 'lg'", '[class.is-open]': 'open()' },
})
export class DateField implements ControlValueAccessor, OnDestroy {
  min = input<string | null | undefined>(null);
  max = input<string | null | undefined>(null);
  placeholder = input('Pick a date');
  label = input('Date');
  size = input<'md' | 'lg'>('md');
  weekday = input(true);
  clearable = input(false);
  /** Open on the year list when empty — handy for dates of birth. */
  startView = input<View>('day');
  /** Which date the calendar shows first when nothing is picked yet. */
  openAt = input<string | null>(null);
  showToday = input(true);

  private host = inject(ElementRef<HTMLElement>);
  private trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private panel = viewChild<ElementRef<HTMLElement>>('panel');

  readonly months = MONTHS;
  readonly weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  value = signal('');
  disabled = signal(false);
  open = signal(false);
  view = signal<View>('day');
  viewYear = signal(new Date().getFullYear());
  viewMonth = signal(new Date().getMonth());
  focusIso = signal('');
  /** Where the calendar sits (fixed, so scrolling boxes and pop-ups never cut it off). Empty on phones. */
  pos = signal<Record<string, string>>({});

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  todayIso = toIso(new Date());

  display = computed(() => {
    const d = fromIso(this.value());
    if (!d) return '';
    const day = `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
    return this.weekday() ? `${DAYS[d.getDay()]}, ${day}` : day;
  });

  title = computed(() => `${MONTHS[this.viewMonth()]} ${this.viewYear()}`);

  cells = computed<Cell[]>(() => {
    const y = this.viewYear(), m = this.viewMonth();
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - first.getDay());
    const out: Cell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toIso(d);
      out.push({
        iso, day: d.getDate(), inMonth: d.getMonth() === m,
        disabled: this.isOff(iso), today: iso === this.todayIso, selected: iso === this.value(),
      });
    }
    // Drop a last row that is entirely next month
    return out.slice(35).every(c => !c.inMonth) ? out.slice(0, 35) : out;
  });

  yearPageStart = computed(() => this.viewYear() - (this.viewYear() % 12));
  years = computed(() => Array.from({ length: 12 }, (_, i) => this.yearPageStart() + i));

  canPrev = computed(() => {
    const min = fromIso(this.min());
    if (!min) return true;
    if (this.view() === 'year') return this.yearPageStart() > min.getFullYear();
    if (this.view() === 'month') return this.viewYear() > min.getFullYear();
    return new Date(this.viewYear(), this.viewMonth(), 1) > new Date(min.getFullYear(), min.getMonth(), 1);
  });
  canNext = computed(() => {
    const max = fromIso(this.max());
    if (!max) return true;
    if (this.view() === 'year') return this.yearPageStart() + 11 < max.getFullYear();
    if (this.view() === 'month') return this.viewYear() < max.getFullYear();
    return new Date(this.viewYear(), this.viewMonth(), 1) < new Date(max.getFullYear(), max.getMonth(), 1);
  });
  todayAllowed = computed(() => this.showToday() && !this.isOff(this.todayIso));

  // ── ControlValueAccessor ──
  writeValue(v: string | null): void { this.value.set(v ? String(v).slice(0, 10) : ''); }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  // ── Opening and closing ──
  toggle() { this.open() ? this.close() : this.show(); }

  show() {
    if (this.disabled()) return;
    const sel = fromIso(this.value()) || this.clampToRange(fromIso(this.openAt()) || new Date());
    this.viewYear.set(sel.getFullYear());
    this.viewMonth.set(sel.getMonth());
    this.focusIso.set(toIso(sel));
    this.view.set(!this.value() && this.startView() !== 'day' ? this.startView() : 'day');
    this.place();
    this.open.set(true);
    // Follow the box when any part of the page scrolls
    document.addEventListener('scroll', this.follow, true);
    setTimeout(() => this.focusDay());
  }

  close(returnFocus = true) {
    if (!this.open()) return;
    this.open.set(false);
    document.removeEventListener('scroll', this.follow, true);
    this.onTouched();
    if (returnFocus) this.trigger()?.nativeElement.focus();
  }

  /** Put the calendar under the box (or above it when there's no room), kept inside the screen. */
  @HostListener('window:resize')
  place() {
    if (window.innerWidth <= 520) { this.pos.set({}); return; }
    const r = this.host.nativeElement.getBoundingClientRect();
    const W = 296, H = 372, gap = 6;
    let left = Math.min(r.left, window.innerWidth - W - 8);
    left = Math.max(8, left);
    const up = window.innerHeight - r.bottom < H + gap && r.top > H + gap;
    let top = up ? r.top - gap - H : r.bottom + gap;
    // A transformed parent (like a pop-up window) becomes the reference for 'fixed'
    let p = this.host.nativeElement.parentElement as HTMLElement | null;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (cs.transform !== 'none' || cs.filter !== 'none' || cs.perspective !== 'none' || /paint|layout|strict|content/.test(cs.contain)) {
        const pr = p.getBoundingClientRect();
        left -= pr.left; top -= pr.top;
        break;
      }
      p = p.parentElement;
    }
    this.pos.set({ left: left + 'px', top: top + 'px' });
  }

  private follow = (e: Event) => {
    if (this.panel()?.nativeElement.contains(e.target as Node)) return;
    this.place();
  };

  @HostListener('document:pointerdown', ['$event'])
  onDocPointer(e: PointerEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close(false);
  }

  ngOnDestroy() { document.removeEventListener('scroll', this.follow, true); }

  // ── Choosing ──
  pick(iso: string) {
    if (this.isOff(iso)) return;
    this.value.set(iso);
    this.onChange(iso);
    this.close();
  }
  pickToday() { this.pick(this.todayIso); }
  clear() { this.value.set(''); this.onChange(''); this.close(); }

  pickMonth(m: number) { this.viewMonth.set(m); this.view.set('day'); }
  pickYear(y: number) { this.viewYear.set(y); this.view.set('month'); }
  switchView() { this.view.set(this.view() === 'day' ? 'year' : this.view() === 'year' ? 'day' : 'year'); }

  prev() {
    if (!this.canPrev()) return;
    if (this.view() === 'year') this.viewYear.update(y => y - 12);
    else if (this.view() === 'month') this.viewYear.update(y => y - 1);
    else this.shiftMonth(-1);
  }
  next() {
    if (!this.canNext()) return;
    if (this.view() === 'year') this.viewYear.update(y => y + 12);
    else if (this.view() === 'month') this.viewYear.update(y => y + 1);
    else this.shiftMonth(1);
  }

  monthOff(m: number) {
    const min = fromIso(this.min()), max = fromIso(this.max()), y = this.viewYear();
    return (!!min && new Date(y, m + 1, 0) < min) || (!!max && new Date(y, m, 1) > max);
  }
  yearOff(y: number) {
    const min = fromIso(this.min()), max = fromIso(this.max());
    return (!!min && y < min.getFullYear()) || (!!max && y > max.getFullYear());
  }

  // ── Keyboard: arrows move, Enter picks, PageUp/PageDown change month, Esc closes ──
  onGridKey(e: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const cur = fromIso(this.focusIso()) || new Date();
    let next: Date | null = null;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pick(this.focusIso()); return; }
    if (e.key in steps) next = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + steps[e.key]);
    else if (e.key === 'PageUp') next = new Date(cur.getFullYear(), cur.getMonth() - 1, cur.getDate());
    else if (e.key === 'PageDown') next = new Date(cur.getFullYear(), cur.getMonth() + 1, cur.getDate());
    else if (e.key === 'Home') next = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - cur.getDay());
    else if (e.key === 'End') next = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 6 - cur.getDay());
    if (!next) return;
    e.preventDefault();
    next = this.clampToRange(next);
    this.focusIso.set(toIso(next));
    this.viewYear.set(next.getFullYear());
    this.viewMonth.set(next.getMonth());
    this.focusDay();                  // same month: the day is already on screen
    setTimeout(() => this.focusDay()); // other month: after it's drawn
  }

  @HostListener('keydown.escape', ['$event'])
  onEsc(e: Event) { if (this.open()) { e.stopPropagation(); this.close(); } }

  // ── helpers ──
  private shiftMonth(n: number) {
    const d = new Date(this.viewYear(), this.viewMonth() + n, 1);
    this.viewYear.set(d.getFullYear());
    this.viewMonth.set(d.getMonth());
  }
  private isOff(iso: string) {
    const min = this.min(), max = this.max();
    return (!!min && iso < min.slice(0, 10)) || (!!max && iso > max.slice(0, 10));
  }
  private clampToRange(d: Date) {
    const min = fromIso(this.min()), max = fromIso(this.max());
    if (min && d < min) return min;
    if (max && d > max) return max;
    return d;
  }
  private focusDay() {
    const p = this.panel()?.nativeElement;
    const el = p?.querySelector<HTMLElement>(`[data-iso="${this.focusIso()}"]`) || p?.querySelector<HTMLElement>('button:not([disabled])');
    el?.focus();
  }
}

import { Component, computed, input, signal } from '@angular/core';

export interface ChartSeries { name: string; color: string; }
export interface ChartPoint { label: string; values: number[]; }

/**
 * Grouped bar chart for month-by-month numbers (plain HTML/CSS, no library).
 * One y-axis, legend above, hover tooltip per month, and a table view for
 * exact numbers / screen readers.
 */
@Component({
  selector: 'app-month-chart',
  standalone: true,
  template: `
    <div class="top">
      <div class="legend">
        @for (s of series(); track s.name) { <span><i [style.background]="s.color"></i>{{ s.name }}</span> }
      </div>
      <button type="button" class="ui-btn ui-btn--ghost ui-btn--sm" (click)="asTable.set(!asTable())">
        {{ asTable() ? 'Show chart' : 'Show table' }}
      </button>
    </div>

    @if (!asTable()) {
      <div class="plot" role="img" [attr.aria-label]="ariaLabel()">
        <div class="grid">
          @for (t of ticks(); track $index) {
            <div class="tick" [style.bottom.%]="t.pct"><span>{{ format()(t.value) }}</span></div>
          }
        </div>
        <div class="cols">
          @for (p of data(); track p.label; let i = $index) {
            <div class="col" (mouseenter)="hover.set(i)" (mouseleave)="hover.set(-1)"
                 (focus)="hover.set(i)" (blur)="hover.set(-1)" tabindex="0" [class.on]="hover() === i">
              <div class="bars">
                @for (v of p.values; track $index; let s = $index) {
                  <i [style.height.%]="pct(v)" [style.background]="series()[s].color" [class.zero]="!v"></i>
                }
              </div>
              <span class="lbl">{{ p.label }}</span>
              @if (hover() === i) {
                <div class="tip" [class.left]="i > data().length / 2">
                  <b>{{ p.label }}</b>
                  @for (v of p.values; track $index; let s = $index) {
                    <span><i [style.background]="series()[s].color"></i>{{ series()[s].name }}<em>{{ format()(v) }}</em></span>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>
    } @else {
      <div class="ui-table-wrap">
        <table class="ui-table">
          <thead><tr><th>Month</th>@for (s of series(); track s.name) {<th class="num">{{ s.name }}</th>}</tr></thead>
          <tbody>
            @for (p of data(); track p.label) {
              <tr><td>{{ p.label }}</td>@for (v of p.values; track $index) {<td class="num">{{ format()(v) }}</td>}</tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }
    .legend { display: flex; gap: 16px; flex-wrap: wrap; font-size: .8rem; color: var(--ui-muted); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i, .tip i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .plot { position: relative; height: 220px; margin-left: 48px; }
    .grid { position: absolute; inset: 0 0 22px 0; pointer-events: none; }
    .tick { position: absolute; left: 0; right: 0; border-top: 1px solid var(--ui-line-2); }
    .tick span { position: absolute; right: calc(100% + 8px); top: -8px; font-size: .7rem; color: var(--ui-faint); white-space: nowrap; }
    .cols { position: absolute; inset: 0; display: flex; gap: 4px; }
    .col { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; border-radius: 8px; outline: none; }
    .col.on { background: rgba(26, 28, 36, .035); }
    .bars { flex: 1; display: flex; align-items: flex-end; justify-content: center; gap: 2px; padding: 0 12%; }
    .bars i { flex: 1; max-width: 18px; min-height: 0; border-radius: 4px 4px 0 0; transition: height .35s ease; }
    .bars i.zero { height: 2px !important; background: var(--ui-line) !important; }
    .lbl { height: 22px; line-height: 22px; text-align: center; font-size: .7rem; color: var(--ui-faint); white-space: nowrap; overflow: hidden; }
    .tip {
      position: absolute; z-index: 3; bottom: calc(100% - 40px); left: 60%;
      min-width: 170px; padding: 10px 12px; border-radius: 11px;
      background: #1a1c24; color: #fff; font-size: .78rem; box-shadow: 0 10px 24px rgba(0,0,0,.2);
      display: grid; gap: 5px; pointer-events: none;
    }
    .tip.left { left: auto; right: 60%; }
    .tip span { display: flex; align-items: center; gap: 7px; color: #c9ccd6; }
    .tip em { margin-left: auto; font-style: normal; color: #fff; font-weight: 600; font-variant-numeric: tabular-nums; }
    @media (max-width: 640px) { .lbl { font-size: .62rem; } .plot { margin-left: 40px; } }
  `]
})
export class MonthChartComponent {
  series = input.required<ChartSeries[]>();
  data = input.required<ChartPoint[]>();
  format = input<(n: number) => string>(n => String(n));

  asTable = signal(false);
  hover = signal(-1);

  /** A "nice" top of scale: 1, 2, 2.5 or 5 × 10ⁿ above the largest value. */
  max = computed(() => {
    const m = Math.max(0, ...this.data().flatMap(p => p.values));
    if (!m) return 1;
    const mag = 10 ** Math.floor(Math.log10(m));
    return ([1, 2, 2.5, 5, 10].find(s => s * mag >= m) || 10) * mag;
  });
  ticks = computed(() => [0, .25, .5, .75, 1].map(f => ({ pct: f * 100, value: this.max() * f })));
  pct(v: number) { return Math.max(0, (v / this.max()) * 100); }

  ariaLabel = computed(() => this.series().map(s => s.name).join(' and ') + ' by month. Use "Show table" for exact numbers.');
}

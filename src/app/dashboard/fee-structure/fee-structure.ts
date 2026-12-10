import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { PROGRAM_INFO, PROGRAMS, programColor, rupees } from '../../core/school';

interface ProgramPrices { admission: number; kit: number; term: number; }
interface Prices { programs: Record<string, ProgramPrices>; daycare: { monthly: number; yearly: number }; }

/** Academic year runs April → March, e.g. "2026-27" (same rule as the API). */
function academicYear(d = new Date()) {
  const start = d.getMonth() < 3 ? d.getFullYear() - 1 : d.getFullYear();
  return `${start}-${String(start + 1).slice(2)}`;
}

/**
 * The prices admissions and new bills charge. Saved to fee_structures; the API
 * reads them back through /fee-structures/price-list.
 */
@Component({
  selector: 'app-fee-structure',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './fee-structure.html',
  styleUrl: './fee-structure.scss'
})
export class FeeStructureComponent implements OnInit {
  private api = inject(ApiService);
  private ui = inject(UiService);

  programs: readonly string[] = PROGRAMS;
  info = PROGRAM_INFO;
  rupees = rupees; programColor = programColor;
  year = academicYear();
  items: { key: keyof ProgramPrices; label: string; hint: string }[] = [
    { key: 'admission', label: 'Admission fee', hint: 'One time' },
    { key: 'kit',       label: 'Admission kit', hint: 'Uniform, bag, ID, books' },
    { key: 'term',      label: 'Term fee',      hint: 'Per term (4 months)' },
  ];

  loading = signal(true);
  saving = signal(false);
  savedYear = signal<string | null>(null);
  form = signal<Prices | null>(null);
  private original = '';

  dirty = computed(() => !!this.form() && JSON.stringify(this.form()) !== this.original);

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.api.getPriceList().subscribe({
      next: p => {
        const prices: Prices = { programs: {}, daycare: { ...p.daycare } };
        for (const name of PROGRAMS) prices.programs[name] = { ...p.programs[name] };
        this.original = JSON.stringify(prices);
        this.form.set(prices);
        this.savedYear.set(p.academic_year);
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the fee structure.'); }
    });
  }

  touch() { this.form.update(f => f ? { ...f } : f); }   // re-run `dirty` after an in-place edit

  total(name: string) {
    const p = this.form()?.programs[name];
    return p ? (+p.admission || 0) + (+p.kit || 0) + (+p.term || 0) : 0;
  }
  daycareSaving() {
    const d = this.form()?.daycare;
    return d ? Math.max((+d.monthly || 0) * 12 - (+d.yearly || 0), 0) : 0;
  }

  reset() { this.form.set(JSON.parse(this.original)); }

  save() {
    const f = this.form()!;
    const bad = [
      ...PROGRAMS.flatMap(n => this.items.map(i => ({ v: f.programs[n][i.key], what: `${n} ${i.label}` }))),
      { v: f.daycare.monthly, what: 'Daycare monthly' }, { v: f.daycare.yearly, what: 'Daycare yearly' },
    ].find(x => !(Number(x.v) >= 0) || x.v === null || (x.v as any) === '');
    if (bad) { this.ui.error(`Enter a price for ${bad.what}.`); return; }

    const row = (program: string, plan_type: string, amount: number) =>
      ({ program, plan_type, amount: Number(amount), discount_percentage: 0, academic_year: this.year, is_active: true });
    const rows = [
      ...PROGRAMS.flatMap(n => [
        row(n, 'Admission Fee', f.programs[n].admission),
        row(n, 'Admission Kit', f.programs[n].kit),
        row(n, 'Term I Fee', f.programs[n].term),
        row(n, 'Total Payment', this.total(n)),
      ]),
      row('DayCare', 'Monthly Fee', f.daycare.monthly),
      row('DayCare', 'Annual Fee', f.daycare.yearly),
    ];

    this.saving.set(true);
    this.api.saveFeeStructures(rows).subscribe({
      next: () => {
        this.saving.set(false);
        this.original = JSON.stringify(f);
        this.savedYear.set(this.year);
        this.touch();
        this.ui.ok('Prices saved. New admissions and bills will use them.');
      },
      error: err => { this.saving.set(false); this.ui.errorFrom(err, 'Could not save the prices.'); }
    });
  }
}

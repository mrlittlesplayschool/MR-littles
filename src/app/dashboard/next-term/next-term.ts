import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { PROGRAMS, avatarColor, initials, programColor } from '../../core/school';

type Action = 'continue' | 'graduate' | 'leave';
interface Row {
  id: number; name: string; program: string; status: string; done: boolean;
  balance: number; attendance: number | null;
  action: Action; next: string;   // what the owner picked
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Next term: move children on at the end of a term.
 * Same year → same class, term fee only. New year → next class, kit + term fee.
 * The admission fee is never charged again.
 */
@Component({
  selector: 'app-next-term',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './next-term.html',
  styleUrl: './next-term.scss',
})
export class NextTermComponent implements OnInit {
  private api = inject(ApiService);
  private ui = inject(UiService);
  programs = PROGRAMS; initials = initials; avatarColor = avatarColor; programColor = programColor;

  loading = signal(true);
  saving = signal(false);
  terms = signal<any[]>([]);
  from = signal<any | null>(null);
  to = signal<any | null>(null);
  newYear = signal(false);
  prices = signal<Record<string, { kit: number; term: number; total: number }>>({});
  rows = signal<Row[]>([]);

  pending = computed(() => this.rows().filter(r => !r.done));
  moved = computed(() => this.rows().filter(r => r.done));
  counts = computed(() => {
    const c = { continue: 0, graduate: 0, leave: 0, billed: 0 };
    for (const r of this.pending()) { c[r.action]++; if (r.action === 'continue') c.billed += this.fee(r).total; }
    return c;
  });

  ngOnInit() { this.load(); }

  load(fromId?: number) {
    this.loading.set(true);
    this.api.getPromotions(fromId).subscribe({
      next: r => {
        this.terms.set(r.terms); this.from.set(r.from); this.to.set(r.to);
        this.newYear.set(!!r.new_year); this.prices.set(r.prices || {});
        this.rows.set((r.rows || []).map((s: any) => ({
          ...s, action: s.action as Action, next: s.next_program || s.program,
        })));
        this.loading.set(false);
      },
      error: err => { this.loading.set(false); this.ui.errorFrom(err, 'Could not load the next-term list.'); },
    });
  }

  fee(r: Row) { return this.prices()[r.next] || { kit: 0, term: 0, total: 0 }; }
  rupees = (n: number) => '₹' + (Number(n) || 0).toLocaleString('en-IN');
  nice(iso: string) { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; }

  setAction(r: Row, a: Action) { this.rows.update(l => l.map(x => x.id === r.id ? { ...x, action: a } : x)); }
  setNext(r: Row, p: string) { this.rows.update(l => l.map(x => x.id === r.id ? { ...x, next: p } : x)); }

  async confirm() {
    const list = this.pending();
    const to = this.to();
    if (!list.length || !to) return;
    const c = this.counts();
    const parts = [
      c.continue && `${c.continue} move on to ${to.name} · ${to.academic_year} (bills ${this.rupees(c.billed)} in all)`,
      c.graduate && `${c.graduate} finish school (Graduated)`,
      c.leave && `${c.leave} marked as left`,
    ].filter(Boolean);
    const ok = await this.ui.confirm({
      title: `Move ${list.length} child${list.length === 1 ? '' : 'ren'} on?`,
      message: parts.join(' · ') + '. Bills are added on the Fees page; this can\'t be undone in one step.',
      confirmLabel: 'Move them on',
    });
    if (!ok) return;
    this.saving.set(true);
    this.api.promoteStudents({
      from_term_id: this.from().id, to_term_id: to.id,
      students: list.map(r => ({ id: r.id, action: r.action, program: r.next })),
    }).subscribe({
      next: res => {
        this.saving.set(false);
        this.ui.ok(`Done: ${res.continue} moved on, ${res.billed} bill${res.billed === 1 ? '' : 's'} added${res.graduate ? `, ${res.graduate} graduated` : ''}${res.leave ? `, ${res.leave} left` : ''}.`);
        this.load(this.from().id);
      },
      error: err => { this.saving.set(false); this.ui.errorFrom(err, 'Could not move the children on.'); },
    });
  }
}

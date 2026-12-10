import { Component, HostListener, inject } from '@angular/core';
import { UiService } from '../../core/services/ui.service';

/** Draws the toasts and the confirm dialog requested through UiService. */
@Component({
  selector: 'app-ui-host',
  standalone: true,
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of ui.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.kind" role="status">
          <span class="ic">{{ t.kind === 'ok' ? '✓' : t.kind === 'error' ? '!' : 'i' }}</span>
          <span class="tx">{{ t.text }}</span>
          <button type="button" aria-label="Dismiss" (click)="ui.dismiss(t.id)">×</button>
        </div>
      }
    </div>

    @if (ui.confirmRequest(); as req) {
      <div class="ui-backdrop" (click)="ui.answer(false)"></div>
      <div class="ui-modal confirm" role="alertdialog" aria-modal="true" [attr.aria-label]="req.title">
        <div class="ui-modal-body">
          <h2>{{ req.title }}</h2>
          @if (req.message) { <p>{{ req.message }}</p> }
        </div>
        <div class="ui-modal-foot">
          <button type="button" class="ui-btn ui-btn--ghost" (click)="ui.answer(false)">Cancel</button>
          <button type="button" class="ui-btn" [class.ui-btn--primary]="!req.danger"
                  [class.danger-solid]="req.danger" (click)="ui.answer(true)" autofocus>
            {{ req.confirmLabel || 'Confirm' }}
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    .toasts {
      position: fixed; z-index: 1000; right: 20px; bottom: 20px;
      display: grid; gap: 8px; width: min(380px, calc(100vw - 32px));
    }
    .toast {
      display: flex; align-items: center; gap: 10px;
      padding: 12px 12px 12px 14px; border-radius: 13px;
      background: #1a1c24; color: #fff; font-size: .88rem;
      box-shadow: 0 12px 32px rgba(0,0,0,.22);
      animation: in .2s ease-out;
    }
    .ic { flex: none; display: grid; place-items: center; width: 22px; height: 22px;
          border-radius: 50%; font-weight: 700; font-size: .75rem; background: #2f3240; }
    .toast--ok .ic { background: #1f9a55; }
    .toast--error .ic { background: #c2410c; }
    .tx { flex: 1; line-height: 1.35; }
    .toast button { border: 0; background: none; color: #9a9eab; font-size: 1.2rem; cursor: pointer; padding: 0 4px; }
    .confirm { width: min(420px, calc(100vw - 24px)); }
    .confirm h2 { margin: 4px 0 6px; font-size: 1.1rem; font-weight: 600; }
    .confirm p { margin: 0; color: #6b7080; font-size: .9rem; line-height: 1.5; }
    .danger-solid { background: #c2410c; color: #fff; border-color: transparent; }
    .danger-solid:hover { background: #a8380a !important; }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }
    @media (max-width: 760px) { .toasts { left: 16px; right: 16px; bottom: 16px; width: auto; } }
  `]
})
export class UiHostComponent {
  ui = inject(UiService);

  @HostListener('document:keydown.escape')
  onEscape() { if (this.ui.confirmRequest()) this.ui.answer(false); }
}

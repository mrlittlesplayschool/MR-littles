import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'error' | 'info';
}

export interface ConfirmRequest {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

/**
 * Toasts and confirm dialogs for the dashboard.
 * Replaces the browser's alert()/confirm() pop-ups, which block the page
 * and look out of place. Rendered by <app-ui-host> in the dashboard layout.
 */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly toasts = signal<Toast[]>([]);
  readonly confirmRequest = signal<ConfirmRequest | null>(null);
  private nextId = 1;

  toast(text: string, kind: Toast['kind'] = 'ok', ms = 3200) {
    const id = this.nextId++;
    this.toasts.update(list => [...list, { id, text, kind }]);
    setTimeout(() => this.dismiss(id), ms);
  }
  ok(text: string)    { this.toast(text, 'ok'); }
  error(text: string) { this.toast(text, 'error', 5000); }

  /** Pull a readable message out of an HttpErrorResponse. */
  errorFrom(err: any, fallback: string) {
    if (err?.status === 0) return this.error('Cannot reach the server. Check your internet connection and try again.');
    this.error(err?.error?.error || err?.error?.message || fallback);
  }

  dismiss(id: number) {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  confirm(opts: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
    return new Promise(resolve => this.confirmRequest.set({ ...opts, resolve }));
  }

  answer(ok: boolean) {
    const req = this.confirmRequest();
    this.confirmRequest.set(null);
    req?.resolve(ok);
  }
}

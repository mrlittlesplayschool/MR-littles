import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** What the API returns after a payment or salary: { email: {to, sent, reason?}, whatsapp: {phone, text, url} } */
export interface NotifyResult {
  email?: { to: string | null; sent: boolean; reason?: string; dryRun?: boolean };
  whatsapp?: { phone: string | null; text: string; url: string | null };
}

/**
 * Shows whether the receipt was emailed, and a one-tap "Send on WhatsApp" button
 * (opens WhatsApp with the message already written — free, sent from your own number).
 */
@Component({
  selector: 'app-notify-result',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (notify(); as n) {
      <div class="nr">
        @if (!(noEmail() && !n.email?.to)) {
        <div class="nr-mail" [class.ok]="n.email?.sent" [class.warn]="!n.email?.sent">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
          <span>{{ mailText() }}</span>
        </div>
        }
        @if (n.whatsapp?.url) {
          <a class="nr-wa" [href]="n.whatsapp!.url" target="_blank" rel="noopener">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z"/></svg>
            Send {{ who() }} on WhatsApp
          </a>
        } @else {
          <div class="nr-mail warn"><span>No mobile number saved, so WhatsApp can't be opened. Add one with Edit.</span></div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .nr { display: grid; gap: 10px; }
    .nr-mail { display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border-radius: 11px; font-size: .84rem; line-height: 1.4; }
    .nr-mail svg { flex: none; margin-top: 1px; }
    .nr-mail.ok { background: var(--ui-ok-bg, #e8f6ee); color: #14663a; }
    .nr-mail.warn { background: var(--ui-warn-bg, #fdf3e1); color: #8a5a12; }
    .nr-wa { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 44px; padding: 0 18px;
      border-radius: 12px; background: #1fa855; color: #fff; text-decoration: none; font: 600 .92rem/1 var(--f-body, system-ui);
      box-shadow: 0 6px 16px rgba(31, 168, 85, .25); transition: background .15s; }
    .nr-wa:hover { background: #178a45; }
  `],
})
export class NotifyResultComponent {
  notify = input<NotifyResult | null | undefined>(null);
  /** "receipt to parent", "message to teacher" … */
  who = input('receipt');
  /** First word of the email line: "Receipt", "Salary message" … */
  thing = input('Receipt');
  /** Person has no email by design (care takers): don't mention email at all. */
  noEmail = input(false);

  mailText = computed(() => {
    const e = this.notify()?.email;
    if (!e) return '';
    if (e.sent) return `${this.thing()} emailed to ${e.to}` + (e.dryRun ? ' (test mode: printed in the server log, not sent)' : '');
    if (!e.to) return 'No email address saved, so nothing was emailed. You can add one with Edit.';
    if (e.reason === 'not-set-up') return `Email isn't switched on yet, so ${e.to} wasn't emailed. Send it on WhatsApp instead.`;
    return `The email to ${e.to} couldn't be sent. Send it on WhatsApp instead.`;
  });
}

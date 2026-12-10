import { AfterViewInit, Directive, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { environment } from '../../../environments/environment';

declare const google: any;
const GSI_SRC = 'https://accounts.google.com/gsi/client';

/** Loads Google's sign-in script once. */
function loadGsi(): Promise<void> {
  if (typeof google !== 'undefined' && google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    const s = existing || document.createElement('script');
    s.addEventListener('load', () => resolve());
    s.addEventListener('error', () => reject(new Error('Google sign-in could not load')));
    if (!existing) { s.src = GSI_SRC; s.async = true; s.defer = true; document.head.appendChild(s); }
  });
}

/** Shared logic for the owner and teacher sign-in pages (email + password, and Google). */
@Directive()
export abstract class LoginBase implements AfterViewInit, OnDestroy {
  protected auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  abstract mode: 'owner' | 'teacher';

  email = '';
  password = '';
  showPassword = false;
  error = signal('');
  loading = signal(false);
  expired = this.route.snapshot.queryParamMap.has('expired');

  /** Google button shows only once the school has a Google client ID. */
  googleEnabled = !!environment.googleClientId;
  googleReady = signal(false);
  @ViewChild('googleBtn') googleBtn?: ElementRef<HTMLElement>;
  private alive = true;

  protected abstract signIn(email: string, password: string): Promise<void>;

  async onSubmit() {
    if (!this.email.trim() || !this.password) {
      this.error.set('Enter your email and password.');
      return;
    }
    await this.run(() => this.signIn(this.email, this.password), 'Sign-in failed. Please try again.');
  }

  async ngAfterViewInit() {
    if (!this.googleEnabled || !this.googleBtn) return;
    try {
      await loadGsi();
      if (!this.alive || !this.googleBtn) return;
      google.accounts.id.initialize({
        client_id: environment.googleClientId,
        callback: (r: { credential: string }) =>
          this.run(() => this.auth.loginWithGoogle(r.credential, this.mode), 'Google sign-in failed. Please try again.'),
        ux_mode: 'popup',
        context: 'signin',
      });
      const width = Math.min(this.googleBtn.nativeElement.offsetWidth || 320, 400);
      google.accounts.id.renderButton(this.googleBtn.nativeElement, {
        theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', logo_alignment: 'center', width,
      });
      this.googleReady.set(true);
    } catch {
      this.googleEnabled = false;   // email + password still works
    }
  }

  ngOnDestroy() { this.alive = false; }

  private async run(action: () => Promise<void>, fallback: string) {
    this.loading.set(true);
    this.error.set('');
    this.expired = false;
    try {
      await action();
    } catch (err: any) {
      if (err?.status === 0) this.error.set('Cannot reach the server. Check your internet connection.');
      else if (err?.status === 429) this.error.set('Too many attempts. Please wait 15 minutes and try again.');
      else this.error.set(err?.error?.error || err?.message || fallback);
    } finally {
      this.loading.set(false);
    }
  }
}

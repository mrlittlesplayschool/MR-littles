import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LoginBase } from '../login-shared/login-base';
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

@Component({
  selector: 'app-teacher-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: '../login-shared/login.html',
  styleUrl: '../login-shared/login.scss'
})
export class TeacherLoginComponent extends LoginBase implements AfterViewInit, OnDestroy {
  mode: 'owner' | 'teacher' = 'teacher';
  /** Shown only once the school has a Google client ID. */
  googleEnabled = !!environment.googleClientId;
  googleReady = signal(false);
  @ViewChild('googleBtn') googleBtn?: ElementRef<HTMLElement>;
  private alive = true;

  protected signIn(email: string, password: string) { return this.auth.loginTeacher(email, password); }

  async ngAfterViewInit() {
    if (!this.googleEnabled || !this.googleBtn) return;
    try {
      await loadGsi();
      if (!this.alive || !this.googleBtn) return;
      google.accounts.id.initialize({
        client_id: environment.googleClientId,
        callback: (r: { credential: string }) => this.onGoogle(r.credential),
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

  private async onGoogle(credential: string) {
    this.loading.set(true);
    this.error.set('');
    this.expired = false;
    try {
      await this.auth.loginTeacherWithGoogle(credential);
    } catch (err: any) {
      if (err?.status === 0) this.error.set('Cannot reach the server. Check your internet connection.');
      else if (err?.status === 429) this.error.set('Too many attempts. Please wait 15 minutes and try again.');
      else this.error.set(err?.error?.error || 'Google sign-in failed. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy() { this.alive = false; }
}

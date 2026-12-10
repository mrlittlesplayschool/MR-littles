import { Directive, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth';

/** Shared logic for the owner and teacher sign-in pages. */
@Directive()
export abstract class LoginBase {
  protected auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  abstract mode: 'owner' | 'teacher';

  email = '';
  password = '';
  showPassword = false;
  error = signal('');
  loading = signal(false);
  expired = this.route.snapshot.queryParamMap.has('expired');

  protected abstract signIn(email: string, password: string): Promise<void>;

  async onSubmit() {
    if (!this.email.trim() || !this.password) {
      this.error.set('Enter your email and password.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.expired = false;
    try {
      await this.signIn(this.email, this.password);
    } catch (err: any) {
      if (err?.status === 0) this.error.set('Cannot reach the server. Check your internet connection.');
      else if (err?.status === 429) this.error.set('Too many attempts. Please wait 15 minutes and try again.');
      else this.error.set(err?.error?.error || err?.message || 'Sign-in failed. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }
}

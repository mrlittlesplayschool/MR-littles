import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = async () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    await auth.refreshPermissions();   // teachers: pick up the owner's latest changes
    return true;
  }

  // 🔒 SECURITY: Redirect to teacher login (owner uses secret URL)
  router.navigate(['/teacher-login']);
  return false;
};

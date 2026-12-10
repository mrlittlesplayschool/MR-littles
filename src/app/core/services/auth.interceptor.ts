import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth   = inject(AuthService);
  const router = inject(Router);
  const token  = auth.getToken();

  const cloned = token
    ? req.clone({ headers: req.headers.set('Authorization', `Bearer ${token}`) })
    : req;

  return next(cloned).pipe(
    catchError((err: HttpErrorResponse) => {
      // An expired or invalid session: sign out and go back to the right login page.
      // (A wrong password on the login form is also a 401 — leave that to the form.)
      if (err.status === 401 && token && !req.url.includes('/auth/login')) {
        const wasOwner = auth.getUserRole() === 'owner';
        auth.logout();
        router.navigate([wasOwner ? '/secure-admin-portal-2024' : '/teacher-login'],
                        { queryParams: { expired: 1 } });
      }
      return throwError(() => err);
    })
  );
};

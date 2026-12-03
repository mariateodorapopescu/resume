import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Un „interceptor” vede fiecare cerere HTTP înainte să plece.
 * Aici: adaugă token-ul la cererile de admin și te deloghează dacă a expirat.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const isAdminCall = req.url.startsWith('/api/admin');
  const authed = token && isAdminCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && isAdminCall) auth.logout();
      return throwError(() => err);
    }),
  );
};

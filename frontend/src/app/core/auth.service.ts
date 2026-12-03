import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

const STORAGE_KEY = 'portofoliu.token';

/**
 * Ține minte token-ul de admin.
 * Folosim sessionStorage (nu localStorage): token-ul dispare când închizi tab-ul.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tokenSignal = signal<string | null>(readToken());

  readonly token = this.tokenSignal.asReadonly();
  readonly isLoggedIn = computed(() => {
    const t = this.tokenSignal();
    return !!t && !isExpired(t);
  });

  login(username: string, password: string): Observable<{ token: string }> {
    return this.http.post<{ token: string }>('/api/auth/login', { username, password }).pipe(
      tap(({ token }) => {
        sessionStorage.setItem(STORAGE_KEY, token);
        this.tokenSignal.set(token);
      }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.tokenSignal.set(null);
    this.router.navigate(['/admin/login']);
  }
}

function readToken(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Citește data de expirare din token (partea din mijloc a unui JWT e JSON în base64). */
export function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

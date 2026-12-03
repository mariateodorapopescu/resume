import { HttpErrorResponse } from '@angular/common/http';

/** Transformă o eroare HTTP într-un mesaj de afișat. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Serverul nu răspunde. Pornește backend-ul și încearcă din nou.';
    const body = err.error as { error?: string; details?: { field: string; message: string }[] } | null;
    const details = body?.details?.map((d) => `${d.field}: ${d.message}`).join('; ');
    return [body?.error ?? `Eroare ${err.status}`, details].filter(Boolean).join(' — ');
  }
  return 'A apărut o eroare neașteptată.';
}

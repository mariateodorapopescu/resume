import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/errors';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel login">
      <h1 class="section-title">Administrare</h1>
      @if (error(); as err) { <p class="alert error" role="alert">{{ err }}</p> }
      <form (ngSubmit)="submit()">
        <div class="field">
          <label for="u">Utilizator</label>
          <input id="u" type="text" name="username" autocomplete="username" required [(ngModel)]="username" />
        </div>
        <div class="field">
          <label for="p">Parolă</label>
          <input id="p" type="password" name="password" autocomplete="current-password" required [(ngModel)]="password" />
        </div>
        <button class="btn" type="submit" [disabled]="busy()">Intră</button>
      </form>
    </section>
  `,
  styles: `.login { max-width: 420px; margin: 60px auto; }`,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  username = '';
  password = '';
  busy = signal(false);
  error = signal<string | null>(null);

  submit(): void {
    this.busy.set(true);
    this.error.set(null);
    this.auth.login(this.username, this.password).subscribe({
      next: () => this.router.navigate(['/admin']),
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}

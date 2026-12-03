import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { Resume } from '../../core/models';
import { ProjectCard } from '../../shared/project-card';
import { RevealDirective } from '../../shared/reveal.directive';

/** Pagina principală: CV-ul, cu aceleași secțiuni ca vechiul index.html. */
@Component({
  selector: 'app-home',
  imports: [RouterLink, ProjectCard, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private api = inject(ApiService);
  resume = signal<Resume | null>(null);
  error = signal<string | null>(null);

  icons: Record<string, string> = { phone: '📞', email: '✉️', linkedin: '💼', github: '🔗', website: '🌐', other: '•' };

  constructor() {
    this.api.resume().subscribe({
      next: (r) => this.resume.set(r),
      error: (e) => this.error.set(errorMessage(e)),
    });
  }
}

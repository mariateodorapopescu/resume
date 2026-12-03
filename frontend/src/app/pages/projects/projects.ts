import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { LanguageCount, Project, ProjectQuery } from '../../core/models';
import { ProjectCard } from '../../shared/project-card';

/**
 * Toate proiectele (CV + GitHub), cu căutare, filtru de limbaj și paginare.
 * Filtrele stau în URL (?q=...&language=...), deci o căutare se poate trimite ca link.
 */
@Component({
  selector: 'app-projects',
  imports: [FormsModule, ProjectCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './projects.html',
  styles: `
    .filters { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .summary { margin-bottom: 20px; }
    .pager { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 10px; }
    @media (max-width: 768px) { .filters { grid-template-columns: 1fr; } }
  `,
})
export class Projects {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  items = signal<Project[]>([]);
  total = signal(0);
  languages = signal<LanguageCount[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  query = signal<Required<Pick<ProjectQuery, 'q' | 'language' | 'source' | 'sort' | 'page'>>>({
    q: '', language: '', source: '', sort: 'order', page: 1,
  });
  readonly perPage = 12;

  private search$ = new Subject<string>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.api.languages().subscribe({ next: (l) => this.languages.set(l), error: () => {} });

    // la fiecare schimbare a URL-ului, cerem lista din nou
    this.route.queryParamMap
      .pipe(
        tap((p) => {
          const sort = p.get('sort');
          this.query.set({
            q: p.get('q') ?? '',
            language: p.get('language') ?? '',
            source: p.get('source') ?? '',
            sort: sort === 'recent' || sort === 'name' ? sort : 'order',
            page: Math.max(Number(p.get('page')) || 1, 1),
          });
          this.loading.set(true);
        }),
        switchMap(() => this.api.projects({ ...this.query(), per_page: this.perPage })),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe({
        next: (page) => {
          this.items.set(page.items);
          this.total.set(page.total);
          this.loading.set(false);
          this.error.set(null);
        },
        error: (e) => {
          this.error.set(errorMessage(e));
          this.loading.set(false);
        },
      });

    // căutarea așteaptă 300 ms după ultima tastă, ca să nu trimitem o cerere la fiecare literă
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(destroyRef))
      .subscribe((q) => this.update({ q }));
  }

  onSearch(value: string): void {
    this.search$.next(value);
  }

  update(change: Partial<ProjectQuery>): void {
    const next = { ...this.query(), page: 1, ...change };
    const queryParams = Object.fromEntries(
      Object.entries(next).map(([k, v]) => [k, v === '' || (k === 'page' && v === 1) || (k === 'sort' && v === 'order') ? null : v]),
    );
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }

  pages(): number {
    return Math.max(Math.ceil(this.total() / this.perPage), 1);
  }
}

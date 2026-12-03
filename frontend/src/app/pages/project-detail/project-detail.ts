import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/errors';
import { Project } from '../../core/models';

/** Pagina unui proiect: /projects/:slug. `slug` vine direct din URL (withComponentInputBinding). */
@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="no-print back"><a routerLink="/projects">← All projects</a></p>
    @if (error(); as err) {
      <div class="panel"><p class="alert error">{{ err }}</p></div>
    } @else if (project(); as p) {
      <article class="panel">
        <h1 class="card-title title">{{ p.title }} <span class="card-date">{{ p.period }}</span></h1>
        @if (p.tech.length) {
          <div class="mono-chip">{{ p.tech.join(', ') }}</div>
        }
        <div class="prose">
          @if (p.summary) {
            <p>{{ p.summary }}</p>
          }
          @if (p.highlights?.length) {
            <ul>
              @for (h of p.highlights; track $index) {
                <li>{{ h }}</li>
              }
            </ul>
          }
        </div>

        @if (p.github; as gh) {
          <h2 class="sub">From GitHub</h2>
          @if (gh.description && gh.description !== p.summary) {
            <p class="prose">{{ gh.description }}</p>
          }
          @if (languageShares().length) {
            <div class="bar" role="img" [attr.aria-label]="languagesLabel()">
              @for (l of languageShares(); track l.name) {
                <span [style.width.%]="l.share" [title]="l.name + ' ' + l.share + '%'"></span>
              }
            </div>
            <ul class="legend">
              @for (l of languageShares(); track l.name) {
                <li>{{ l.name }} <span class="muted">{{ l.share }}%</span></li>
              }
            </ul>
          }
          <dl class="facts">
            @if (gh.created_at) { <dt>Created</dt><dd>{{ gh.created_at | date: 'longDate' }}</dd> }
            @if (gh.pushed_at) { <dt>Last update</dt><dd>{{ gh.pushed_at | date: 'longDate' }}</dd> }
            <dt>Stars</dt><dd>{{ gh.stars }}</dd>
          </dl>
          @if (gh.topics.length) {
            <div class="tags">
              @for (t of gh.topics; track t) { <span class="tag">{{ t }}</span> }
            </div>
          }
        }

        <div class="links">
          @if (p.repo_url) { <a class="btn" [href]="p.repo_url" target="_blank" rel="noopener">Repository</a> }
          @if (p.demo_url) { <a class="btn ghost" [href]="p.demo_url" target="_blank" rel="noopener">Live demo</a> }
          @for (l of p.links ?? []; track l.url) { <a class="btn ghost" [href]="l.url" target="_blank" rel="noopener">{{ l.label }}</a> }
        </div>
      </article>
    } @else {
      <div class="panel center muted">Loading…</div>
    }
  `,
  styles: `
    .back { margin-bottom: 16px; }
    .title { font-size: 2em; }
    .sub { font-size: 1.3em; margin: 30px 0 12px; }
    .bar { display: flex; height: 10px; border-radius: 5px; overflow: hidden; margin: 14px 0 8px; background: #dee2e6; }
    .bar span:nth-child(5n + 1) { background: #343a40; } .bar span:nth-child(5n + 2) { background: #6c757d; }
    .bar span:nth-child(5n + 3) { background: #adb5bd; } .bar span:nth-child(5n + 4) { background: #495057; }
    .bar span:nth-child(5n + 5) { background: #ced4da; }
    .legend { list-style: none; display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9em; margin-bottom: 14px; }
    .facts { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; margin: 10px 0 16px; font-size: 0.95em; }
    .facts dt { color: var(--muted); }
    .links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
  `,
})
export class ProjectDetail {
  private api = inject(ApiService);
  private title = inject(Title);
  slug = input.required<string>();
  project = signal<Project | null>(null);
  error = signal<string | null>(null);

  languageShares = computed(() => {
    const langs = this.project()?.github?.languages ?? {};
    const total = Object.values(langs).reduce((a, b) => a + b, 0);
    if (!total) return [];
    return Object.entries(langs)
      .sort((a, b) => b[1] - a[1])
      .map(([name, bytes]) => ({ name, share: Math.round((bytes / total) * 1000) / 10 }))
      .filter((l) => l.share >= 0.5);
  });
  languagesLabel = computed(() => this.languageShares().map((l) => `${l.name} ${l.share}%`).join(', '));

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.project.set(null);
      this.error.set(null);
      this.api.project(slug).subscribe({
        next: (p) => {
          this.project.set(p);
          this.title.setTitle(`${p.title} · Maria-Teodora Popescu`);
        },
        error: (e) => this.error.set(e.status === 404 ? 'This project does not exist.' : errorMessage(e)),
      });
    });
  }
}

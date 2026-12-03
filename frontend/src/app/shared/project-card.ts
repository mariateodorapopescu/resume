import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project } from '../core/models';
import { RevealDirective } from './reveal.directive';

/** Cardul unui proiect. `detailed` afișează și lista de realizări. */
@Component({
  selector: 'app-project-card',
  imports: [RouterLink, DatePipe, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card" appReveal>
      <h3 class="card-title">
        <a [routerLink]="['/projects', project().slug]" class="title-link">{{ project().title }}</a>
        <span class="card-date">{{ project().period }}</span>
      </h3>
      @if (techLine()) {
        <div class="mono-chip">{{ techLine() }}</div>
      }
      <div class="prose">
        @if (detailed() && project().highlights?.length) {
          <ul>
            @for (h of project().highlights; track $index) {
              <li>{{ h }}</li>
            }
          </ul>
        } @else if (project().summary) {
          <p>{{ project().summary }}</p>
        } @else if (project().github?.description) {
          <p>{{ project().github?.description }}</p>
        }
      </div>
      <div class="meta">
        @if (project().github; as gh) {
          @if (gh.pushed_at) {
            <span class="muted">Updated {{ gh.pushed_at | date: 'MMM y' }}</span>
          }
          @for (t of gh.topics.slice(0, 4); track t) {
            <span class="topic">#{{ t }}</span>
          }
        }
      </div>
      <div class="links">
        @if (project().repo_url; as repo) {
          <a class="btn small" [href]="repo" target="_blank" rel="noopener">Repository</a>
        }
        @if (project().demo_url; as demo) {
          <a class="btn small ghost" [href]="demo" target="_blank" rel="noopener">Live demo</a>
        }
        @for (l of project().links ?? []; track l.url) {
          <a class="btn small ghost" [href]="l.url" target="_blank" rel="noopener">{{ l.label }}</a>
        }
      </div>
    </article>
  `,
  styles: `
    .title-link { color: inherit; text-decoration: none; }
    .title-link:hover { text-decoration: underline; text-underline-offset: 4px; }
    .meta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; font-size: 0.85em; }
    .mono-chip { margin-bottom: 10px; }
    .topic { font-family: var(--font-mono); color: var(--muted); }
    .links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 15px; }
  `,
})
export class ProjectCard {
  project = input.required<Project>();
  detailed = input(false);

  /** Tehnologiile din CV, altfel limbajele din GitHub (cele mai folosite primele). */
  techLine = computed(() => {
    const p = this.project();
    const langs = Object.entries(p.github?.languages ?? {}).sort((a, b) => b[1] - a[1]);
    if (p.source === 'github' && langs.length) return langs.map(([name]) => name).join(', ');
    return p.tech.join(', ');
  });
}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel center">
      <h1 class="section-title">Page not found</h1>
      <p><a class="btn" routerLink="/">Back to the CV</a></p>
    </section>
  `,
})
export class NotFound {}

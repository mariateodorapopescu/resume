import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

/** Bara de progres de sus și butonul „înapoi sus”, ca în vechea pagină. */
@Component({
  selector: 'app-scroll-chrome',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'onScroll()', class: 'no-print' },
  template: `
    <div class="progress" [style.width.%]="progress()" aria-hidden="true"></div>
    @if (showTop()) {
      <button class="to-top" type="button" (click)="toTop()" aria-label="Înapoi sus">↑</button>
    }
  `,
  styles: `
    .progress { position: fixed; top: 0; left: 0; height: 3px; background: linear-gradient(90deg, #495057, #6c757d); z-index: 1000; transition: width 0.3s ease; }
    .to-top { position: fixed; bottom: 30px; right: 30px; width: 50px; height: 50px; border: 0; border-radius: 6px; font-size: 18px; color: #fff; cursor: pointer; z-index: 1000;
      background: var(--accent-gradient); box-shadow: 0 4px 15px rgba(73, 80, 87, 0.3); transition: all 0.3s ease; }
    .to-top:hover { background: var(--accent-gradient-dark); transform: translateY(-3px); }
  `,
})
export class ScrollChrome {
  progress = signal(0);
  showTop = signal(false);

  onScroll(): void {
    const top = window.scrollY;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    this.progress.set(height > 0 ? (top / height) * 100 : 0);
    this.showTop.set(top > 400);
  }

  toTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

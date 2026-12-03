import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * `<div appReveal>`: elementul apare lin când intră în ecran
 * (înlocuiește IntersectionObserver-ul din vechiul index.html).
 * threshold 0 = ajunge să intre o bucățică din element; cu 0.1, o secțiune foarte
 * lungă (ex. 15 proiecte) nu avea niciodată 10% în ecran și rămânea invizibilă.
 */
@Directive({ selector: '[appReveal]', host: { class: 'reveal' } })
export class RevealDirective implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    const node = this.el.nativeElement;
    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('visible');
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add('visible');
            this.observer?.disconnect();
          }
        }
      },
      { threshold: 0, rootMargin: '0px 0px -60px 0px' },
    );
    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}

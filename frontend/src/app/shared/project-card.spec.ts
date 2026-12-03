import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Project } from '../core/models';
import { ProjectCard } from './project-card';

const base: Project = {
  id: '1', slug: 'demo', title: 'Demo', summary: 'Short summary', period: 'May 2023', category: '',
  tech: ['C'], highlights: ['First', 'Second'], repo_url: 'https://github.com/u/demo', demo_url: null,
  source: 'cv', featured: true, hidden: false, order: 0, github: null,
};

describe('ProjectCard', () => {
  function render(project: Project, detailed = false) {
    TestBed.configureTestingModule({ imports: [ProjectCard], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ProjectCard);
    fixture.componentRef.setInput('project', project);
    fixture.componentRef.setInput('detailed', detailed);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the summary in compact mode and the highlights in detailed mode', () => {
    expect(render(base).textContent).toContain('Short summary');
    TestBed.resetTestingModule();
    const el = render(base, true);
    expect(el.querySelectorAll('li').length).toBe(2);
  });

  it('prefers GitHub languages for imported repos', () => {
    const el = render({
      ...base, source: 'github', tech: ['C'],
      github: { name: 'demo', url: '', description: null, homepage: null, language: 'C', languages: { Python: 10, C: 90 },
        topics: ['x'], stars: 0, forks: 0, archived: false, created_at: null, pushed_at: null },
    });
    expect(el.querySelector('.mono-chip')?.textContent).toContain('C, Python');
    expect(el.querySelector('a.btn')?.getAttribute('href')).toBe('https://github.com/u/demo');
  });
});

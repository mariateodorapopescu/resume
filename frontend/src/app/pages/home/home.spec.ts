import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
  it('renders the CV from the API', () => {
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/resume').flush({
      profile: { name: 'Ana', tagline: 'Teacher', about: '', photo: '', github_username: 'ana',
        contacts: [{ kind: 'email', label: 'ana@example.com', url: 'mailto:ana@example.com' }] },
      education: [{ id: 'e', institution: 'UPB', degree: 'BSc', period: '2021', coursework: ['OOP'], order: 0 }],
      experience: [], featured_projects: [], skills: [], activities: [], research: [],
    });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Ana');
    expect(el.textContent).toContain('UPB');
    expect(el.querySelector('a[href="mailto:ana@example.com"]')).toBeTruthy();
    http.verify();
  });
});

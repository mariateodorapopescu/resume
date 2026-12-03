import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CollectionName,
  LanguageCount,
  Page,
  Profile,
  Project,
  ProjectQuery,
  Resume,
  SyncReport,
} from './models';

/**
 * Singurul loc din frontend care vorbește cu backend-ul.
 * Componentele nu știu adrese URL; cer datele de aici.
 * Toate adresele încep cu /api: în dezvoltare, proxy-ul Angular le trimite la Flask;
 * în producție, Nginx face același lucru.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  resume(): Observable<Resume> {
    return this.http.get<Resume>('/api/resume');
  }

  projects(query: ProjectQuery): Observable<Page<Project>> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<Page<Project>>('/api/projects', { params });
  }

  project(slug: string): Observable<Project> {
    return this.http.get<Project>(`/api/projects/${encodeURIComponent(slug)}`);
  }

  languages(): Observable<LanguageCount[]> {
    return this.http.get<LanguageCount[]>('/api/projects/languages');
  }

  // ---- administrare (cer token; îl adaugă automat authInterceptor) ----

  list<T>(name: CollectionName): Observable<T[]> {
    return this.http.get<T[]>(`/api/admin/${name}`);
  }

  create<T>(name: CollectionName, body: unknown): Observable<T> {
    return this.http.post<T>(`/api/admin/${name}`, body);
  }

  update<T>(name: CollectionName, id: string, body: unknown): Observable<T> {
    return this.http.put<T>(`/api/admin/${name}/${id}`, body);
  }

  remove(name: CollectionName, id: string): Observable<void> {
    return this.http.delete<void>(`/api/admin/${name}/${id}`);
  }

  setProjectFlags(id: string, flags: Partial<Pick<Project, 'featured' | 'hidden' | 'order'>>): Observable<Project> {
    return this.http.patch<Project>(`/api/admin/projects/${id}/flags`, flags);
  }

  profile(): Observable<Profile> {
    return this.http.get<Profile>('/api/profile');
  }

  saveProfile(profile: Profile): Observable<Profile> {
    return this.http.put<Profile>('/api/admin/profile', profile);
  }

  syncGithub(): Observable<SyncReport> {
    return this.http.post<SyncReport>('/api/admin/github/sync', {});
  }
}

// Tipurile datelor primite de la API. TypeScript le folosește ca să ne
// avertizeze dacă scriem greșit un nume de câmp.

export interface Contact {
  kind: 'phone' | 'email' | 'linkedin' | 'github' | 'website' | 'other';
  label: string;
  url: string;
}

export interface Link {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  tagline: string;
  about: string;
  photo: string;
  cv_pdf?: string;
  contacts: Contact[];
  github_username: string;
}

export interface GithubInfo {
  name: string;
  url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  languages: Record<string, number>;
  topics: string[];
  stars: number;
  forks: number;
  archived: boolean;
  created_at: string | null;
  pushed_at: string | null;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  period: string;
  category: string;
  tech: string[];
  highlights?: string[];
  repo_url: string | null;
  demo_url: string | null;
  links?: Link[];
  source: 'cv' | 'github' | 'manual';
  featured: boolean;
  hidden: boolean;
  order: number;
  github?: GithubInfo | null;
}

export interface Experience {
  id: string;
  role: string;
  organization: string;
  period: string;
  description: string;
  highlights: string[];
  order: number;
}

export interface Education {
  id: string;
  institution: string;
  faculty: string;
  degree: string;
  period: string;
  details: string;
  coursework: string[];
  order: number;
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
  order: number;
}

export interface Activity {
  id: string;
  title: string;
  period: string;
  description: string;
  order: number;
}

export interface Research {
  id: string;
  title: string;
  venue: string;
  kind: string;
  period: string;
  description: string;
  links: Link[];
  order: number;
}

export interface Resume {
  profile: Profile;
  education: Education[];
  experience: Experience[];
  featured_projects: Project[];
  skills: SkillGroup[];
  activities: Activity[];
  research: Research[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

export interface LanguageCount {
  name: string;
  count: number;
}

export interface ProjectQuery {
  q?: string;
  language?: string;
  source?: string;
  sort?: 'order' | 'recent' | 'name';
  page?: number;
  per_page?: number;
}

export type CollectionName = 'projects' | 'experience' | 'education' | 'skills' | 'activities' | 'research';

export interface SyncReport {
  created: string[];
  updated: string[];
  total_public: number;
}

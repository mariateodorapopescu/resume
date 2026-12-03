import { CollectionName } from '../core/models';

/**
 * Descrierea formularelor de admin. În loc să scriem câte un formular pentru
 * fiecare tip de conținut, descriem câmpurile aici și un singur component
 * (ItemForm) desenează formularul potrivit.
 */
export type FieldType = 'text' | 'textarea' | 'url' | 'number' | 'bool' | 'list' | 'lines' | 'links';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
}

export const FIELDS: Record<CollectionName, FieldDef[]> = {
  projects: [
    { key: 'title', label: 'Titlu', type: 'text', required: true },
    { key: 'slug', label: 'Slug (apare în link)', type: 'text', required: true, hint: 'doar litere mici, cifre și cratime, ex: proiect-nou' },
    { key: 'period', label: 'Perioadă', type: 'text', hint: 'ex: April 2024' },
    { key: 'category', label: 'Categorie', type: 'text' },
    { key: 'summary', label: 'Rezumat', type: 'textarea' },
    { key: 'tech', label: 'Tehnologii', type: 'list', hint: 'separate prin virgulă' },
    { key: 'highlights', label: 'Realizări', type: 'lines', hint: 'câte una pe rând' },
    { key: 'repo_url', label: 'Link repository', type: 'url' },
    { key: 'demo_url', label: 'Link demo', type: 'url' },
    { key: 'links', label: 'Alte linkuri', type: 'links', hint: 'câte unul pe rând: Etichetă | https://...' },
    { key: 'featured', label: 'Evidențiat pe prima pagină', type: 'bool' },
    { key: 'hidden', label: 'Ascuns de pe site', type: 'bool' },
    { key: 'order', label: 'Ordine', type: 'number', hint: 'numerele mici apar primele' },
  ],
  experience: [
    { key: 'role', label: 'Rol', type: 'text', required: true },
    { key: 'organization', label: 'Organizație', type: 'text' },
    { key: 'period', label: 'Perioadă', type: 'text' },
    { key: 'description', label: 'Descriere', type: 'textarea' },
    { key: 'highlights', label: 'Puncte', type: 'lines', hint: 'câte unul pe rând' },
    { key: 'order', label: 'Ordine', type: 'number' },
  ],
  education: [
    { key: 'degree', label: 'Diplomă', type: 'text' },
    { key: 'institution', label: 'Instituție', type: 'text', required: true },
    { key: 'faculty', label: 'Facultate', type: 'text' },
    { key: 'period', label: 'Perioadă', type: 'text' },
    { key: 'details', label: 'Detalii', type: 'text', hint: 'ex: medie, notă licență' },
    { key: 'coursework', label: 'Cursuri relevante', type: 'list', hint: 'separate prin virgulă' },
    { key: 'order', label: 'Ordine', type: 'number' },
  ],
  skills: [
    { key: 'name', label: 'Grupă', type: 'text', required: true },
    { key: 'items', label: 'Competențe', type: 'list', hint: 'separate prin virgulă' },
    { key: 'order', label: 'Ordine', type: 'number' },
  ],
  activities: [
    { key: 'title', label: 'Titlu', type: 'text', required: true },
    { key: 'period', label: 'Perioadă', type: 'text' },
    { key: 'description', label: 'Descriere', type: 'textarea' },
    { key: 'order', label: 'Ordine', type: 'number' },
  ],
  research: [
    { key: 'title', label: 'Titlu', type: 'text', required: true },
    { key: 'venue', label: 'Conferință / revistă', type: 'text' },
    { key: 'kind', label: 'Tip', type: 'text', hint: 'ex: Conference, Publication, Presentation' },
    { key: 'period', label: 'Perioadă', type: 'text' },
    { key: 'description', label: 'Descriere', type: 'textarea' },
    { key: 'links', label: 'Linkuri', type: 'links', hint: 'câte unul pe rând: Etichetă | https://...' },
    { key: 'order', label: 'Ordine', type: 'number' },
  ],
};

/** Ce titlu afișăm în listă pentru fiecare element. */
export const LABEL_KEY: Record<CollectionName, string> = {
  projects: 'title',
  experience: 'role',
  education: 'degree',
  skills: 'name',
  activities: 'title',
  research: 'title',
};

type Value = string | number | boolean | string[] | { label: string; url: string }[] | null | undefined;

/** Din obiect în valorile formularului (listele devin text). */
export function toFormValues(fields: FieldDef[], item: Record<string, unknown> | null): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const f of fields) {
    const v = item?.[f.key] as Value;
    if (f.type === 'bool') out[f.key] = !!v;
    else if (f.type === 'list') out[f.key] = Array.isArray(v) ? v.join(', ') : '';
    else if (f.type === 'lines') out[f.key] = Array.isArray(v) ? v.join('\n') : '';
    else if (f.type === 'links') out[f.key] = Array.isArray(v) ? (v as { label: string; url: string }[]).map((l) => `${l.label} | ${l.url}`).join('\n') : '';
    else out[f.key] = v === null || v === undefined ? '' : String(v);
  }
  return out;
}

/** Din valorile formularului înapoi în obiect, gata de trimis la API. */
export function fromFormValues(fields: FieldDef[], values: Record<string, string | boolean>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === 'bool') out[f.key] = !!v;
    else if (f.type === 'number') out[f.key] = Number(v) || 0;
    else if (f.type === 'list') out[f.key] = String(v).split(',').map((s) => s.trim()).filter(Boolean);
    else if (f.type === 'lines') out[f.key] = String(v).split('\n').map((s) => s.trim()).filter(Boolean);
    else if (f.type === 'links') out[f.key] = String(v).split('\n').map(parseLink).filter((l) => l !== null);
    else if (f.type === 'url') out[f.key] = String(v).trim() || null;
    else out[f.key] = String(v).trim();
  }
  return out;
}

/** „Etichetă | https://...” → { label, url }. Fără etichetă folosim chiar adresa. */
export function parseLink(line: string): { label: string; url: string } | null {
  const i = line.lastIndexOf('|');
  const label = (i >= 0 ? line.slice(0, i) : '').trim();
  const url = (i >= 0 ? line.slice(i + 1) : line).trim();
  return url ? { label: label || url, url } : null;
}

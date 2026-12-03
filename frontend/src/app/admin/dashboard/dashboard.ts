import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/errors';
import { CollectionName, Contact, Profile, Project, SyncReport } from '../../core/models';
import { ItemForm } from '../item-form/item-form';
import { FIELDS, LABEL_KEY } from '../fields';

type Tab = CollectionName | 'profile';
type Item = Record<string, unknown> & { id: string };

/** Panoul de administrare: editezi tot conținutul site-ului fără să atingi codul. */
@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, ItemForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private api = inject(ApiService);
  auth = inject(AuthService);

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'projects', label: 'Proiecte' },
    { id: 'profile', label: 'Profil' },
    { id: 'experience', label: 'Experiență' },
    { id: 'education', label: 'Educație' },
    { id: 'skills', label: 'Competențe' },
    { id: 'research', label: 'Cercetare' },
    { id: 'activities', label: 'Activități' },
  ];
  readonly fields = FIELDS;
  readonly labelKey = LABEL_KEY;

  tab = signal<Tab>('projects');
  items = signal<Item[]>([]);
  editing = signal<Item | 'new' | null>(null);
  profile = signal<Profile | null>(null);
  contactsText = signal('');
  busy = signal(false);
  message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);
  sync = signal<SyncReport | null>(null);
  filter = signal('');

  constructor() {
    this.open('projects');
  }

  open(tab: Tab): void {
    this.tab.set(tab);
    this.editing.set(null);
    this.message.set(null);
    this.filter.set('');
    if (tab === 'profile') {
      this.api.profile().subscribe({
        next: (p) => {
          this.profile.set(p);
          this.contactsText.set(p.contacts.map((c) => `${c.kind} | ${c.label} | ${c.url}`).join('\n'));
        },
        error: (e) => this.fail(e),
      });
    } else {
      this.reload(tab);
    }
  }

  private reload(name: CollectionName): void {
    this.api.list<Item>(name).subscribe({ next: (items) => this.items.set(items), error: (e) => this.fail(e) });
  }

  collection(): CollectionName {
    return this.tab() as CollectionName;
  }

  visibleItems(): Item[] {
    const f = this.filter().toLowerCase();
    const key = this.labelKey[this.collection()];
    return f ? this.items().filter((i) => String(i[key]).toLowerCase().includes(f)) : this.items();
  }

  label(item: Item): string {
    return String(item[this.labelKey[this.collection()]] ?? '');
  }

  editItem(): Item | null {
    const e = this.editing();
    return e === 'new' || e === null ? null : e;
  }

  save(body: Record<string, unknown>): void {
    const name = this.collection();
    const editing = this.editing();
    this.busy.set(true);
    const req = editing === 'new' || editing === null ? this.api.create(name, body) : this.api.update(name, editing.id, body);
    req.subscribe({
      next: () => {
        this.busy.set(false);
        this.editing.set(null);
        this.ok('Salvat.');
        this.reload(name);
      },
      error: (e) => this.fail(e),
    });
  }

  remove(item: Item): void {
    if (!confirm(`Ștergi „${this.label(item)}”? Nu se poate anula.`)) return;
    this.api.remove(this.collection(), item.id).subscribe({
      next: () => {
        this.ok('Șters.');
        this.reload(this.collection());
      },
      error: (e) => this.fail(e),
    });
  }

  flag(item: Item, key: 'featured' | 'hidden', value: boolean): void {
    this.api.setProjectFlags(item.id, { [key]: value }).subscribe({
      next: (p: Project) => this.items.update((list) => list.map((i) => (i.id === p.id ? (p as unknown as Item) : i))),
      error: (e) => this.fail(e),
    });
  }

  language(item: Item): string {
    return ((item['github'] as Project['github']) ?? null)?.language ?? '';
  }

  syncGithub(): void {
    this.busy.set(true);
    this.sync.set(null);
    this.api.syncGithub().subscribe({
      next: (report) => {
        this.busy.set(false);
        this.sync.set(report);
        this.reload('projects');
      },
      error: (e) => this.fail(e),
    });
  }

  saveProfile(): void {
    const p = this.profile();
    if (!p) return;
    const contacts: Contact[] = this.contactsText()
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length === 3 && parts.every(Boolean))
      .map(([kind, label, url]) => ({ kind: kind as Contact['kind'], label, url }));
    this.busy.set(true);
    this.api.saveProfile({ ...p, contacts }).subscribe({
      next: (saved) => {
        this.profile.set(saved);
        this.busy.set(false);
        this.ok('Profil salvat.');
      },
      error: (e) => this.fail(e),
    });
  }

  updateProfile(key: keyof Profile, value: string): void {
    this.profile.update((p) => (p ? { ...p, [key]: value } : p));
  }

  private ok(text: string): void {
    this.message.set({ kind: 'ok', text });
  }

  private fail(e: unknown): void {
    this.busy.set(false);
    this.message.set({ kind: 'error', text: errorMessage(e) });
  }
}

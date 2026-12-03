import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FieldDef, fromFormValues, toFormValues } from '../fields';

/** Formular generic: primește descrierea câmpurilor și elementul de editat. */
@Component({
  selector: 'app-item-form',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="item-form" (ngSubmit)="submit()">
      @for (f of fields(); track f.key) {
        <div class="field" [class.inline]="f.type === 'bool'">
          @switch (f.type) {
            @case ('bool') {
              <label><input type="checkbox" [name]="f.key" [ngModel]="values()[f.key]" (ngModelChange)="set(f.key, $event)" /> {{ f.label }}</label>
            }
            @case ('textarea') {
              <label [for]="id(f)">{{ f.label }}</label>
              <textarea [id]="id(f)" [name]="f.key" [ngModel]="values()[f.key]" (ngModelChange)="set(f.key, $event)"></textarea>
            }
            @case ('lines') {
              <label [for]="id(f)">{{ f.label }}</label>
              <textarea [id]="id(f)" rows="6" [name]="f.key" [ngModel]="values()[f.key]" (ngModelChange)="set(f.key, $event)"></textarea>
            }
            @case ('links') {
              <label [for]="id(f)">{{ f.label }}</label>
              <textarea [id]="id(f)" rows="6" [name]="f.key" [ngModel]="values()[f.key]" (ngModelChange)="set(f.key, $event)"></textarea>
            }
            @default {
              <label [for]="id(f)">{{ f.label }}@if (f.required) { * }</label>
              <input [id]="id(f)" [type]="f.type === 'number' ? 'number' : f.type === 'url' ? 'url' : 'text'" [name]="f.key"
                [required]="!!f.required" [ngModel]="values()[f.key]" (ngModelChange)="set(f.key, $event)" />
            }
          }
          @if (f.hint) { <small>{{ f.hint }}</small> }
        </div>
      }
      <div class="actions">
        <button class="btn" type="submit" [disabled]="busy()">Salvează</button>
        <button class="btn ghost" type="button" (click)="cancel.emit()">Renunță</button>
      </div>
    </form>
  `,
  styles: `
    .item-form { background: #fff; border: 1px solid var(--border); border-radius: 6px; padding: 20px; margin: 12px 0 24px; }
    .inline { flex-direction: row; }
    .actions { display: flex; gap: 10px; }
  `,
})
export class ItemForm {
  fields = input.required<FieldDef[]>();
  item = input<Record<string, unknown> | null>(null);
  busy = input(false);
  save = output<Record<string, unknown>>();
  cancel = output<void>();

  values = signal<Record<string, string | boolean>>({});

  constructor() {
    // când primim alt element de editat, completăm formularul din nou
    effect(() => this.values.set(toFormValues(this.fields(), this.item())));
  }

  id(f: FieldDef): string {
    return `f-${f.key}`;
  }

  set(key: string, value: string | boolean): void {
    this.values.update((v) => ({ ...v, [key]: value }));
  }

  submit(): void {
    // păstrăm câmpurile pe care formularul nu le arată (ex. `source`, `github`)
    const { id, updated_at, github_synced_at, ...rest } = (this.item() ?? {}) as Record<string, unknown>;
    void id; void updated_at; void github_synced_at;
    this.save.emit({ ...rest, ...fromFormValues(this.fields(), this.values()) });
  }
}

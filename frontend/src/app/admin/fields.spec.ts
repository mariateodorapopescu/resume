import { FIELDS, fromFormValues, toFormValues } from './fields';

describe('admin form helpers', () => {
  it('turns lists into text and back', () => {
    const item = { title: 'X', slug: 'x', tech: ['C', 'Java'], highlights: ['a', 'b'], featured: true, order: 3, repo_url: null };
    const values = toFormValues(FIELDS.projects, item);
    expect(values['tech']).toBe('C, Java');
    expect(values['highlights']).toBe('a\nb');

    const back = fromFormValues(FIELDS.projects, { ...values, tech: ' C ,Java, , Rust' });
    expect(back['tech']).toEqual(['C', 'Java', 'Rust']);
    expect(back['highlights']).toEqual(['a', 'b']);
    expect(back['order']).toBe(3);
    expect(back['repo_url']).toBeNull();
    expect(back['featured']).toBe(true);
  });
});

describe('links fields', () => {
  it('turns "Label | url" lines into links and back', () => {
    const fields = FIELDS.research;
    const values = toFormValues(fields, null);
    values['title'] = 'Paper';
    values['links'] = 'PDF | https://example.org/a.pdf\nhttps://example.org/b';
    const out = fromFormValues(fields, values);
    expect(out['links']).toEqual([
      { label: 'PDF', url: 'https://example.org/a.pdf' },
      { label: 'https://example.org/b', url: 'https://example.org/b' },
    ]);
    expect(toFormValues(fields, out)['links']).toBe('PDF | https://example.org/a.pdf\nhttps://example.org/b | https://example.org/b');
  });
});

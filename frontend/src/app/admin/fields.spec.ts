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

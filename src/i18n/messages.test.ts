import { en } from './en';
import { fr } from './fr';

type Leaf = [path: string, en: unknown, fr: unknown];
function leaves(a: Record<string, unknown>, b: Record<string, unknown>, prefix = ''): Leaf[] {
  return Object.keys(a).flatMap((k) => {
    const p = prefix ? `${prefix}.${k}` : k;
    const x = a[k];
    return x && typeof x === 'object' ? leaves(x as Record<string, unknown>, b[k] as Record<string, unknown>, p) : [[p, x, b[k]] as Leaf];
  });
}
const render = (v: unknown) => (typeof v === 'function' ? (v as (...a: string[]) => string)('{a}', '{b}', '{c}') : v);
// Words that are the same in both languages.
const SAME = new Set(['Lyssasky', 'EN', 'FR', 'design']);

describe('messages', () => {
  const all = leaves(en as unknown as Record<string, unknown>, fr as unknown as Record<string, unknown>);
  it('every French string is non-empty', () => {
    for (const [p, , f] of all) expect(String(render(f) ?? '').trim(), p).not.toBe('');
  });
  it('French differs from English for every string longer than 3 characters', () => {
    for (const [p, e, f] of all) {
      const re = String(render(e)); const rf = String(render(f));
      if (re.length > 3 && !SAME.has(re)) expect(rf, p).not.toBe(re);
    }
  });
});

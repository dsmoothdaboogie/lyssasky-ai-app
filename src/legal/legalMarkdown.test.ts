import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { legalMarkdown } from './legalMarkdown';
import { TERMS_EFFECTIVE, TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from './terms';
import { PRIVACY_EFFECTIVE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from './privacy';

describe('legalMarkdown', () => {
  it('renders a lawyer-review copy with a DRAFT banner, version and every section', () => {
    const md = legalMarkdown({ title: 'Terms of Use', version: '1', effective: '1 Jan', intro: ['Hi [there](/x).'], sections: [{ heading: '1. A', paragraphs: ['p'], bullets: ['b'], after: ['z'] }] });
    expect(md).toContain('# Lyssasky Room Preview — Terms of Use');
    expect(md).toContain('DRAFT');
    expect(md).toContain('Version 1 · Effective 1 Jan');
    expect(md).toContain('Hi [there](/x).');
    expect(md).toContain('## 1. A\n\np\n\n- b\n\nz');
  });

  it.each([
    ['docs/legal/terms-draft.md', { title: 'Terms of Use', version: TERMS_VERSION, effective: TERMS_EFFECTIVE, intro: TERMS_INTRO, sections: TERMS_SECTIONS }],
    ['docs/legal/privacy-draft.md', { title: 'Privacy Policy', version: PRIVACY_VERSION, effective: PRIVACY_EFFECTIVE, intro: PRIVACY_INTRO, sections: PRIVACY_SECTIONS }],
  ])('%s matches what the site shows (run npm run legal:docs after editing the copy)', (path, doc) => {
    expect(readFileSync(resolve(__dirname, '../..', path), 'utf8')).toBe(legalMarkdown(doc));
  });
});

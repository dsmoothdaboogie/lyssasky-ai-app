// Regenerates docs/legal/*-draft.md from the copy the site shows (src/legal).
import { writeFileSync } from 'node:fs';
import { legalMarkdown } from '../src/legal/legalMarkdown';
import { TERMS_EFFECTIVE, TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from '../src/legal/terms';
import { PRIVACY_EFFECTIVE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from '../src/legal/privacy';

writeFileSync('docs/legal/terms-draft.md', legalMarkdown({ title: 'Terms of Use', version: TERMS_VERSION, effective: TERMS_EFFECTIVE, intro: TERMS_INTRO, sections: TERMS_SECTIONS }));
writeFileSync('docs/legal/privacy-draft.md', legalMarkdown({ title: 'Privacy Policy', version: PRIVACY_VERSION, effective: PRIVACY_EFFECTIVE, intro: PRIVACY_INTRO, sections: PRIVACY_SECTIONS }));
console.log('Wrote docs/legal/terms-draft.md and docs/legal/privacy-draft.md');

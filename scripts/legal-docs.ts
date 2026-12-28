// Regenerates docs/legal/*-draft(.fr).md from the copy the site shows (src/legal).
import { writeFileSync } from 'node:fs';
import { legalMarkdown } from '../src/legal/legalMarkdown';
import { TERMS_EFFECTIVE, TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from '../src/legal/terms';
import { PRIVACY_EFFECTIVE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from '../src/legal/privacy';
import { TERMS_EFFECTIVE_FR, TERMS_INTRO_FR, TERMS_SECTIONS_FR, TERMS_VERSION_FR } from '../src/legal/terms.fr';
import { PRIVACY_EFFECTIVE_FR, PRIVACY_INTRO_FR, PRIVACY_SECTIONS_FR, PRIVACY_VERSION_FR } from '../src/legal/privacy.fr';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';

writeFileSync('docs/legal/terms-draft.md', legalMarkdown({ title: en.layout.terms, version: TERMS_VERSION, effective: TERMS_EFFECTIVE, intro: TERMS_INTRO, sections: TERMS_SECTIONS }));
writeFileSync('docs/legal/privacy-draft.md', legalMarkdown({ title: en.layout.privacy, version: PRIVACY_VERSION, effective: PRIVACY_EFFECTIVE, intro: PRIVACY_INTRO, sections: PRIVACY_SECTIONS }));
writeFileSync('docs/legal/terms-draft.fr.md', legalMarkdown({ title: fr.layout.terms, version: TERMS_VERSION_FR, effective: TERMS_EFFECTIVE_FR, intro: TERMS_INTRO_FR, sections: TERMS_SECTIONS_FR }, 'fr'));
writeFileSync('docs/legal/privacy-draft.fr.md', legalMarkdown({ title: fr.layout.privacy, version: PRIVACY_VERSION_FR, effective: PRIVACY_EFFECTIVE_FR, intro: PRIVACY_INTRO_FR, sections: PRIVACY_SECTIONS_FR }, 'fr'));
console.log('Wrote docs/legal/{terms,privacy}-draft.md and their .fr.md copies');

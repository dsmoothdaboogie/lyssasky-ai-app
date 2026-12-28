import { LegalDocument } from './LegalDocument';
import { TERMS_EFFECTIVE, TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from './terms';
import { TERMS_EFFECTIVE_FR, TERMS_INTRO_FR, TERMS_SECTIONS_FR, TERMS_VERSION_FR } from './terms.fr';
import { useLang } from '../i18n/useLang';

/** Public Terms of Use at /terms (linked from every funnel screen and the email step), in the customer's language. */
export function TermsPage() {
  const { t, lang } = useLang();
  const fr = lang === 'fr';
  return (
    <LegalDocument
      title={t.layout.terms}
      version={fr ? TERMS_VERSION_FR : TERMS_VERSION}
      effective={fr ? TERMS_EFFECTIVE_FR : TERMS_EFFECTIVE}
      intro={fr ? TERMS_INTRO_FR : TERMS_INTRO}
      sections={fr ? TERMS_SECTIONS_FR : TERMS_SECTIONS}
    />
  );
}

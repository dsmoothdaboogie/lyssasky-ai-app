import { LegalDocument } from './LegalDocument';
import { TERMS_EFFECTIVE, TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from './terms';

/** Public Terms of Use at /terms (linked from every funnel screen and the email step). */
export function TermsPage() {
  return (
    <LegalDocument
      title="Terms of Use"
      version={TERMS_VERSION}
      effective={TERMS_EFFECTIVE}
      intro={TERMS_INTRO}
      sections={TERMS_SECTIONS}
    />
  );
}

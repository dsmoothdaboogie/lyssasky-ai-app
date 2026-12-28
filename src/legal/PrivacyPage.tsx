import { LegalDocument } from './LegalDocument';
import { PRIVACY_EFFECTIVE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from './privacy';
import { PRIVACY_EFFECTIVE_FR, PRIVACY_INTRO_FR, PRIVACY_SECTIONS_FR, PRIVACY_VERSION_FR } from './privacy.fr';
import { useLang } from '../i18n/useLang';

/** Public Privacy Policy at /privacy (linked from every funnel screen, the upload step and the email step), in the customer's language. */
export function PrivacyPage() {
  const { t, lang } = useLang();
  const fr = lang === 'fr';
  return (
    <LegalDocument
      title={t.layout.privacy}
      version={fr ? PRIVACY_VERSION_FR : PRIVACY_VERSION}
      effective={fr ? PRIVACY_EFFECTIVE_FR : PRIVACY_EFFECTIVE}
      intro={fr ? PRIVACY_INTRO_FR : PRIVACY_INTRO}
      sections={fr ? PRIVACY_SECTIONS_FR : PRIVACY_SECTIONS}
    />
  );
}

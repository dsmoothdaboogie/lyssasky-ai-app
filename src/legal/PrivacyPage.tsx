import { LegalDocument } from './LegalDocument';
import { PRIVACY_EFFECTIVE, PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from './privacy';

/** Public Privacy Policy at /privacy (linked from every funnel screen, the upload step and the email step). */
export function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      version={PRIVACY_VERSION}
      effective={PRIVACY_EFFECTIVE}
      intro={PRIVACY_INTRO}
      sections={PRIVACY_SECTIONS}
    />
  );
}

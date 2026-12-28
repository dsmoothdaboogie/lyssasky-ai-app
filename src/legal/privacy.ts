import type { LegalSection } from './LegalDocument';

/**
 * Customer-facing Privacy Policy (PIPEDA). docs/legal/privacy-draft.md is
 * generated from this file (npm run legal:docs) for lawyer review. Keep it
 * true to what the app actually collects: if a new field is stored on a
 * lead, say so here and bump the version.
 */
export const PRIVACY_VERSION = '2026-12-27';
export const PRIVACY_EFFECTIVE = '27 December 2026';

export const PRIVACY_INTRO = [
  'This policy explains how Lyssasky Design Inc. ("Lyssasky", "we", "us") handles personal information collected through the Lyssasky Room Preview at design.lyssasky.com (the "Service"). We follow Canada\'s Personal Information Protection and Electronic Documents Act (PIPEDA).',
];

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    heading: '1. What we collect',
    bullets: [
      'Your room photo.',
      'Anything you choose to tell us about your room: what you want to change, what you want to keep, your biggest challenges, and your style, mood, budget, timeline and wall-colour choices.',
      'Your email address.',
      'If you book a chat: your name, and your phone number and note if you give them.',
      'A record of your consent: which version of our Terms of Use you agreed to, when, and the IP address you agreed from; and whether you asked for styling-tip emails.',
      'Basic usage information, such as which steps of the Service you reached, linked to an anonymous ID kept in your browser. We don\'t use advertising cookies.',
      'Card payments are handled by our payment provider (Stripe). We never see or store your card number.',
    ],
  },
  {
    heading: '2. Why we use it',
    bullets: [
      'To create your styling notes and concept images.',
      'To email you your results and your Room Pass link.',
      'If you book a chat, so Marjorie can prepare for it.',
      'To understand, in total, which parts of the Service work, and to prevent misuse (for example, daily limits on free room reads).',
      'To send you styling tips and offers, only if you ticked the box asking for them. Every such email has an unsubscribe link.',
    ],
    after: ['We don\'t sell your personal information.'],
  },
  {
    heading: '3. Who processes it',
    bullets: [
      'Google, through Firebase and Google Cloud, hosts the Service and stores your information.',
      'Google Gemini, Google\'s AI service, reads your photo and the text you enter to create your notes and images. We use Google\'s paid Gemini service; under Google\'s terms for paid services, Google does not use this content to improve its products, though it may keep it for a limited time to detect abuse.',
      'Our email delivery provider sends your results and any emails you asked for.',
      'Stripe processes payments.',
      'Marjorie and the Lyssasky team can see your information to follow up with you. We are responsible for your information when these providers handle it for us, and we only share what they need.',
    ],
  },
  {
    heading: '4. Where it is stored',
    paragraphs: [
      'Your photo, answers and results are stored in Google Cloud\'s Montréal region in Canada. AI processing by Google, and some of our providers\' services, may take place outside Canada, including the United States. Information processed outside Canada may be accessible to courts, law enforcement and national security authorities there.',
    ],
  },
  {
    heading: '5. How long we keep it',
    paragraphs: [
      'We keep your photo, answers and results so your results link keeps working and Marjorie can follow up. We review stored information at least once a year and delete what we no longer need. You can ask us to delete yours at any time.',
    ],
  },
  {
    heading: '6. Your choices and rights',
    bullets: [
      'You can ask to see the personal information we hold about you, ask us to correct it, or ask us to delete it. We\'ll reply within 30 days.',
      'You can stop styling-tip emails at any time with the unsubscribe link or by emailing us.',
      'The Service needs your photo to work. If you withdraw consent to us processing it, we can\'t create results for you.',
      'If you\'re not satisfied with how we handle a request, you can contact the [Office of the Privacy Commissioner of Canada](https://www.priv.gc.ca).',
    ],
  },
  {
    heading: '7. Keeping it safe',
    paragraphs: [
      'Only Marjorie and the Lyssasky team can see customer information, using secured accounts. Google encrypts stored information and information sent to and from the Service.',
    ],
  },
  {
    heading: '8. Children',
    paragraphs: [
      'The Service is for adults. Please don\'t upload photos that show people, especially children.',
    ],
  },
  {
    heading: '9. Changes',
    paragraphs: [
      'We may update this policy. The version and effective date at the top show the latest. If a change affects how we use information we already hold, we\'ll ask for your consent where the law requires it.',
    ],
  },
  {
    heading: '10. Contact',
    paragraphs: [
      'Our privacy contact is Marjorie at Lyssasky Design Inc., Georgetown, Ontario: [lyssaskydesign@gmail.com](mailto:lyssaskydesign@gmail.com).',
    ],
  },
];

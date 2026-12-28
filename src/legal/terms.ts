import type { LegalSection } from './LegalDocument';

/**
 * Customer-facing Terms of Use. docs/legal/terms-draft.md is generated from
 * this file (npm run legal:docs) for lawyer review. Bump TERMS_VERSION and
 * TERMS_EFFECTIVE on every change: the version a customer agreed to is
 * stored on their lead.
 */
export const TERMS_VERSION = '2026-12-27';
export const TERMS_EFFECTIVE = '27 December 2026';

export const TERMS_INTRO = [
  'These terms cover your use of the Lyssasky Room Preview at design.lyssasky.com (the "Service"). The Service is run by Lyssasky Design Inc. ("Lyssasky", "we", "us"). You accept these terms when you tick the box before checkout. Our [Privacy Policy](/privacy) explains how we handle your information.',
  'You must be at least 18, or the age of majority where you live, to buy a Room Pass.',
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: '1. What the Service is',
    paragraphs: [
      'The Service uses artificial intelligence (AI) to create concept images: pictures of how a room might look in a chosen style. It also gives short, general styling notes about your photo and suggests paint colours.',
      'Everything the Service produces, including images, notes, lists of changes and paint suggestions, is for inspiration only. It is generated automatically by AI, using design rules Marjorie set, and is not reviewed by Marjorie or any designer before you see it.',
    ],
  },
  {
    heading: '2. AI concept images are not a design plan',
    paragraphs: ['You understand and agree that:'],
    bullets: [
      'Images are illustrations, not plans. They may show furniture, sizes, layouts, lighting, finishes or proportions that are inaccurate, unrealistic or impossible in your space. They are not drawn to scale and must not be used for measurements.',
      'Products may not exist. Furniture, decor, lighting, fabrics and finishes in an image are created by AI. They may not exist, may not be for sale, and may look different from any real product. We do not sell, recommend or guarantee any product shown.',
      'Colours are approximate. Paint colours on screen, in images and as swatches depend on your screen, the lighting and the AI, and will not exactly match the real paint. Always test a physical sample in your room before buying or painting. Brand names (Farrow & Ball, Benjamin Moore, Sherwin-Williams, Portola Paints) are used to identify colours only; we are not affiliated with or endorsed by those companies, and availability varies by region (for example, Portola Paints ships from the US). All trademarks belong to their owners.',
      'AI can make mistakes. Images may change or misrepresent parts of your room (for example windows, doors, floors or built-ins), even though the Service tries to keep them the same. Notes may be incomplete or wrong.',
    ],
  },
  {
    heading: '3. Not professional, structural or safety advice',
    paragraphs: [
      'The Service does not provide professional design, architectural, engineering, electrical, plumbing, building-code, accessibility, fire-safety or child- and pet-safety advice. Nothing in an image or note means a change is safe, permitted, compliant with building codes or suitable for your home.',
      'Before you buy, build, install, remove, mount, wire or repaint anything, check with qualified professionals and follow the manufacturer\'s instructions and local codes. You are responsible for decisions you make and work you do or arrange based on the Service.',
      'If you want advice tailored to your room, Marjorie offers a free 15-minute chat and paid styling services. Those services are covered by a separate written agreement, not by these terms.',
    ],
  },
  {
    heading: '4. Your photos',
    bullets: [
      'Upload only photos you have the right to use, for example of your own home or a space you have permission to photograph. Don\'t upload photos that show people (especially children), personal documents, screens, addresses or anything else you don\'t want processed.',
      'You keep ownership of your photos. You give us permission to store your photo, send it to our AI provider to create your results, and keep it with your results so you can see them during and after your Room Pass.',
      'We will not use your photos or results in marketing, social media or our portfolio without your separate written permission.',
      'Your photo and the text you enter are processed by Google (through its Gemini AI service) and stored on Google Cloud and Firebase. See our [Privacy Policy](/privacy) for details, including how to ask us to delete your information.',
    ],
  },
  {
    heading: '5. The images we create',
    paragraphs: [
      'You may use the concept images for personal, non-commercial purposes, for example to plan your own room or share with friends and family. We grant you a personal licence to do so, and we don\'t claim ownership of your results as against you. Because they are AI-generated, we make no promise that an image is unique or protected by copyright. Don\'t present an image as a real photograph of a finished room, or as Marjorie\'s professional design work.',
    ],
  },
  {
    heading: '6. Room Pass and payment',
    bullets: [
      'A Room Pass costs $5 CAD, all-in. No tax is charged. It includes your first look plus up to 5 restyles, available for 7 days from purchase. Unused restyles expire at the end of the 7 days. Your results stay viewable afterwards through your results link.',
      'Perks shown with a Room Pass (such as a free 15-minute chat or a discount code) have their own conditions, shown with the perk, and may expire.',
      'All sales are final once your first look is created, except where the law gives you a right to a refund. If a problem on our side stops your first look or a restyle from being created, we\'ll re-run it. If we can\'t, we\'ll refund you.',
      'If a restyle fails for a technical reason, it is not counted against your Room Pass.',
    ],
  },
  {
    heading: '7. Acceptable use',
    paragraphs: [
      'Don\'t use the Service to upload unlawful, offensive or infringing content; to try to break, overload, scrape or reverse-engineer it; or to resell it. We may refuse, limit (for example by capping free room reads per day) or end access if the Service is misused.',
      'If we end your access for misuse, you won\'t get a refund. If we end it for any other reason, we\'ll refund any unused Room Pass.',
    ],
  },
  {
    heading: '8. No guarantee',
    paragraphs: [
      'The Service is provided "as is" and "as available." To the extent the law allows, we make no promises that it will be accurate, uninterrupted, error-free or suitable for any particular purpose, or that results will meet your expectations. This does not affect any warranty or right you have under consumer protection law.',
    ],
  },
  {
    heading: '9. Limitation of liability',
    paragraphs: [
      'To the extent the law allows, we are not responsible for decisions you make or work you do based on the Service, or for indirect losses. Our total liability is limited to the greater of the amount you paid or $50.',
      'Nothing here limits liability for our own fraud, gross negligence or wilful misconduct, for personal injury caused by our negligence, or any right you have under consumer protection law. This section also protects Marjorie and our contractors.',
    ],
  },
  {
    heading: '10. Photos you don\'t have the right to use',
    paragraphs: [
      'If you upload a photo you don\'t have the right to use and someone makes a claim against us because of it, you\'re responsible for that claim.',
    ],
  },
  {
    heading: '11. Changes',
    paragraphs: [
      'We may update these terms. The version and effective date at the top show the latest. Changes apply from the date they\'re posted and don\'t affect a Room Pass you already bought.',
    ],
  },
  {
    heading: '12. Law and disputes',
    paragraphs: [
      'These terms are governed by Ontario law. You may bring a claim in the courts of Ontario, including Small Claims Court, or anywhere else consumer law allows. If you live in another province, you keep the protections of that province\'s consumer laws.',
    ],
  },
  {
    heading: '13. General',
    paragraphs: [
      'These terms and our Privacy Policy are the whole agreement between you and us about the Service. If any part of these terms is unenforceable, the rest still applies.',
    ],
  },
  {
    heading: '14. Contact',
    paragraphs: ['Lyssasky Design Inc. · [lyssaskydesign@gmail.com](mailto:lyssaskydesign@gmail.com) · Georgetown, Ontario'],
  },
];

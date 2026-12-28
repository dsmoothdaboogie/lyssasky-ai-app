/**
 * Customer-facing Terms of Use. Keep in step with docs/legal/terms-draft.md
 * (the copy for legal review) and bump TERMS_VERSION on every change: the
 * version a customer agreed to is stored on their lead.
 */
export const TERMS_VERSION = '2026-12-28';

export interface TermsSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  after?: string[];
}

export const TERMS_INTRO = [
  'These terms cover your use of the Lyssasky Room Preview at design.lyssasky.com (the "Service"). The Service is run by Lyssasky Design Inc. ("Lyssasky", "we", "us"). By uploading a photo or buying a Room Pass, you agree to these terms. If you don\'t agree, please don\'t use the Service.',
];

export const TERMS_SECTIONS: TermsSection[] = [
  {
    heading: '1. What the Service is',
    paragraphs: [
      'The Service uses artificial intelligence (AI) to create concept images: pictures of how a room might look in a chosen style. It also gives short, general styling notes about your photo and suggests paint colours.',
      'Everything the Service produces, including images, notes, lists of changes and paint suggestions, is for inspiration only. It is generated automatically by AI and is not reviewed by Marjorie or any designer before you see it.',
    ],
  },
  {
    heading: '2. AI concept images are not a design plan',
    paragraphs: ['You understand and agree that:'],
    bullets: [
      'Images are illustrations, not plans. They may show furniture, sizes, layouts, lighting, finishes or proportions that are inaccurate, unrealistic or impossible in your space. They are not drawn to scale and must not be used for measurements.',
      'Products may not exist. Furniture, decor, lighting, fabrics and finishes in an image are created by AI. They may not exist, may not be for sale, and may look different from any real product. We do not sell, recommend or guarantee any product shown.',
      'Colours are approximate. Paint colours on screen, in images and as swatches depend on your screen, the lighting and the AI, and will not exactly match the real paint. Always test a physical sample in your room before buying or painting. Brand names (Farrow & Ball, Benjamin Moore, Sherwin-Williams, Portola Paints) are used to identify colours only; we are not affiliated with or endorsed by those companies, and availability varies by region (for example, Portola Paints ships from the US).',
      'AI can make mistakes. Images may change or misrepresent parts of your room (for example windows, doors, floors or built-ins), even though the Service tries to keep them the same. Notes may be incomplete or wrong.',
    ],
  },
  {
    heading: '3. Not professional, structural or safety advice',
    paragraphs: [
      'The Service does not provide professional design, architectural, engineering, electrical, plumbing, building-code, accessibility, fire-safety or child- and pet-safety advice. Nothing in an image or note means a change is safe, permitted, compliant with building codes or suitable for your home.',
      'Before you buy, build, install, remove, mount, wire or repaint anything, check with qualified professionals and follow the manufacturer\'s instructions and local codes. You are responsible for any decision you make and any work you do or arrange based on the Service.',
      'If you want advice tailored to your room, Marjorie offers a free 15-minute chat and paid styling services. Those services are covered by a separate written agreement, not by these terms.',
    ],
  },
  {
    heading: '4. Your photos',
    bullets: [
      'Upload only photos you have the right to use, for example of your own home or a space you have permission to photograph. Don\'t upload photos that show people (especially children), personal documents, screens, addresses or anything else you don\'t want processed.',
      'You keep ownership of your photos. You give us permission to store your photo, send it to our AI provider to create your results, and keep it with your results so you can see them during and after your Room Pass.',
      'We will not use your photos or results in marketing, social media or our portfolio without your separate written permission.',
      'Your photo and the text you enter are processed by a third-party AI provider (Google, through its Gemini service) and stored with Google Cloud and Firebase. Email us to ask how your data is handled or to ask us to delete it.',
    ],
  },
  {
    heading: '5. The images we create',
    paragraphs: [
      'You may use the concept images for personal, non-commercial purposes, for example to plan your own room or share with friends and family. Because they are AI-generated, we make no promise that an image is unique or protected by copyright. Don\'t present an image as a real photograph of a finished room, or as Marjorie\'s professional design work.',
    ],
  },
  {
    heading: '6. Room Pass and payment',
    bullets: [
      'A Room Pass costs $5 CAD. It includes your first look plus up to 5 restyles, available for 7 days from purchase. Unused restyles expire at the end of the 7 days. Your results stay viewable afterwards through your results link.',
      'Perks shown with a Room Pass (such as a free 15-minute chat or a discount code) have their own conditions, shown with the perk, and may expire.',
      'No refunds. Because results are generated instantly, all Room Pass sales are final. If a technical problem on our side stops your first look from being created, contact us and we\'ll re-run it.',
      'If a restyle fails for a technical reason, it is not counted against your Room Pass.',
    ],
  },
  {
    heading: '7. Acceptable use',
    paragraphs: [
      'Don\'t use the Service to upload unlawful, offensive or infringing content; to try to break, overload, scrape or reverse-engineer it; or to resell it. We may refuse, limit (for example by capping free room reads per day) or end access if the Service is misused.',
    ],
  },
  {
    heading: '8. No guarantee',
    paragraphs: [
      'The Service is provided "as is" and "as available." To the fullest extent the law allows, we make no promises that it will be accurate, uninterrupted, error-free or suitable for any particular purpose, or that results will meet your expectations.',
    ],
  },
  {
    heading: '9. Limitation of liability',
    paragraphs: ['To the fullest extent the law allows:'],
    bullets: [
      'Lyssasky Design Inc., Marjorie and anyone working with them are not liable for any loss, damage, cost or injury arising from your use of the Service or your reliance on any image, note, colour or suggestion. This includes purchases, renovations, painting, installation, property damage, personal injury, or loss of time or money.',
      'If we are found liable anyway, our total liability is limited to the amount you paid for the Room Pass that the claim relates to.',
    ],
    after: ['Nothing in these terms limits rights you have under Ontario consumer protection law that cannot be waived.'],
  },
  {
    heading: '10. Indemnity',
    paragraphs: [
      'You agree to cover any claims, costs or damages brought against Lyssasky Design Inc. or Marjorie because you uploaded a photo you didn\'t have the right to use, or because you broke these terms.',
    ],
  },
  {
    heading: '11. Changes',
    paragraphs: [
      'We may update these terms. The version below shows the latest. Changes apply from the date they\'re posted and don\'t affect a Room Pass you already bought.',
    ],
  },
  {
    heading: '12. Law',
    paragraphs: ['These terms are governed by the laws of the Province of Ontario and the federal laws of Canada that apply there.'],
  },
  {
    heading: '13. Contact',
    paragraphs: ['Lyssasky Design Inc. · lyssaskydesign@gmail.com · Georgetown, Ontario'],
  },
];

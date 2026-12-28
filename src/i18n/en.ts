/** English customer-facing copy. Every key must also exist in fr.ts (enforced by the Messages type). */
export const en = {
  layout: {
    terms: 'Terms of Use',
    privacy: 'Privacy Policy',
    langToggleLabel: 'Language',
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  },
};

export type Messages = typeof en;

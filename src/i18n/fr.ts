import type { Messages } from './en';

/** Canadian French drafts — every line is to be proofread before French is switched on. */
export const fr: Messages = {
  layout: {
    terms: "Conditions d'utilisation",
    privacy: 'Politique de confidentialité',
    langToggleLabel: 'Langue',
    stepOf: (n: number, total: number) => `Étape ${n} sur ${total}`,
  },
};

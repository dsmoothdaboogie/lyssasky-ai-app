import type { Lang } from '../../../src/i18n/lang';

/**
 * Customer email copy in each language. Values are plain text; templates.ts
 * escapes anything interpolated from data. Marjorie's booking email stays
 * English (admin side) and does not use this.
 */
const en = {
  resultReadySubject: 'Your room preview is ready ✨',
  passExpiringSubject: 'Your Room Pass ends tomorrow',
  resultReadyTitle: 'Your room preview is ready! ✨',
  resultReadyIntro: "Marjorie's AI stylist has finished reimagining your space. Take a look:",
  restylesLeft: (n: number) => (n === 0 ? 'no restyles' : `${n} restyle${n === 1 ? '' : 's'}`),
  passLineStart: 'You have ',
  passLineEnd: (date: string) => ` left to try other styles and moods, until ${date}.`,
  perkTitle: 'Your Room Pass perks:',
  perkChat: " a free 15-min chat with Marjorie (she'll have your looks ready),\n    plus ",
  perkOff: (pct: string) => `${pct}% off`,
  perkServices: (virtual: string, refresh: string) => ` Virtual Styling (from ${virtual}) or Room Refresh (from ${refresh})\n    with code `,
  perkUntil: (date: string) => `, valid until ${date}.`,
  passExpiringTitle: 'Your Room Pass ends tomorrow',
  passExpiringIntro: "Here are the looks you've explored:",
  seeLooks: 'See your looks',
  passExpiringCta: "Ready to make one real? Book your free 15-min chat with Marjorie — she'll walk through your looks with you.",
};

export type EmailMessages = typeof en;

const fr: EmailMessages = {
  resultReadySubject: 'Votre aperçu est prêt ✨',
  passExpiringSubject: 'Votre Passe Pièce se termine demain',
  resultReadyTitle: 'Votre aperçu est prêt ! ✨',
  resultReadyIntro: 'La styliste IA de Marjorie a fini de réinventer votre espace. Jetez-y un coup d’œil :',
  restylesLeft: (n: number) => (n === 0 ? 'aucune transformation' : `${n} transformation${n === 1 ? '' : 's'}`),
  passLineStart: 'Il vous reste ',
  passLineEnd: (date: string) => ` pour essayer d’autres styles et ambiances, jusqu’au ${date}.`,
  perkTitle: 'Les avantages de votre Passe Pièce :',
  perkChat: ' une conversation gratuite de 15 min avec Marjorie (elle aura vos styles en main),\n    et ',
  perkOff: (pct: string) => `${pct} % de rabais`,
  perkServices: (virtual: string, refresh: string) => ` sur le stylisme virtuel (à partir de ${virtual}) ou le rafraîchissement de pièce (à partir de ${refresh})\n    avec le code `,
  perkUntil: (date: string) => `, valide jusqu’au ${date}.`,
  passExpiringTitle: 'Votre Passe Pièce se termine demain',
  passExpiringIntro: 'Voici les styles que vous avez explorés :',
  seeLooks: 'Voir vos styles',
  passExpiringCta: 'Prêt à en concrétiser un ? Réservez votre conversation gratuite de 15 min avec Marjorie — elle passera vos styles en revue avec vous.',
};

export const EMAIL_MESSAGES: Record<Lang, EmailMessages> = { en, fr };

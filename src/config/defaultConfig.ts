import type { AppConfig } from '../domain/types';

export const DEFAULT_CONFIG: AppConfig = {
  priceCents: 500,
  currency: 'CAD',
  calendlyUrl: 'https://calendly.com/lyssasky/consult',
  paymentMode: 'mock',
  generationMode: 'mock',
  notifyEmail: 'marjorie@lyssasky.com',
  featureFlags: {},
  passRestyles: 5,
  passDays: 7,
  perkDiscountPct: 10,
  perkDays: 30,
  questionnaire: [
    {
      id: 'roomType', prompt: 'Which room are we restyling?', promptFr: 'Quelle pièce allons-nous transformer ?', type: 'single', required: true,
      options: [
        { value: 'living_room', label: 'Living room', labelFr: 'Salon' },
        { value: 'bedroom', label: 'Bedroom', labelFr: 'Chambre' },
        { value: 'kitchen', label: 'Kitchen', labelFr: 'Cuisine' },
        { value: 'dining', label: 'Dining room', labelFr: 'Salle à manger' },
        { value: 'office', label: 'Office', labelFr: 'Bureau' },
        { value: 'other', label: 'Something else', labelFr: 'Autre pièce' },
      ],
    },
    {
      id: 'styleSlug', prompt: 'Pick a style that speaks to you', promptFr: 'Choisissez le style qui vous ressemble', type: 'gallery', required: true,
      // options are populated at runtime from the styles collection; empty here.
      options: [],
    },
    {
      id: 'colorMood', prompt: "What's the mood?", promptFr: 'Quelle ambiance recherchez-vous ?', type: 'single', required: true,
      options: [
        { value: 'warm_cozy', label: 'Warm & cozy', labelFr: 'Chaleureuse et douillette' },
        { value: 'light_airy', label: 'Light & airy', labelFr: 'Lumineuse et aérée' },
        { value: 'bold_dramatic', label: 'Bold & dramatic', labelFr: 'Audacieuse et spectaculaire' },
        { value: 'neutral_calm', label: 'Neutral & calm', labelFr: 'Neutre et apaisante' },
      ],
    },
    {
      id: 'keep', prompt: 'Anything you want to keep? (optional)', promptFr: 'Quelque chose que vous souhaitez garder ? (facultatif)', type: 'text', required: false,
    },
    {
      id: 'budget', prompt: "What's your rough budget for this room?", promptFr: 'Quel est votre budget approximatif pour cette pièce ?', type: 'single', required: true,
      options: [
        { value: 'under_1k', label: 'Under $1,000', labelFr: 'Moins de 1 000 $' },
        { value: '1k_5k', label: '$1,000 – $5,000', labelFr: '1 000 $ – 5 000 $' },
        { value: '5k_15k', label: '$5,000 – $15,000', labelFr: '5 000 $ – 15 000 $' },
        { value: 'over_15k', label: '$15,000+', labelFr: '15 000 $ et plus' },
      ],
    },
    {
      id: 'timeline', prompt: 'When are you hoping to start?', promptFr: 'Quand aimeriez-vous commencer ?', type: 'single', required: true,
      options: [
        { value: 'just_dreaming', label: 'Just dreaming', labelFr: 'Je rêve pour l’instant' },
        { value: 'within_3_months', label: 'Within 3 months', labelFr: 'D’ici 3 mois' },
        { value: 'asap', label: 'As soon as possible', labelFr: 'Le plus tôt possible' },
      ],
    },
  ],
};

import type { LegalSection } from './LegalDocument';
import { PRIVACY_VERSION } from './privacy';

/**
 * Politique de confidentialité (French). DRAFT translation of privacy.ts for
 * review by a certified (OTTIAQ) translator and the lawyer. Keep it in step
 * with the English (legalParity.test.ts checks). docs/legal/privacy-draft.fr.md
 * is generated from this file (npm run legal:docs).
 */
export const PRIVACY_VERSION_FR = PRIVACY_VERSION;
export const PRIVACY_EFFECTIVE_FR = '27 décembre 2026';

export const PRIVACY_INTRO_FR = [
  'La présente politique explique comment Lyssasky Design Inc. (« Lyssasky », « nous ») traite les renseignements personnels recueillis au moyen de Lyssasky Room Preview, à design.lyssasky.com (le « Service »). Nous respectons la Loi sur la protection des renseignements personnels et les documents électroniques (LPRPDE) du Canada.',
];

export const PRIVACY_SECTIONS_FR: LegalSection[] = [
  {
    heading: '1. Ce que nous recueillons',
    bullets: [
      'La photo de votre pièce.',
      'Tout ce que vous choisissez de nous dire sur votre pièce : ce que vous voulez changer, ce que vous voulez garder, vos plus grands défis, ainsi que vos choix de style, d’ambiance, de budget, d’échéancier et de couleur des murs.',
      'Votre adresse courriel.',
      'Si vous réservez une conversation : votre nom, ainsi que votre numéro de téléphone et votre note si vous les fournissez.',
      'Une preuve de votre consentement : la version de nos Conditions d’utilisation que vous avez acceptée, quand, et l’adresse IP à partir de laquelle vous l’avez acceptée; et si vous avez demandé à recevoir des conseils déco par courriel.',
      'Des renseignements d’utilisation de base, comme les étapes du Service que vous avez atteintes, liés à un identifiant anonyme conservé dans votre navigateur. Nous n’utilisons pas de témoins (cookies) publicitaires.',
      'Les paiements par carte sont traités par notre fournisseur de paiement (Stripe). Nous ne voyons ni ne conservons jamais votre numéro de carte.',
    ],
  },
  {
    heading: '2. Pourquoi nous les utilisons',
    bullets: [
      'Pour créer vos notes de stylisme et vos images conceptuelles.',
      'Pour vous envoyer par courriel vos résultats et le lien de votre Passe Pièce.',
      'Si vous réservez une conversation, pour que Marjorie puisse s’y préparer.',
      'Pour comprendre, de façon globale, quelles parties du Service fonctionnent, et pour prévenir les abus (par exemple, les limites quotidiennes de lectures de pièce gratuites).',
      'Pour vous envoyer des conseils déco et des offres, seulement si vous avez coché la case pour les demander. Chacun de ces courriels comporte un lien de désabonnement.',
    ],
    after: ['Nous ne vendons pas vos renseignements personnels.'],
  },
  {
    heading: '3. Qui les traite',
    bullets: [
      'Google, au moyen de Firebase et de Google Cloud, héberge le Service et conserve vos renseignements.',
      'Google Gemini, le service d’IA de Google, lit votre photo et le texte que vous saisissez pour créer vos notes et vos images. Nous utilisons le service Gemini payant de Google; selon les conditions de Google pour les services payants, Google n’utilise pas ce contenu pour améliorer ses produits, mais peut le conserver pendant une période limitée pour détecter les abus.',
      'Notre fournisseur d’envoi de courriels envoie vos résultats et tout courriel que vous avez demandé.',
      'Stripe traite les paiements.',
      'Marjorie et l’équipe de Lyssasky peuvent voir vos renseignements pour faire un suivi avec vous. Nous sommes responsables de vos renseignements lorsque ces fournisseurs les traitent pour nous, et nous ne leur communiquons que ce dont ils ont besoin.',
    ],
  },
  {
    heading: '4. Où ils sont conservés',
    paragraphs: [
      'Votre photo, vos réponses et vos résultats sont conservés dans la région de Montréal de Google Cloud, au Canada. Le traitement par l’IA de Google, ainsi que certains services de nos fournisseurs, peuvent avoir lieu à l’extérieur du Canada, notamment aux États-Unis. Les renseignements traités à l’extérieur du Canada peuvent être accessibles aux tribunaux, aux organismes d’application de la loi et aux autorités de sécurité nationale de ces pays.',
    ],
  },
  {
    heading: '5. Combien de temps nous les conservons',
    paragraphs: [
      'Nous conservons votre photo, vos réponses et vos résultats pour que votre lien de résultats continue de fonctionner et que Marjorie puisse faire un suivi. Nous passons en revue les renseignements conservés au moins une fois par année et supprimons ceux dont nous n’avons plus besoin. Vous pouvez nous demander de supprimer les vôtres en tout temps.',
    ],
  },
  {
    heading: '6. Vos choix et vos droits',
    bullets: [
      'Vous pouvez demander à consulter les renseignements personnels que nous détenons à votre sujet, nous demander de les corriger ou de les supprimer. Nous vous répondrons dans un délai de 30 jours.',
      'Vous pouvez cesser de recevoir les conseils déco en tout temps au moyen du lien de désabonnement ou en nous écrivant.',
      'Le Service a besoin de votre photo pour fonctionner. Si vous retirez votre consentement à ce que nous la traitions, nous ne pourrons pas créer de résultats pour vous.',
      'Si vous n’êtes pas satisfait de la façon dont nous traitons une demande, vous pouvez communiquer avec le [Commissariat à la protection de la vie privée du Canada](https://www.priv.gc.ca).',
    ],
  },
  {
    heading: '7. Protection des renseignements',
    paragraphs: [
      'Seuls Marjorie et l’équipe de Lyssasky peuvent voir les renseignements des clients, au moyen de comptes sécurisés. Google chiffre les renseignements conservés ainsi que les renseignements transmis vers le Service et à partir de celui-ci.',
    ],
  },
  {
    heading: '8. Enfants',
    paragraphs: [
      'Le Service s’adresse aux adultes. Veuillez ne pas téléverser de photos montrant des personnes, surtout des enfants.',
    ],
  },
  {
    heading: '9. Modifications',
    paragraphs: [
      'Nous pouvons mettre à jour la présente politique. La version et la date d’entrée en vigueur indiquées en haut correspondent à la plus récente. Si une modification touche la façon dont nous utilisons des renseignements que nous détenons déjà, nous demanderons votre consentement lorsque la loi l’exige.',
    ],
  },
  {
    heading: '10. Nous joindre',
    paragraphs: [
      'La personne responsable de la protection des renseignements personnels est Marjorie, chez Lyssasky Design Inc., Georgetown (Ontario) : [lyssaskydesign@gmail.com](mailto:lyssaskydesign@gmail.com).',
    ],
  },
];

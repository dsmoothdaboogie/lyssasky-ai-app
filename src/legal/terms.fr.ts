import type { LegalSection } from './LegalDocument';
import { TERMS_VERSION } from './terms';

/**
 * Conditions d’utilisation (French). DRAFT translation of terms.ts for review
 * by a certified (OTTIAQ) translator and the lawyer. Keep it in step with the
 * English: same sections, bullets and links (legalParity.test.ts checks).
 * docs/legal/terms-draft.fr.md is generated from this file (npm run legal:docs).
 */
export const TERMS_VERSION_FR = TERMS_VERSION;
export const TERMS_EFFECTIVE_FR = '27 décembre 2026';

export const TERMS_INTRO_FR = [
  'Les présentes conditions encadrent votre utilisation de Lyssasky Room Preview, à design.lyssasky.com (le « Service »). Le Service est exploité par Lyssasky Design Inc. (« Lyssasky », « nous »). Vous acceptez ces conditions en cochant la case avant le paiement. Notre [Politique de confidentialité](/privacy) explique comment nous traitons vos renseignements.',
  'Vous devez avoir au moins 18 ans, ou l’âge de la majorité là où vous habitez, pour acheter une Passe Pièce.',
];

export const TERMS_SECTIONS_FR: LegalSection[] = [
  {
    heading: '1. Ce qu’est le Service',
    paragraphs: [
      'Le Service utilise l’intelligence artificielle (IA) pour créer des images conceptuelles, c’est-à-dire des illustrations de ce à quoi une pièce pourrait ressembler dans un style choisi. Il fournit aussi de courtes notes de stylisme générales sur votre photo et suggère des couleurs de peinture.',
      'Tout ce que produit le Service, y compris les images, les notes, les listes de changements et les suggestions de peinture, est fourni à titre d’inspiration seulement. Ce contenu est généré automatiquement par l’IA, à partir de règles de design établies par Marjorie, et n’est révisé ni par Marjorie ni par aucun designer avant que vous le voyiez.',
    ],
  },
  {
    heading: '2. Les images conceptuelles IA ne sont pas un plan de design',
    paragraphs: ['Vous comprenez et acceptez ce qui suit :'],
    bullets: [
      'Les images sont des illustrations, pas des plans. Elles peuvent montrer des meubles, des dimensions, des aménagements, un éclairage, des finis ou des proportions inexacts, irréalistes ou impossibles dans votre espace. Elles ne sont pas à l’échelle et ne doivent pas servir à prendre des mesures.',
      'Les produits peuvent ne pas exister. Les meubles, la décoration, les luminaires, les tissus et les finis d’une image sont créés par l’IA. Ils peuvent ne pas exister, ne pas être offerts en vente et différer de tout produit réel. Nous ne vendons, ne recommandons et ne garantissons aucun produit montré.',
      'Les couleurs sont approximatives. Les couleurs de peinture à l’écran, dans les images et dans les échantillons dépendent de votre écran, de l’éclairage et de l’IA, et ne correspondront pas exactement à la peinture réelle. Testez toujours un échantillon physique dans votre pièce avant d’acheter ou de peindre. Les noms de marque (Farrow & Ball, Benjamin Moore, Sherwin-Williams, Portola Paints) servent uniquement à identifier les couleurs; nous ne sommes ni affiliés à ces entreprises ni approuvés par elles, et la disponibilité varie selon la région (par exemple, Portola Paints expédie à partir des États-Unis). Toutes les marques de commerce appartiennent à leurs propriétaires.',
      'L’IA peut se tromper. Les images peuvent modifier ou mal représenter des éléments de votre pièce (par exemple les fenêtres, les portes, les planchers ou les éléments encastrés), même si le Service tente de les conserver tels quels. Les notes peuvent être incomplètes ou erronées.',
    ],
  },
  {
    heading: '3. Pas un avis professionnel, structurel ou de sécurité',
    paragraphs: [
      'Le Service ne fournit aucun avis professionnel en design, en architecture, en ingénierie, en électricité, en plomberie, en conformité au code du bâtiment, en accessibilité, en sécurité incendie ou en sécurité des enfants et des animaux. Rien dans une image ou une note ne signifie qu’un changement est sécuritaire, permis, conforme au code du bâtiment ou adapté à votre maison.',
      'Avant d’acheter, de construire, d’installer, d’enlever, de fixer, de câbler ou de repeindre quoi que ce soit, consultez des professionnels qualifiés et suivez les directives du fabricant et les codes locaux. Vous êtes responsable des décisions que vous prenez et des travaux que vous faites ou faites faire en vous fondant sur le Service.',
      'Si vous souhaitez des conseils adaptés à votre pièce, Marjorie offre une conversation gratuite de 15 minutes et des services de stylisme payants. Ces services sont régis par une entente écrite distincte, et non par les présentes conditions.',
    ],
  },
  {
    heading: '4. Vos photos',
    bullets: [
      'Téléversez seulement des photos que vous avez le droit d’utiliser, par exemple de votre propre maison ou d’un espace que vous avez la permission de photographier. Ne téléversez pas de photos montrant des personnes (surtout des enfants), des documents personnels, des écrans, des adresses ou toute autre chose que vous ne voulez pas voir traitée.',
      'Vous demeurez propriétaire de vos photos. Vous nous autorisez à conserver votre photo, à l’envoyer à notre fournisseur d’IA pour créer vos résultats et à la garder avec vos résultats afin que vous puissiez les consulter pendant et après votre Passe Pièce.',
      'Nous n’utiliserons pas vos photos ni vos résultats dans notre marketing, sur les réseaux sociaux ou dans notre portfolio sans votre autorisation écrite distincte.',
      'Votre photo et le texte que vous saisissez sont traités par Google (au moyen de son service d’IA Gemini) et conservés sur Google Cloud et Firebase. Consultez notre [Politique de confidentialité](/privacy) pour en savoir plus, notamment sur la façon de nous demander de supprimer vos renseignements.',
    ],
  },
  {
    heading: '5. Les images que nous créons',
    paragraphs: [
      'Vous pouvez utiliser les images conceptuelles à des fins personnelles et non commerciales, par exemple pour planifier votre propre pièce ou les montrer à vos amis et à votre famille. Nous vous accordons une licence personnelle à cette fin, et nous ne revendiquons pas, à votre encontre, la propriété de vos résultats. Comme elles sont générées par l’IA, nous ne promettons pas qu’une image est unique ou protégée par le droit d’auteur. Ne présentez pas une image comme une vraie photo d’une pièce terminée ni comme le travail de design professionnel de Marjorie.',
    ],
  },
  {
    heading: '6. Passe Pièce et paiement',
    bullets: [
      'Une Passe Pièce coûte 5 $ CA, tout compris. Aucune taxe n’est facturée. Elle comprend votre premier style et jusqu’à 5 transformations supplémentaires, offerts pendant 7 jours à compter de l’achat. Les transformations non utilisées expirent à la fin des 7 jours. Vos résultats restent consultables par la suite au moyen de votre lien de résultats.',
      'Les avantages offerts avec une Passe Pièce (comme une conversation gratuite de 15 minutes ou un code de rabais) ont leurs propres conditions, indiquées avec l’avantage, et peuvent expirer.',
      'Toutes les ventes sont finales une fois votre premier style créé, sauf si la loi vous donne droit à un remboursement. Si un problème de notre côté empêche la création de votre premier style ou d’une transformation, nous la relancerons. Si nous n’y parvenons pas, nous vous rembourserons.',
      'Si une transformation échoue pour une raison technique, elle n’est pas déduite de votre Passe Pièce.',
    ],
  },
  {
    heading: '7. Utilisation acceptable',
    paragraphs: [
      'N’utilisez pas le Service pour téléverser du contenu illégal, offensant ou contrefait; pour tenter de le briser, de le surcharger, d’en extraire les données ou d’en faire l’ingénierie inverse; ni pour le revendre. Nous pouvons refuser, limiter (par exemple en plafonnant le nombre de lectures de pièce gratuites par jour) ou mettre fin à l’accès en cas d’utilisation abusive du Service.',
      'Si nous mettons fin à votre accès pour utilisation abusive, vous ne serez pas remboursé. Si nous y mettons fin pour toute autre raison, nous rembourserons toute Passe Pièce non utilisée.',
    ],
  },
  {
    heading: '8. Aucune garantie',
    paragraphs: [
      'Le Service est fourni « tel quel » et « selon sa disponibilité ». Dans la mesure permise par la loi, nous ne promettons pas qu’il sera exact, ininterrompu, exempt d’erreurs ou adapté à un usage particulier, ni que les résultats répondront à vos attentes. Cela ne porte pas atteinte aux garanties ou aux droits dont vous bénéficiez en vertu des lois sur la protection du consommateur.',
    ],
  },
  {
    heading: '9. Limitation de responsabilité',
    paragraphs: [
      'Dans la mesure permise par la loi, nous ne sommes pas responsables des décisions que vous prenez ou des travaux que vous effectuez en vous fondant sur le Service, ni des pertes indirectes. Notre responsabilité totale est limitée au plus élevé des montants suivants : la somme que vous avez payée ou 50 $.',
      'Rien dans les présentes ne limite notre responsabilité en cas de fraude, de faute lourde ou d’inconduite délibérée de notre part, de blessure corporelle causée par notre négligence, ni les droits dont vous bénéficiez en vertu des lois sur la protection du consommateur. Le présent article protège également Marjorie et nos sous-traitants.',
    ],
  },
  {
    heading: '10. Photos que vous n’avez pas le droit d’utiliser',
    paragraphs: [
      'Si vous téléversez une photo que vous n’avez pas le droit d’utiliser et qu’une personne présente une réclamation contre nous pour cette raison, vous êtes responsable de cette réclamation.',
    ],
  },
  {
    heading: '11. Modifications',
    paragraphs: [
      'Nous pouvons mettre à jour les présentes conditions. La version et la date d’entrée en vigueur indiquées en haut correspondent à la plus récente. Les modifications s’appliquent à compter de leur publication et ne visent pas une Passe Pièce déjà achetée.',
    ],
  },
  {
    heading: '12. Droit applicable et différends',
    paragraphs: [
      'Les présentes conditions sont régies par les lois de l’Ontario. Vous pouvez intenter une action devant les tribunaux de l’Ontario, y compris la Cour des petites créances, ou à tout autre endroit permis par les lois sur la protection du consommateur. Si vous habitez une autre province, vous conservez la protection que vous accordent les lois sur la protection du consommateur de cette province.',
    ],
  },
  {
    heading: '13. Dispositions générales',
    paragraphs: [
      'Les présentes conditions et notre Politique de confidentialité constituent l’entente intégrale entre vous et nous au sujet du Service. Si une partie des présentes conditions est inapplicable, le reste continue de s’appliquer.',
    ],
  },
  {
    heading: '14. Nous joindre',
    paragraphs: ['Lyssasky Design Inc. · [lyssaskydesign@gmail.com](mailto:lyssaskydesign@gmail.com) · Georgetown (Ontario)'],
  },
];

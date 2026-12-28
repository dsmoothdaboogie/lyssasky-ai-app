# French copy outside the app dictionary: proofreading sheet

> Draft French by Claude, for review by a native Québécois proofreader, alongside docs/i18n/fr-review.md. Regenerate with `npm run i18n:review`.
> {a}, {b}, {c} stand for values filled in by the app. ⍽ marks a no-break space.
> Styles, paint and questionnaire French are the starting drafts; once live, Marjorie can edit them in the admin.

## Emails

> Edit functions/src/email/messages.ts. Marjorie’s booking email stays English.

| Key | English | Français |
| --- | --- | --- |
| `email.resultReadySubject` | Your room preview is ready ✨ | Votre aperçu est prêt ✨ |
| `email.passExpiringSubject` | Your Room Pass ends tomorrow | Votre Passe Pièce se termine demain |
| `email.resultReadyTitle` | Your room preview is ready! ✨ | Votre aperçu est prêt⍽! ✨ |
| `email.resultReadyIntro` | Marjorie's AI stylist has finished reimagining your space. Take a look: | La styliste IA de Marjorie a fini de réinventer votre espace. Jetez-y un coup d’œil⍽: |
| `email.restylesLeft` | {a} restyles | {a} transformations |
| `email.passLineStart` | You have  | Il vous reste  |
| `email.passLineEnd` |  left to try other styles and moods, until {a}. |  pour essayer d’autres styles et ambiances, jusqu’au {a}. |
| `email.perkTitle` | Your Room Pass perks: | Les avantages de votre Passe Pièce⍽: |
| `email.perkChat` |  a free 15-min chat with Marjorie (she'll have your looks ready),     plus  |  une conversation gratuite de 15⍽min avec Marjorie (elle aura vos styles en main),     et  |
| `email.perkOff` | {a}% off | {a}⍽% de rabais |
| `email.perkServices` |  Virtual Styling (from {a}) or Room Refresh (from {b})     with code  |  sur le stylisme virtuel (à partir de {a}) ou le rafraîchissement de pièce (à partir de {b})     avec le code  |
| `email.perkUntil` | , valid until {a}. | , valide jusqu’au {a}. |
| `email.passExpiringTitle` | Your Room Pass ends tomorrow | Votre Passe Pièce se termine demain |
| `email.passExpiringIntro` | Here are the looks you've explored: | Voici les styles que vous avez explorés⍽: |
| `email.seeLooks` | See your looks | Voir vos styles |
| `email.passExpiringCta` | Ready to make one real? Book your free 15-min chat with Marjorie — she'll walk through your looks with you. | Prêt à en concrétiser un⍽? Réservez votre conversation gratuite de 15⍽min avec Marjorie — elle passera vos styles en revue avec vous. |

## Walls line

> The first item under « Ce que nous avons changé dans ce style ». The English column is what the image model is told; customers see only the French. Edit src/domain/paint.ts.

| Key | English | Français |
| --- | --- | --- |
| `walls.custom` | Repaint the walls in the colour the homeowner named: "{a}". | Repeindre les murs dans la couleur que vous avez choisie⍽: «⍽{a}⍽». |
| `walls.scandi` | Repaint the walls in Benjamin Moore Classic Gray OC-23, an ultra-light warm grey, reads off-white. | Repeindre les murs en Benjamin Moore Classic Gray OC-23, gris chaud ultra-pâle, presque blanc cassé. |
| `walls.japandi` | Repaint the walls in Portola Paints Figueroa (Roman Clay), an ivory off-white, soft plaster texture. | Repeindre les murs en Portola Paints Figueroa (Roman Clay), blanc cassé ivoire, texture douce de plâtre. |
| `walls.mid_century` | Repaint the walls in Sherwin-Williams Alabaster SW 7008, a soft creamy white, subtle beige. | Repeindre les murs en Sherwin-Williams Alabaster SW 7008, blanc crème doux, légèrement beige. |
| `walls.modern_farmhouse` | Repaint the walls in Benjamin Moore White Dove OC-17, a clean classic warm white. | Repeindre les murs en Benjamin Moore White Dove OC-17, blanc chaud classique et net. |
| `walls.boho` | Repaint the walls in Sherwin-Williams Greek Villa SW 7551, a warm soft white, sunny undertone. | Repeindre les murs en Sherwin-Williams Greek Villa SW 7551, blanc chaud et doux, sous-ton ensoleillé. |
| `walls.coastal` | Repaint the walls in Benjamin Moore Simply White OC-117, a crisp clean white, slight warmth. | Repeindre les murs en Benjamin Moore Simply White OC-117, blanc net et frais, légèrement chaud. |
| `walls.industrial` | Repaint the walls in Benjamin Moore Revere Pewter HC-172, a warm greige, balanced warm-cool. | Repeindre les murs en Benjamin Moore Revere Pewter HC-172, grège chaud, équilibre chaud-froid. |
| `walls.traditional` | Repaint the walls in Farrow & Ball Pointing No. 2003, a warm delicate cream white. | Repeindre les murs en Farrow & Ball Pointing No. 2003, blanc crème chaud et délicat. |
| `walls.modern_traditional` | Repaint the walls in Sherwin-Williams Pure White SW 7005, a crisp versatile white, barely warm. | Repeindre les murs en Sherwin-Williams Pure White SW 7005, blanc net et polyvalent, à peine chaud. |
| `walls.transitional` | Repaint the walls in Benjamin Moore Balboa Mist OC-27, a pale warm grey-greige. | Repeindre les murs en Benjamin Moore Balboa Mist OC-27, gris-grège pâle et chaud. |

## Style names and descriptions

> Edit functions/src/seed/styles.data.ts (or the admin once live).

| Key | English | Français |
| --- | --- | --- |
| `style.scandi.name` | Scandinavian | Scandinave |
| `style.scandi.description` | Light, airy, and functional — pale woods, soft textiles, and uncluttered calm. | Clair, aéré et fonctionnel⍽: bois pâles, textiles doux et calme épuré. |
| `style.japandi.name` | Japandi | Japandi |
| `style.japandi.description` | Japanese restraint meets Scandinavian warmth — quiet, grounded, and intentional. | La retenue japonaise rencontre la chaleur scandinave⍽: calme, ancré et réfléchi. |
| `style.mid_century.name` | Mid-Century Modern | Moderne milieu de siècle |
| `style.mid_century.description` | Sculptural silhouettes, warm walnut, and confident color from the 1950s–60s revisited. | Silhouettes sculpturales, noyer chaleureux et couleurs affirmées des années 1950 et 1960, revisitées. |
| `style.modern_farmhouse.name` | Modern Farmhouse | Ferme moderne |
| `style.modern_farmhouse.description` | Crisp whites, reclaimed wood, and black metal accents — cozy and welcoming. | Blancs nets, bois récupéré et touches de métal noir⍽: chaleureux et accueillant. |
| `style.boho.name` | Warm Boho | Bohème chaleureux |
| `style.boho.description` | Layered textiles, sun-warmed color, and natural texture for a relaxed, collected look. | Textiles superposés, couleurs ensoleillées et textures naturelles pour un look détendu et collectionné. |
| `style.coastal.name` | Coastal Calm | Bord de mer apaisant |
| `style.coastal.description` | Breezy blues, driftwood textures, and natural light for an easy seaside feel. | Bleus légers, textures de bois flotté et lumière naturelle pour une douce ambiance de bord de mer. |
| `style.industrial.name` | Soft Industrial | Industriel adouci |
| `style.industrial.description` | Raw materials softened with warmth — exposed textures balanced by comfort. | Matières brutes adoucies de chaleur⍽: textures apparentes équilibrées par le confort. |
| `style.traditional.name` | Updated Traditional | Traditionnel revisité |
| `style.traditional.description` | Classic proportions and comfort refreshed with a lighter, more current touch. | Proportions classiques et confort, rafraîchis d’une touche plus légère et actuelle. |
| `style.modern_traditional.name` | Modern Traditional | Traditionnel moderne |
| `style.modern_traditional.description` | Classic architecture and silhouettes made crisp and current with confident contrast and modern art. | Architecture et silhouettes classiques rendues nettes et actuelles, avec des contrastes affirmés et de l’art moderne. |
| `style.transitional.name` | Transitional | Transitionnel |
| `style.transitional.description` | The calm middle ground between classic and contemporary: tonal neutrals, soft curves and rich texture. | Le juste milieu apaisant entre classique et contemporain⍽: neutres ton sur ton, courbes douces et textures riches. |

## Paint descriptions

> Edit functions/src/seed/paintColours.json (or the admin once live). Paint names stay as the brand writes them.

| Key | English | Français |
| --- | --- | --- |
| `paint.scandi.1` | Classic Gray: ultra-light warm grey, reads off-white | gris chaud ultra-pâle, presque blanc cassé |
| `paint.scandi.2` | Wimborne White: soft just-off white, hint of warmth | blanc doux à peine cassé, une pointe de chaleur |
| `paint.scandi.3` | Pigeon: muted blue-grey with sage softness | bleu-gris feutré aux reflets de sauge |
| `paint.japandi.1` | Figueroa (Roman Clay): ivory off-white, soft plaster texture | blanc cassé ivoire, texture douce de plâtre |
| `paint.japandi.2` | Shoji White: warm papery off-white, flat paint option | blanc cassé chaud, papier de riz, fini mat possible |
| `paint.japandi.3` | Urbane Bronze: warm charcoal with bronze-brown undertone | charbon chaud aux nuances bronze-brun |
| `paint.mid_century.1` | Alabaster: soft creamy white, subtle beige | blanc crème doux, légèrement beige |
| `paint.mid_century.2` | Navajo White: warmer cream off-white, gently shaded | blanc cassé crème plus chaud, tout en nuances |
| `paint.mid_century.3` | India Yellow: deep, dark mustard yellow | jaune moutarde profond et foncé |
| `paint.modern_farmhouse.1` | White Dove: clean classic warm white | blanc chaud classique et net |
| `paint.modern_farmhouse.2` | Kashmir (Lime Wash): pale warm cream, soft limewash movement | crème chaud pâle, effet de chaux tout en douceur |
| `paint.modern_farmhouse.3` | Tricorn Black: true neutral black | noir neutre véritable |
| `paint.boho.1` | Greek Villa: warm soft white, sunny undertone | blanc chaud et doux, sous-ton ensoleillé |
| `paint.boho.2` | Angel's Landing (Roman Clay): soft washed terracotta, hint of blush | terracotta délavée, pointe de rose |
| `paint.boho.3` | Cavern Clay: earthy baked terracotta | terracotta cuite aux tons de terre |
| `paint.coastal.1` | Simply White: crisp clean white, slight warmth | blanc net et frais, légèrement chaud |
| `paint.coastal.2` | Sea Salt: airy sea-glass green-grey | vert-gris aérien, verre de mer |
| `paint.coastal.3` | Oval Room Blue: muted aged blue, grey-green cast | bleu vieilli feutré, reflets gris-vert |
| `paint.industrial.1` | Revere Pewter: warm greige, balanced warm-cool | grège chaud, équilibre chaud-froid |
| `paint.industrial.2` | Worsted: rich mid grey, no cold undertone | gris moyen riche, sans sous-ton froid |
| `paint.industrial.3` | Iron Ore: soft near-black charcoal | charbon doux presque noir |
| `paint.traditional.1` | Pointing: warm delicate cream white | blanc crème chaud et délicat |
| `paint.traditional.2` | Edgecomb Gray: light warm taupe-greige | grège taupe clair et chaud |
| `paint.traditional.3` | Naval: deep muted navy | marine profond et feutré |
| `paint.modern_traditional.1` | Pure White: crisp versatile white, barely warm | blanc net et polyvalent, à peine chaud |
| `paint.modern_traditional.2` | Cornforth White: soft pale grey, understated | gris pâle doux et discret |
| `paint.modern_traditional.3` | Hale Navy: classic deep navy | marine profond classique |
| `paint.transitional.1` | Balboa Mist: pale warm grey-greige | gris-grège pâle et chaud |
| `paint.transitional.2` | Elephant's Breath: warm mushroom grey, faint mauve | gris champignon chaud, pointe de mauve |
| `paint.transitional.3` | Piano Room (Roman Clay): earthy mid greige, plaster texture | grège moyen terreux, texture de plâtre |

## Questionnaire

> Edit src/config/defaultConfig.ts (or the admin once live).

| Key | English | Français |
| --- | --- | --- |
| `questionnaire.roomType.prompt` | Which room are we restyling? | Quelle pièce allons-nous transformer⍽? |
| `questionnaire.roomType.living_room.label` | Living room | Salon |
| `questionnaire.roomType.bedroom.label` | Bedroom | Chambre |
| `questionnaire.roomType.kitchen.label` | Kitchen | Cuisine |
| `questionnaire.roomType.dining.label` | Dining room | Salle à manger |
| `questionnaire.roomType.office.label` | Office | Bureau |
| `questionnaire.roomType.other.label` | Something else | Autre pièce |
| `questionnaire.styleSlug.prompt` | Pick a style that speaks to you | Choisissez le style qui vous ressemble |
| `questionnaire.colorMood.prompt` | What's the mood? | Quelle ambiance recherchez-vous⍽? |
| `questionnaire.colorMood.warm_cozy.label` | Warm & cozy | Chaleureuse et douillette |
| `questionnaire.colorMood.light_airy.label` | Light & airy | Lumineuse et aérée |
| `questionnaire.colorMood.bold_dramatic.label` | Bold & dramatic | Audacieuse et spectaculaire |
| `questionnaire.colorMood.neutral_calm.label` | Neutral & calm | Neutre et apaisante |
| `questionnaire.keep.prompt` | Anything you want to keep? (optional) | Quelque chose que vous souhaitez garder⍽? (facultatif) |
| `questionnaire.budget.prompt` | What's your rough budget for this room? | Quel est votre budget approximatif pour cette pièce⍽? |
| `questionnaire.budget.under_1k.label` | Under $1,000 | Moins de 1⍽000⍽$ |
| `questionnaire.budget.1k_5k.label` | $1,000 – $5,000 | 1⍽000⍽$ – 5⍽000⍽$ |
| `questionnaire.budget.5k_15k.label` | $5,000 – $15,000 | 5⍽000⍽$ – 15⍽000⍽$ |
| `questionnaire.budget.over_15k.label` | $15,000+ | 15⍽000⍽$ et plus |
| `questionnaire.timeline.prompt` | When are you hoping to start? | Quand aimeriez-vous commencer⍽? |
| `questionnaire.timeline.just_dreaming.label` | Just dreaming | Je rêve pour l’instant |
| `questionnaire.timeline.within_3_months.label` | Within 3 months | D’ici 3 mois |
| `questionnaire.timeline.asap.label` | As soon as possible | Le plus tôt possible |

## Demo room notes

> Shown in demo mode only; real notes are written by the AI. Edit src/domain/roomRead.ts.

| Key | English | Français |
| --- | --- | --- |
| `notes.1.title` | Give the rug more room | Donnez plus d’espace au tapis |
| `notes.1.detail` | A larger rug, around 8×10, would let the front legs of your seating sit on it and pull the room together. | Un tapis plus grand, d’environ 8×10, permettrait aux pattes avant de vos sièges de reposer dessus et unifierait la pièce. |
| `notes.2.title` | Raise the light | Multipliez les sources de lumière |
| `notes.2.detail` | Add a floor or table lamp near your seating so the evening light comes from more than one place. | Ajoutez une lampe sur pied ou une lampe de table près de vos sièges pour que la lumière du soir vienne de plus d’un endroit. |
| `notes.3.title` | Edit the surfaces | Allégez les surfaces |
| `notes.3.detail` | Clear a few small items from the main surfaces and group the rest in threes; the room will feel calmer straight away. | Retirez quelques petits objets des surfaces principales et regroupez le reste par trois⍽; la pièce paraîtra plus calme aussitôt. |

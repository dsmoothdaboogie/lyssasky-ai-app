import type { PaintColour, Style } from '../../../src/domain/types';
import paintData from './paintColours.json';

/**
 * Builds a tiny, deterministic, offline-safe placeholder image for a style's
 * gallery: an inline SVG rendered as a data URI. No network access, no
 * external image host — safe to seed in tests, CI, and emulators without
 * ever making an outbound request.
 *
 * Real portfolio photos replace these via the admin UI in Phase 2.
 */
function placeholderImage(bg: string, accent: string, label: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='360'>` +
    `<rect width='480' height='360' fill='${bg}'/>` +
    `<rect x='24' y='24' width='432' height='312' fill='none' stroke='${accent}' stroke-width='4'/>` +
    `<text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' ` +
    `font-family='Helvetica, Arial, sans-serif' font-size='28' fill='${accent}'>${label}</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const BASE_STYLES: Style[] = [
  {
    slug: 'scandi',
    name: 'Scandinavian',
    description: 'Light, airy, and functional — pale woods, soft textiles, and uncluttered calm.',
    nameFr: 'Scandinave',
    descriptionFr: 'Clair, aéré et fonctionnel : bois pâles, textiles doux et calme épuré.',
    galleryImages: [
      placeholderImage('#f5f1ea', '#8c7a63', 'Scandinavian 1'),
      placeholderImage('#eef0ee', '#5c6b5a', 'Scandinavian 2'),
      placeholderImage('#f7f4ee', '#a3a3a3', 'Scandinavian 3'),
    ],
    recipe: {
      description: 'Bright, minimal, and cozy: pale wood tones, layered natural textiles, and a restful, uncluttered feel.',
      materials: 'whitewashed and pale oak, boucle and wool textiles, matte white ceramics, light rattan accents',
      palette: 'soft whites and warm greys with pale wood tones and gentle sage or dusty blue accents',
      furniture: 'low-profile sofas with tapered wooden legs, simple slatted chairs, functional storage with clean lines',
      avoid: 'no ornate carving, no heavy dark woods, no dense clutter, no bold saturated colors',
    },
    sortOrder: 0,
    active: true,
  },
  {
    slug: 'japandi',
    name: 'Japandi',
    description: 'Japanese restraint meets Scandinavian warmth — quiet, grounded, and intentional.',
    nameFr: 'Japandi',
    descriptionFr: 'La retenue japonaise rencontre la chaleur scandinave : calme, ancré et réfléchi.',
    galleryImages: [
      placeholderImage('#eae4d8', '#3f3a34', 'Japandi 1'),
      placeholderImage('#e5ded0', '#6b5b46', 'Japandi 2'),
      placeholderImage('#efe9dd', '#2f2f2f', 'Japandi 3'),
    ],
    recipe: {
      description: 'A calm fusion of Japanese minimalism and Scandinavian warmth: natural materials, low furniture, and quiet negative space.',
      materials: 'dark and light oiled woods, linen and hemp textiles, matte black metal, unglazed stoneware',
      palette: 'warm neutrals, charcoal, and clay tones grounded by soft off-whites',
      furniture: 'low-slung platform seating, tatami-inspired lines, tapered wood legs, minimal hardware',
      avoid: 'no ornamentation, no glossy finishes, no bright or neon colors, no visual clutter',
    },
    sortOrder: 1,
    active: true,
  },
  {
    slug: 'mid_century',
    name: 'Mid-Century Modern',
    description: 'Sculptural silhouettes, warm walnut, and confident color from the 1950s–60s revisited.',
    nameFr: 'Moderne milieu de siècle',
    descriptionFr: 'Silhouettes sculpturales, noyer chaleureux et couleurs affirmées des années 1950 et 1960, revisitées.',
    galleryImages: [
      placeholderImage('#e3c396', '#7a3b2e', 'Mid-Century 1'),
      placeholderImage('#d9a066', '#2e4034', 'Mid-Century 2'),
      placeholderImage('#e8b96a', '#1f1f1f', 'Mid-Century 3'),
    ],
    recipe: {
      description: 'Warm walnut tones, sculptural silhouettes, and confident retro color inspired by 1950s–60s design.',
      materials: 'warm walnut and teak wood, tan and cognac leather, brass hardware, bouclé upholstery',
      palette: 'mustard, burnt orange, and avocado green accents against warm wood and cream',
      furniture: 'tapered peg legs, low sideboards, egg-shaped or tub chairs, sculptural pendant lighting',
      avoid: 'no farmhouse or shabby-chic details, no cold industrial metal, no pastel palettes',
    },
    sortOrder: 2,
    active: true,
  },
  {
    slug: 'modern_farmhouse',
    name: 'Modern Farmhouse',
    description: 'Crisp whites, reclaimed wood, and black metal accents — cozy and welcoming.',
    nameFr: 'Ferme moderne',
    descriptionFr: 'Blancs nets, bois récupéré et touches de métal noir : chaleureux et accueillant.',
    galleryImages: [
      placeholderImage('#f5f2ec', '#2b2b2b', 'Modern Farmhouse 1'),
      placeholderImage('#efe9df', '#4a4038', 'Modern Farmhouse 2'),
      placeholderImage('#faf7f1', '#5c4a3a', 'Modern Farmhouse 3'),
    ],
    recipe: {
      description: 'A cozy, welcoming blend of crisp whites, reclaimed wood, and black metal accents with rustic-but-clean lines.',
      materials: 'reclaimed and shiplap wood, matte black iron, woven cotton and jute, white-painted millwork',
      palette: 'crisp white and warm cream with charcoal-black accents and natural wood tones',
      furniture: 'slipcovered sofas, turned wood legs, farmhouse tables, black metal light fixtures',
      avoid: 'no glossy modern finishes, no chrome, no bright saturated colors, no overly ornate trim',
    },
    sortOrder: 3,
    active: true,
  },
  {
    slug: 'boho',
    name: 'Warm Boho',
    description: 'Layered textiles, sun-warmed color, and natural texture for a relaxed, collected look.',
    nameFr: 'Bohème chaleureux',
    descriptionFr: 'Textiles superposés, couleurs ensoleillées et textures naturelles pour un look détendu et collectionné.',
    galleryImages: [
      placeholderImage('#e3b98a', '#8a3324', 'Warm Boho 1'),
      placeholderImage('#dba05f', '#5a3e2b', 'Warm Boho 2'),
      placeholderImage('#e8c9a0', '#6b4226', 'Warm Boho 3'),
    ],
    recipe: {
      description: 'A relaxed, collected layering of natural texture, sun-warmed color, and global-inspired pattern.',
      materials: 'rattan and woven cane, jute and macrame, warm terracotta ceramics, natural linen',
      palette: 'terracotta, rust, and mustard warmed by sandy neutrals and deep plum accents',
      furniture: 'low rattan chairs, floor cushions, rounded wood coffee tables, layered textured rugs',
      avoid: 'no cold minimalism, no glossy chrome or glass, no stark monochrome palettes',
    },
    sortOrder: 4,
    active: true,
  },
  {
    slug: 'coastal',
    name: 'Coastal Calm',
    description: 'Breezy blues, driftwood textures, and natural light for an easy seaside feel.',
    nameFr: 'Bord de mer apaisant',
    descriptionFr: 'Bleus légers, textures de bois flotté et lumière naturelle pour une douce ambiance de bord de mer.',
    galleryImages: [
      placeholderImage('#eef4f5', '#3a6b78', 'Coastal Calm 1'),
      placeholderImage('#e6f0ef', '#2e4a52', 'Coastal Calm 2'),
      placeholderImage('#f2f7f6', '#5c8a91', 'Coastal Calm 3'),
    ],
    recipe: {
      description: 'A breezy, sunlit seaside feel built from driftwood textures, soft blues, and natural fibers.',
      materials: 'whitewashed and driftwood-toned wood, woven seagrass, linen slipcovers, light rope accents',
      palette: 'soft white and sandy neutrals with breezy blue-green accents',
      furniture: 'slipcovered relaxed-fit sofas, woven seagrass chairs, weathered wood tables',
      avoid: 'no dark heavy woods, no formal or ornate details, no saturated jewel tones',
    },
    sortOrder: 5,
    active: true,
  },
  {
    slug: 'industrial',
    name: 'Soft Industrial',
    description: 'Raw materials softened with warmth — exposed textures balanced by comfort.',
    nameFr: 'Industriel adouci',
    descriptionFr: 'Matières brutes adoucies de chaleur : textures apparentes équilibrées par le confort.',
    galleryImages: [
      placeholderImage('#d9d4cb', '#2a2a2a', 'Soft Industrial 1'),
      placeholderImage('#c9c2b6', '#403a34', 'Soft Industrial 2'),
      placeholderImage('#e0dbd0', '#1f1f1f', 'Soft Industrial 3'),
    ],
    recipe: {
      description: 'Raw, exposed materials balanced with warm textiles and soft lighting so the look feels lived-in, not cold.',
      materials: 'blackened steel, reclaimed wood, exposed brick texture, aged leather, warm wool throws',
      palette: 'charcoal and warm grey with rust and camel leather accents against a soft cream base',
      furniture: 'leather sofas with metal frames, pipe-leg tables, factory-style pendant lighting softened with warm shades',
      avoid: 'no cold sterile whites, no glossy finishes, no delicate ornate furniture',
    },
    sortOrder: 6,
    active: true,
  },
  {
    slug: 'traditional',
    name: 'Updated Traditional',
    description: 'Classic proportions and comfort refreshed with a lighter, more current touch.',
    nameFr: 'Traditionnel revisité',
    descriptionFr: 'Proportions classiques et confort, rafraîchis d’une touche plus légère et actuelle.',
    galleryImages: [
      placeholderImage('#f0ece3', '#5b4636', 'Updated Traditional 1'),
      placeholderImage('#e9e2d3', '#3f5646', 'Updated Traditional 2'),
      placeholderImage('#f4efe4', '#7a3b3b', 'Updated Traditional 3'),
    ],
    recipe: {
      description: 'Classic, comfortable proportions refreshed with a lighter palette and more current, less fussy details.',
      materials: 'warm stained wood, tailored linen and cotton upholstery, brushed brass, subtle molding',
      palette: 'soft cream and warm taupe with muted navy, sage, or brick accents',
      furniture: 'rolled-arm sofas, turned wood legs, symmetrical layouts, classic silhouettes with cleaner lines',
      avoid: 'no heavy dark florals, no ornate gilding, no overly formal or stiff arrangements',
    },
    sortOrder: 7,
    active: true,
  },
  {
    slug: 'modern_traditional',
    name: 'Modern Traditional',
    description: 'Classic architecture and silhouettes made crisp and current with confident contrast and modern art.',
    nameFr: 'Traditionnel moderne',
    descriptionFr: 'Architecture et silhouettes classiques rendues nettes et actuelles, avec des contrastes affirmés et de l’art moderne.',
    galleryImages: [
      placeholderImage('#f2efe9', '#1f2a36', 'Modern Traditional 1'),
      placeholderImage('#ece7df', '#2b2b2b', 'Modern Traditional 2'),
      placeholderImage('#f5f2ec', '#6b5a3e', 'Modern Traditional 3'),
    ],
    recipe: {
      description: 'Traditional bones with a crisp, contemporary edge: classic shapes and millwork paired with clean-lined pieces, modern art and confident black-and-white contrast; never soft and tonal like Transitional. Every room gets all three: a linear light fixture, one large thin black-framed artwork, and one jewel-tone accent. Hang the art only on a wall that is already open; if there is none, skip the art. Never remove or change cabinets, windows or built-ins to make room.',
      materials: 'painted millwork and panelling, marble, warm walnut, velvet and performance linen upholstery, polished nickel and matte black metal mixed with aged brass',
      palette: 'crisp white or pale grey walls with high-contrast black and charcoal accents (black-painted mantel, door or window trim, black frames), deep navy, and a single rich jewel tone such as emerald or oxblood',
      furniture: 'a contemporary linear or sculptural light fixture in matte black or polished nickel (a slim linear bar or tiered rectangular frame, straight lines, not globes), one large abstract or black-and-white art piece in a thin black frame, one jewel-tone accent (an emerald or oxblood velvet chair, bench or pillows), tailored track-arm sofas, a pair of classic armchairs re-covered in solid or graphic fabric, a sculptural modern coffee table in stone or lacquer, symmetrical modern lamps, a flat-weave or solid rug with a contrast border',
      avoid: 'no chandeliers with candle arms or small shades, no candle-style or exposed flame-tip bulbs, no globe or Sputnik lights, no tapered or peg-leg walnut furniture, no Persian or Oushak-style rugs, no turned-leg wood furniture, no rustic farmhouse wood, no ornate gilding or fringe, no chintz florals, no all-beige low-contrast scheme',
    },
    sortOrder: 8,
    active: true,
  },
  {
    slug: 'transitional',
    name: 'Transitional',
    description: 'The calm middle ground between classic and contemporary: tonal neutrals, soft curves and rich texture.',
    nameFr: 'Transitionnel',
    descriptionFr: 'Le juste milieu apaisant entre classique et contemporain : neutres ton sur ton, courbes douces et textures riches.',
    galleryImages: [
      placeholderImage('#efebe4', '#7d7468', 'Transitional 1'),
      placeholderImage('#e8e4dc', '#4f4a44', 'Transitional 2'),
      placeholderImage('#f3f0ea', '#9a8f80', 'Transitional 3'),
    ],
    recipe: {
      description: 'A relaxed blend of traditional comfort and contemporary simplicity: tonal neutrals, clean lines softened by gentle curves, and texture doing the work instead of ornament.',
      materials: 'boucle, linen and chenille upholstery, light-to-mid oak, natural stone, nubby wool, brushed nickel and soft bronze',
      palette: 'tonal warm greige, taupe, mushroom and soft white, layered light to dark with no bright accent colours',
      furniture: 'clean-lined sofas with slightly curved or tight-back profiles, upholstered or curved-back chairs, simple tapered or block legs, a round or oval coffee table, understated drum or linear fixtures',
      avoid: 'no ornate carving or tufted traditional pieces, no stark ultra-modern chrome or glossy lacquer, no saturated colour, no busy patterns',
    },
    sortOrder: 9,
    active: true,
  },
];

type PaintEntry = Omit<PaintColour, 'role'> & { code?: string | null };
const PAINT = paintData.styles as Record<string, Record<'main' | 'alt' | 'accent', PaintEntry>>;

/** Verified main, alt and accent paint per style (see paintColours.json for sources). */
function paintFor(slug: string): PaintColour[] {
  const p = PAINT[slug];
  if (!p) throw new Error(`No paint colours for style ${slug}`);
  return (['main', 'alt', 'accent'] as const).map((role) => {
    const { code, ...rest } = p[role];
    return { ...rest, code: code ?? '', role };
  });
}

export const STYLES: Style[] = BASE_STYLES.map((s) => ({ ...s, paint: paintFor(s.slug) }));

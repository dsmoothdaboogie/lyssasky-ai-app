/**
 * Basic interior design standards the AI should follow when it restyles a
 * room: placement, scale and flow, the things a stylist notices first.
 *
 * DRAFT for Marjorie to mark up — the plain-language version she reviews is
 * docs/design-rules-draft.md. Keep the two in step.
 */

export interface RuleGroup { area: string; rules: string[] }

export const DESIGN_RULES: RuleGroup[] = [
  {
    area: 'Layout and flow',
    rules: [
      'keep main walkways about 36 in (90 cm) clear and never block a door, window, vent or radiator',
      'group seating into one conversation area facing each other or the focal point, within about 8–10 ft; pull furniture off the walls when the room allows',
      'arrange the room around one focal point (fireplace, view, bed or a key piece of art)',
      'a side table within arm\'s reach of every seat, roughly the height of the sofa arm',
      'keep the hearth clear: chairs flank a fireplace, angled toward the sofa, never in front of it',
      'keep windows unblocked; furniture in front of a window stays below the sill',
    ],
  },
  {
    area: 'Scale and proportion',
    rules: [
      'size furniture to the room: no oversized sectional in a small room, no small loveseat floating in a big one',
      'coffee table about two-thirds the length of the sofa, 14–18 in (35–45 cm) from it, about seat height',
      'mix low, middle and tall pieces (sofa, lamps, a tall plant or floor lamp) so the eye moves around the room',
      'balance visual weight from side to side',
    ],
  },
  {
    area: 'Rugs',
    rules: [
      'living room: the front legs of every seat sit on the rug (usually 8×10 ft; 5×7 is almost always too small)',
      'bedroom: the rug runs under the lower two-thirds of the bed and shows 18–24 in on each side',
      'dining: chairs stay on the rug when pulled out (about 24 in past the table on every side)',
      'leave 12–18 in of floor showing between the rug and the walls',
    ],
  },
  {
    area: 'Art and walls',
    rules: [
      'hang art with its centre about 57–60 in (145–152 cm) from the floor',
      'art over furniture is about two-thirds the width of the piece below, 8–10 in above it',
      'group small pieces so they read as one; no single small frame on a big wall',
    ],
  },
  {
    area: 'Windows',
    rules: [
      'curtain rods high and wide: near the ceiling and 8–12 in past the frame on each side; curtains just touch the floor',
    ],
  },
  {
    area: 'Lighting',
    rules: [
      'layer at least three light sources: overhead, lamps for reading or tasks, and an accent light',
      'pendants over an island or dining table hang 30–36 in (75–90 cm) above the surface, evenly spaced, sized to it (a dining fixture about half to two-thirds the table width)',
      'warm white light (2700–3000K) in living spaces and bedrooms',
      'lamps in proportion to their table; the bottom of the shade near eye level when seated',
    ],
  },
  {
    area: 'Bedroom',
    rules: [
      'bed centred on the main wall, with a nightstand on each side about mattress height and about 24 in to walk around it',
      'art above the bed about two-thirds the width of the bed',
    ],
  },
  {
    area: 'Kitchen and dining',
    rules: [
      'counter stools leave 10–12 in between seat and counter, about 24 in per stool',
      'a kitchen runner goes in the work aisle between the island and the sink or range, never under the stools',
      'counters mostly clear: no more than three styled moments (a bowl of fruit, a board, a plant)',
    ],
  },
  {
    area: 'Styling',
    rules: [
      'one focal piece per room; everything else supports it',
      'repeat each accent colour at least three times around the room',
      'group accessories in odd numbers with varied heights',
      'clear seasonal and holiday decor so the room reads year-round',
      'roughly 60% main colour, 30% secondary, 10% accent',
      'mix textures (wood, metal, textile) and include at least one living plant',
      'edit: clear surfaces, every piece earns its place',
    ],
  },
];

/** One line per area, for planner and judge prompts. */
export const designRulesText = (): string[] =>
  DESIGN_RULES.map((g) => `- ${g.area}: ${g.rules.join('; ')}.`);

/** A one-line reminder for the image model, which follows short prompts best. */
export const PROPORTION_REMINDER =
  'Size and place every new piece the way an interior designer would: rugs large enough that the front legs of the seating sit on them, and in a bedroom under the lower two-thirds of the bed, not past its foot; nothing in front of a fireplace; chairs angled toward each other and the sofa, never in a row; pendants 30–36 in above an island or table; art hung at eye level and about two-thirds the width of the furniture below; lamps in proportion; clear walkways.';

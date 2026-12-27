import type { PaintColour, QuestionnaireAnswers } from './types';

export const MAX_WALL_COLOUR = 80;

export const mainPaint = (style: { paint?: PaintColour[] }): PaintColour | null =>
  style.paint?.find((p) => p.role === 'main') ?? style.paint?.[0] ?? null;

export const paintLabel = (p: PaintColour) => [p.brand, p.name, p.code].filter(Boolean).join(' ');

/** What the prompts should do with the walls: a repaint edit, or a fixed feature to keep. */
export interface WallsInstruction {
  edit?: string;
  fixed?: string;
  paint: PaintColour | null;
}

export function wallsInstruction(
  answers: Pick<QuestionnaireAnswers, 'walls' | 'wallColour'>,
  style: { paint?: PaintColour[] },
): WallsInstruction {
  if (answers.walls === 'keep') return { fixed: 'the existing wall colour', paint: null };
  const custom = answers.walls === 'custom' ? answers.wallColour?.trim().slice(0, MAX_WALL_COLOUR) : '';
  if (custom) return { edit: `Repaint the walls in ${custom}.`, paint: null };
  const p = mainPaint(style);
  if (!p) return { paint: null };
  const ref = [p.brand, p.code].filter(Boolean).join(' ');
  return { edit: `Repaint the walls in ${p.name} (${ref}), a ${p.description}.`, paint: p };
}

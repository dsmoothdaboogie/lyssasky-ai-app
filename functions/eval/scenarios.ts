import type { RoomIntake, QuestionnaireAnswers, Style } from '../../src/domain/types';
import type { PlanContext } from '../../src/domain/editPlan';
import { wallsInstruction } from '../../src/domain/paint';

export interface Scenario {
  intake: RoomIntake;
  walls: Pick<QuestionnaireAnswers, 'walls' | 'wallColour'>;
}

/**
 * What a customer might tell us about each eval room in the new workflow:
 * up to 2 challenges, what to change and keep, and a wall choice
 * (the style's paint, keep the walls, or their own colour).
 */
export const SCENARIOS: Record<string, Scenario> = {
  bedroom: {
    intake: {
      challenges: ['dark', 'unfinished'],
      change: 'It feels plain and a bit dark. I would love it to feel like a calm boutique hotel room.',
      keep: 'the arched window and the white dresser',
    },
    walls: { walls: 'custom', wallColour: 'soft sage green' },
  },
  kitchen: {
    intake: {
      challenges: ['colours'],
      change: 'The stools and the pendant lights feel dated and the room feels cold.',
      keep: 'the white cabinets and the dark island',
    },
    walls: { walls: 'keep' },
  },
  'living-room': {
    intake: {
      challenges: ['layout', 'cluttered'],
      change: 'Too many small pieces. I want the seating to work around the fireplace so we can actually talk.',
      keep: 'the white sofa',
    },
    walls: { walls: 'custom', wallColour: 'pale blue-grey' },
  },
};

/** The plan context the live app would build from this scenario (room notes are added by the caller). */
export function scenarioContext(room: string, style: Style): PlanContext {
  const s = SCENARIOS[room];
  if (!s) throw new Error(`No scenario for room "${room}"`);
  return { intake: s.intake, walls: wallsInstruction(s.walls, style) };
}

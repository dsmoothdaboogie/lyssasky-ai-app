import { describe, it, expect } from 'vitest';
import { mergeQuestionnaireFr } from './mergeQuestionnaireFr';
import type { QuestionDef } from '../../../src/domain/types';

const drafts: QuestionDef[] = [
  { id: 'roomType', prompt: 'Which room?', promptFr: 'Quelle pièce?', type: 'single', required: true,
    options: [{ value: 'bedroom', label: 'Bedroom', labelFr: 'Chambre' }, { value: 'office', label: 'Office', labelFr: 'Bureau' }] },
  { id: 'budget', prompt: 'Budget?', promptFr: 'Budget?', type: 'single', required: true, options: [] },
];

describe('mergeQuestionnaireFr', () => {
  it('adds French to matching questions and options', () => {
    const stored: QuestionDef[] = [{ id: 'roomType', prompt: 'Which room?', type: 'single', required: true, options: [{ value: 'bedroom', label: 'Bedroom' }] }];
    const out = mergeQuestionnaireFr(stored, drafts);
    expect(out[0].promptFr).toBe('Quelle pièce?');
    expect(out[0].options![0].labelFr).toBe('Chambre');
  });
  it("keeps Marjorie's edited English prompt and labels untouched", () => {
    const stored: QuestionDef[] = [{ id: 'roomType', prompt: 'Which space are we styling?', type: 'single', required: false, options: [{ value: 'bedroom', label: 'Main bedroom' }] }];
    const out = mergeQuestionnaireFr(stored, drafts);
    expect(out[0]).toMatchObject({ prompt: 'Which space are we styling?', required: false, options: [{ value: 'bedroom', label: 'Main bedroom' }] });
  });
  it('leaves a question or option it does not recognise without French', () => {
    const stored: QuestionDef[] = [
      { id: 'roomType', prompt: 'Which room?', type: 'single', required: true, options: [{ value: 'sunroom', label: 'Sunroom' }] },
      { id: 'timeline', prompt: 'When?', type: 'single', required: true },
    ];
    const out = mergeQuestionnaireFr(stored, drafts);
    expect(out[0].options![0].labelFr).toBeUndefined();
    expect(out[1].promptFr).toBeUndefined();
  });
  it('does not overwrite French already stored', () => {
    const stored: QuestionDef[] = [{ id: 'roomType', prompt: 'Which room?', promptFr: 'Quelle pièce de la maison?', type: 'single', required: true, options: [{ value: 'bedroom', label: 'Bedroom', labelFr: 'Chambre principale' }] }];
    const out = mergeQuestionnaireFr(stored, drafts);
    expect(out[0].promptFr).toBe('Quelle pièce de la maison?');
    expect(out[0].options![0].labelFr).toBe('Chambre principale');
  });
  it('fills French that is stored blank', () => {
    const stored: QuestionDef[] = [{ id: 'roomType', prompt: 'Which room?', promptFr: '  ', type: 'single', required: true }];
    expect(mergeQuestionnaireFr(stored, drafts)[0].promptFr).toBe('Quelle pièce?');
  });
  it('keeps order and count', () => {
    const stored: QuestionDef[] = [
      { id: 'budget', prompt: 'Budget?', type: 'single', required: true },
      { id: 'roomType', prompt: 'Which room?', type: 'single', required: true },
    ];
    expect(mergeQuestionnaireFr(stored, drafts).map((q) => q.id)).toEqual(['budget', 'roomType']);
  });
});

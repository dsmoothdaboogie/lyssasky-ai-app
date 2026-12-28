import type { QuestionDef, QuestionOption } from '../../../src/domain/types';

const blank = (v?: string) => !v?.trim();

/**
 * Adds French drafts to a stored questionnaire without touching anything
 * Marjorie may have edited: questions match by id, options by value, and
 * only missing or blank French fields are filled. Order, count and every
 * English field stay exactly as stored.
 */
export function mergeQuestionnaireFr(stored: QuestionDef[], drafts: QuestionDef[]): QuestionDef[] {
  const byId = new Map(drafts.map((d) => [d.id, d]));
  return stored.map((q) => {
    const d = byId.get(q.id);
    if (!d) return q;
    const out: QuestionDef = { ...q };
    if (blank(q.promptFr) && d.promptFr) out.promptFr = d.promptFr;
    if (q.options) {
      const opts = new Map((d.options ?? []).map((o) => [o.value, o]));
      out.options = q.options.map((o): QuestionOption => {
        const od = opts.get(o.value);
        if (!od) return o;
        const merged: QuestionOption = { ...o };
        if (blank(o.labelFr) && od.labelFr) merged.labelFr = od.labelFr;
        if (blank(o.descriptionFr) && od.descriptionFr) merged.descriptionFr = od.descriptionFr;
        return merged;
      });
    }
    return out;
  });
}

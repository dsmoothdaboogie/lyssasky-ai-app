import { paintLabel } from '../domain/paint';
import type { ChangeNote, PaintColour, RoomReadNote } from '../domain/types';
import { useLang } from '../i18n/useLang';
import { localized, type Lang } from '../i18n/lang';

interface Props {
  notes?: RoomReadNote[];
  /** The same notes in French; shown instead of `notes` on a French screen. */
  notesDisplay?: RoomReadNote[];
  edits?: string[];
  /** The look's changes in French; shown instead of `edits` on a French screen. */
  editsDisplay?: string[];
  /** "What we changed, and why", shown instead of the plain list when it is in the screen's language. */
  changes?: ChangeNote[];
  changesLang?: Lang;
  paint?: PaintColour | null;
}

/** The AI room-read notes, the current look's changes and its wall colour. */
export function ResultNotes({ notes: notesEn, notesDisplay, edits: editsEn, editsDisplay, changes: changesAny, changesLang, paint }: Props) {
  const { t, lang } = useLang();
  // French text when the screen is French and it exists; English otherwise.
  const notes = lang === 'fr' && notesDisplay?.length ? notesDisplay : notesEn;
  const edits = lang === 'fr' && editsDisplay?.length ? editsDisplay : editsEn;
  const changes = changesAny?.length && (changesLang ?? 'en') === lang ? changesAny : undefined;
  if (!notes?.length && !edits?.length && !changes && !paint) return null;
  const paintDescription = paint ? localized(paint.description, paint.descriptionFr, lang) : '';
  return (
    <div className="result-notes">
      {notes && notes.length > 0 && (
        <section className="card">
          <h2>{t.notes.noticed}</h2>
          <ol className="room-read-notes">
            {notes.map((n) => (
              <li key={n.title}>
                <strong>{n.title}</strong>
                <p>{n.detail}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {changes ? (
        <section className="card">
          <h2>{t.notes.changedWhy}</h2>
          <ul className="result-changes">
            {changes.map((c) => (
              <li key={c.text}>
                <strong>{c.text}</strong>
                <span className="text-muted result-change-why">{c.why}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : edits && edits.length > 0 && (
        <section className="card">
          <h2>{t.notes.changed}</h2>
          <ul className="result-edits">
            {edits.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </section>
      )}
      {paint && (
        <section className="card">
          <h2>{t.notes.wallColour}</h2>
          <div className="walls-swatch">
            <span className="walls-chip result-paint-chip" data-testid="paint-swatch" style={{ background: paint.hex }} aria-hidden="true" />
            <span>
              <strong>{paintLabel(paint)}</strong>
              {paintDescription && <span className="text-muted"> · {paintDescription}</span>}
            </span>
          </div>
          <p className="text-muted result-paint-caption">{t.notes.paintCaption}</p>
        </section>
      )}
    </div>
  );
}

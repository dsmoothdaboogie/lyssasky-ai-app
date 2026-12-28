import { paintLabel } from '../domain/paint';
import type { PaintColour, RoomReadNote } from '../domain/types';
import { useLang } from '../i18n/useLang';
import { localized } from '../i18n/lang';

interface Props {
  notes?: RoomReadNote[];
  /** The same notes in French; shown instead of `notes` on a French screen. */
  notesDisplay?: RoomReadNote[];
  edits?: string[];
  /** The look's changes in French; shown instead of `edits` on a French screen. */
  editsDisplay?: string[];
  paint?: PaintColour | null;
}

/** The AI room-read notes, the current look's changes and its wall colour. */
export function ResultNotes({ notes: notesEn, notesDisplay, edits: editsEn, editsDisplay, paint }: Props) {
  const { t, lang } = useLang();
  // French text when the screen is French and it exists; English otherwise.
  const notes = lang === 'fr' && notesDisplay?.length ? notesDisplay : notesEn;
  const edits = lang === 'fr' && editsDisplay?.length ? editsDisplay : editsEn;
  if (!notes?.length && !edits?.length && !paint) return null;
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
      {edits && edits.length > 0 && (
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

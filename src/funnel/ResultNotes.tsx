import { paintLabel } from '../domain/paint';
import type { PaintColour, RoomReadNote } from '../domain/types';

interface Props {
  notes?: RoomReadNote[];
  edits?: string[];
  paint?: PaintColour | null;
}

/** Marjorie's room-read notes, the current look's changes and its wall colour. */
export function ResultNotes({ notes, edits, paint }: Props) {
  if (!notes?.length && !edits?.length && !paint) return null;
  return (
    <div className="result-notes">
      {notes && notes.length > 0 && (
        <section className="card">
          <h2>What Marjorie noticed</h2>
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
          <h2>What we changed in this look</h2>
          <ul className="result-edits">
            {edits.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </section>
      )}
      {paint && (
        <section className="card">
          <h2>Your wall colour</h2>
          <div className="walls-swatch">
            <span className="walls-chip result-paint-chip" data-testid="paint-swatch" style={{ background: paint.hex }} aria-hidden="true" />
            <span>
              <strong>{paintLabel(paint)}</strong>
              {paint.description && <span className="text-muted"> · {paint.description}</span>}
            </span>
          </div>
          <p className="text-muted result-paint-caption">Close to the colour shown — screens and lighting vary.</p>
        </section>
      )}
    </div>
  );
}

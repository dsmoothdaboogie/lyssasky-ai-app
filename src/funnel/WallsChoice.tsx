import { MAX_WALL_COLOUR, paintLabel } from '../domain/paint';
import type { PaintColour, WallsChoice as Walls } from '../domain/types';

const ROLE_LABEL: Record<PaintColour['role'], string> = { main: 'Walls:', alt: 'Alternative:', accent: 'Accent:' };

interface Props {
  style: { name: string; paint?: PaintColour[] };
  walls?: Walls;
  wallColour?: string;
  onChange(walls: Walls, wallColour?: string): void;
}

/**
 * "Your walls": the style's recommended paint (Farrow & Ball, Benjamin Moore,
 * Sherwin-Williams, Portola), the customer's current colour, or a colour they
 * name. Shown under the style gallery once a style is chosen.
 */
export function WallsChoice({ style, walls, wallColour, onChange }: Props) {
  const paint = style.paint ?? [];
  return (
    <fieldset className="walls-choice">
      <legend>Your walls</legend>

      {paint.length > 0 && (
        <label className="walls-option">
          <input type="radio" name="walls" checked={walls === 'style'} onChange={() => onChange('style')} />
          <span>
            <strong>{style.name} paint</strong>
            <span className="walls-swatches">
              {paint.map((p) => (
                <span key={p.name} className="walls-swatch">
                  <span className="walls-chip" data-testid={`swatch-${p.name}`} style={{ background: p.hex }} aria-hidden="true" />
                  <span>
                    <span className="text-muted">{ROLE_LABEL[p.role]}</span> <span>{paintLabel(p)}</span>
                    {p.brand === 'Portola Paints' && <span className="text-muted"> · ships from the US</span>}
                  </span>
                </span>
              ))}
            </span>
          </span>
        </label>
      )}

      <label className="walls-option">
        <input type="radio" name="walls" checked={walls === 'keep'} onChange={() => onChange('keep')} />
        <span>Keep my wall colour</span>
      </label>

      <label className="walls-option">
        <input type="radio" name="walls" checked={walls === 'custom'} onChange={() => onChange('custom', wallColour ?? '')} />
        <span>I have a colour in mind</span>
      </label>

      {walls === 'custom' && (
        <>
          <label htmlFor="wall-colour" style={{ display: "block", marginTop: "var(--space-2)" }}>Your wall colour</label>
          <input
            id="wall-colour" type="text" maxLength={MAX_WALL_COLOUR} value={wallColour ?? ''}
            placeholder="e.g. Benjamin Moore Pale Oak, or a soft sage green"
            onChange={(e) => onChange('custom', e.target.value)}
          />
        </>
      )}
    </fieldset>
  );
}

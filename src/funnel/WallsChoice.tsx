import { MAX_WALL_COLOUR, paintLabel } from '../domain/paint';
import type { PaintColour, WallsChoice as Walls } from '../domain/types';
import { useLang } from '../i18n/useLang';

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
  const { t } = useLang();
  const paint = style.paint ?? [];
  return (
    <fieldset className="walls-choice">
      <legend>{t.walls.legend}</legend>

      {paint.length > 0 && (
        <label className="walls-option">
          <input type="radio" name="walls" checked={walls === 'style'} onChange={() => onChange('style')} />
          <span>
            <strong>{t.walls.stylePaint(style.name)}</strong>
            <span className="walls-swatches">
              {paint.map((p) => (
                <span key={p.name} className="walls-swatch">
                  <span className="walls-chip" data-testid={`swatch-${p.name}`} style={{ background: p.hex }} aria-hidden="true" />
                  <span>
                    <span className="text-muted">{t.walls.roles[p.role]}</span> <span>{paintLabel(p)}</span>
                    {p.brand === 'Portola Paints' && <span className="text-muted">{t.walls.shipsFromUs}</span>}
                  </span>
                </span>
              ))}
            </span>
          </span>
        </label>
      )}

      <label className="walls-option">
        <input type="radio" name="walls" checked={walls === 'keep'} onChange={() => onChange('keep')} />
        <span>{t.walls.keep}</span>
      </label>

      <label className="walls-option">
        <input type="radio" name="walls" checked={walls === 'custom'} onChange={() => onChange('custom', wallColour ?? '')} />
        <span>{t.walls.custom}</span>
      </label>

      {walls === 'custom' && (
        <>
          <label htmlFor="wall-colour" style={{ display: "block", marginTop: "var(--space-2)" }}>{t.walls.customLabel}</label>
          <input
            id="wall-colour" type="text" maxLength={MAX_WALL_COLOUR} value={wallColour ?? ''}
            placeholder={t.walls.customPlaceholder}
            onChange={(e) => onChange('custom', e.target.value)}
          />
        </>
      )}
    </fieldset>
  );
}

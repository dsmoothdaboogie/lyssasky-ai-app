import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';

export interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  /** Start position, 0–100 (percent of width showing "before"). Default 50. */
  initial?: number;
  /** Play a one-time sweep from 100 → initial on mount (CSS; skipped under reduced motion). */
  intro?: boolean;
}

const STEP = 5;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/**
 * Drag-to-compare before/after view. The "after" image sits on top, clipped
 * from the left at `--pos`, so dragging right reveals more "before".
 * Keyboard: arrows move by 5, Home/End jump to the ends.
 */
export function BeforeAfterSlider({
  beforeSrc, afterSrc, beforeAlt, afterAlt, initial = 50, intro = false,
}: BeforeAfterSliderProps) {
  const [pos, setPos] = useState(clamp(initial));
  // The intro is a CSS animation, which would override the inline --pos, so it
  // must come off the moment the visitor takes control.
  const [interacted, setInteracted] = useState(false);
  const dragging = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const moveTo = (clientX: number) => {
    const rect = rootRef.current!.getBoundingClientRect();
    if (rect.width > 0) setPos(clamp(((clientX - rect.left) / rect.width) * 100));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setInteracted(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) moveTo(e.clientX);
  };
  const endDrag = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next: Record<string, (p: number) => number> = {
      ArrowRight: (p) => p + STEP,
      ArrowUp: (p) => p + STEP,
      ArrowLeft: (p) => p - STEP,
      ArrowDown: (p) => p - STEP,
      Home: () => 0,
      End: () => 100,
    };
    const fn = next[e.key];
    if (!fn) return;
    e.preventDefault();
    setInteracted(true);
    setPos((p) => clamp(fn(p)));
  };

  const style = { '--pos': `${pos}%`, '--pos-to': `${clamp(initial)}%` } as CSSProperties;
  const className = `ba${intro && !interacted ? ' ba-intro' : ''}`;

  return (
    <div
      ref={rootRef}
      className={className}
      style={style}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <img className="ba-img" src={beforeSrc} alt={beforeAlt} draggable={false} />
      <img className="ba-img ba-after" src={afterSrc} alt={afterAlt} draggable={false} />
      <span className="ba-tag ba-tag-before" aria-hidden="true">Before</span>
      <span className="ba-tag ba-tag-after" aria-hidden="true">After</span>
      <div
        className="ba-handle"
        role="slider"
        tabIndex={0}
        aria-label="Compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        onKeyDown={onKeyDown}
      >
        <span className="ba-knob" aria-hidden="true">‹ ›</span>
      </div>
    </div>
  );
}

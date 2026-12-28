import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { useLang } from '../i18n/useLang';

export interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  /** Start position, 0–100 (percent of width showing "before"). Default 50. */
  initial?: number;
  /** Play a one-time sweep from 100 → initial on mount (CSS; skipped under reduced motion). */
  intro?: boolean;
  /**
   * Fixed CSS aspect ratio (e.g. "4 / 5") for a deliberate editorial crop.
   * Omit it to size the frame to the after photo, so nothing is cropped.
   */
  aspectRatio?: string;
}

const STEP = 5;
/** Sideways travel (px) before a touch counts as a drag rather than a scroll. */
const TOUCH_SLOP = 6;
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/**
 * Drag-to-compare before/after view. The "after" image sits on top, clipped
 * from the left at `--pos`, so dragging right reveals more "before".
 * Keyboard: arrows move by 5, Home/End jump to the ends.
 */
export function BeforeAfterSlider({
  beforeSrc, afterSrc, beforeAlt, afterAlt, initial = 50, intro = false, aspectRatio,
}: BeforeAfterSliderProps) {
  const { t } = useLang();
  const [pos, setPos] = useState(clamp(initial));
  // The intro is a CSS animation, which would override the inline --pos, so it
  // must come off the moment the visitor takes control.
  const [interacted, setInteracted] = useState(false);
  const [naturalRatio, setNaturalRatio] = useState<string | null>(null);
  const dragging = useRef(false);
  // A touch only becomes a drag once it moves sideways; until then it may be
  // the start of a page scroll, which must not move the divider.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const moveTo = (clientX: number) => {
    const rect = rootRef.current!.getBoundingClientRect();
    if (rect.width > 0) setPos(clamp(((clientX - rect.left) / rect.width) * 100));
  };

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setInteracted(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      touchStart.current = { x: e.clientX, y: e.clientY };
      return;
    }
    startDrag(e);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    if (start) {
      const dx = Math.abs(e.clientX - start.x);
      const dy = Math.abs(e.clientY - start.y);
      if (dx > TOUCH_SLOP && dx > dy) {
        touchStart.current = null;
        startDrag(e);
      } else if (dy > TOUCH_SLOP) {
        touchStart.current = null; // it's a scroll; leave the slider alone
      }
      return;
    }
    if (dragging.current) moveTo(e.clientX);
  };
  const endDrag = () => {
    dragging.current = false;
    touchStart.current = null;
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

  const style = {
    '--pos': `${pos}%`,
    '--pos-to': `${clamp(initial)}%`,
    ...(aspectRatio ?? naturalRatio ? { aspectRatio: aspectRatio ?? naturalRatio! } : {}),
  } as CSSProperties;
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
      <img
        className="ba-img ba-after"
        src={afterSrc}
        alt={afterAlt}
        draggable={false}
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          if (w > 0 && h > 0) setNaturalRatio(`${w} / ${h}`);
        }}
      />
      <span className="ba-tag ba-tag-before" aria-hidden="true">{t.slider.before}</span>
      <span className="ba-tag ba-tag-after" aria-hidden="true">{t.slider.after}</span>
      <div
        className="ba-handle"
        role="slider"
        tabIndex={0}
        aria-label={t.slider.compare}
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

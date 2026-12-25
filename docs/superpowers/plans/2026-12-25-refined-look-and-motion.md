# Refined Look & Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin the customer funnel in the real Lyssasky brand ("warm editorial, touch of quiet gallery") and add calm, CSS-only motion, without changing copy, flow or features.

**Architecture:**
- Brand tokens and self-hosted fonts drive everything through `src/styles/tokens.css` and `global.css`.
- Motion is pure CSS, scoped to the funnel and wrapped in `prefers-reduced-motion: no-preference`.
- The only new component is an accessible `BeforeAfterSlider`, used on the landing page (with an intro sweep) and on the result page.

**Tech Stack:** React 19, Vite, TypeScript, Vitest + Testing Library, `@fontsource/cormorant-garamond` and `@fontsource/montserrat` (v6).

**Spec:** `docs/superpowers/specs/2026-12-25-refined-look-and-motion-design.md`
**Visual reference:** `.superpowers/brainstorm/43926-1798220220/content/refined-direction.html`. Open it in a browser and match its language, not its pixels.

## Global Constraints

- **Palette:** navy `#1E3A4C` (deep `#16303F`), cream `#F7F3EA`, brass `#C9A961` / `#B0842F`, terracotta `#9C5A2E`, brown `#6C4D3E`. Remove `#c67b5c` and sage `#7c8a72` from tokens.
- **Fonts:** Cormorant Garamond 400/500 plus 400/500 italic (display). Montserrat 400/500/600 (body). Latin subset only, imported in `src/main.tsx`. No CDN fonts.
- **Motion:**
  - Easing is `cubic-bezier(.2,.7,.2,1)`.
  - Interactions take 300–600 ms. Entrances take about 900–1000 ms, staggered about 80–120 ms.
  - Every animation lives inside `@media (prefers-reduced-motion: no-preference)`.
  - Base styles never hide content. Entrances use `animation-fill-mode: both`.
- **Scope:**
  - No exit animations; navigation never waits.
  - No motion in the admin dashboard. Admin only inherits tokens.
- **Copy:** no copy changes. Exceptions: the landing page's new numbered-steps list, eyebrow labels, and the italic accent markup inside existing headings. Every string asserted in existing tests stays identical.
- **Dependencies:** no new runtime dependencies beyond the two `@fontsource` packages.

## Review Focus

1. **Keyboard and screen-reader use of the slider.** Arrow keys, Home and End move it. It exposes `role="slider"` with `aria-valuenow`, and both images keep meaningful alt text. Pinned in Task 3.
2. **Dragging the slider on a phone must not scroll the page.** That needs `touch-action: pan-y` on the slider and pointer capture. A drag that starts outside must not jump. Pinned in Task 3: the pointerdown test plus a CSS check.
3. **The intro sweep must stop the moment the user interacts.** CSS animations override inline styles, so the intro class must come off on the first pointer or key input. Pinned in Task 3.
4. **Reduced motion and failed animation both leave everything visible.** No base rule sets `opacity: 0`. Pinned in Task 1 by a CSS-source test.
5. **When the original photo is gone, the result page must still show the restyled image.** This is the token link opened on another device, where there's no "before" image. It must show a plain image, not a broken slider. Pinned in Task 5.

---

### Task 1: Brand foundation (tokens, fonts, base type, buttons, surfaces)

**Files:**
- Modify: `package.json` (add `@fontsource/cormorant-garamond`, `@fontsource/montserrat`)
- Modify: `src/main.tsx` (font CSS imports, before `./styles/global.css`)
- Modify: `src/styles/tokens.css`
- Modify: `src/styles/global.css`
- Modify: `src/components/Button.tsx`
- Create: `src/components/Button.test.tsx`
- Create: `src/styles/motionSafety.test.ts`

**Interfaces:**
- Produces:
  - **CSS custom properties:**
    - colours: `--color-navy`, `--color-navy-deep`, `--color-cream`, `--color-brass`, `--color-brass-soft`, `--color-terracotta`, `--color-brown`
    - lines: `--color-line` (`rgba(108,77,62,.18)`)
    - motion: `--ease-lux`, `--dur-quick` (300ms), `--dur-slow` (600ms), `--dur-enter` (950ms)
  - **Remapped existing names:**
    - `--color-bg` becomes cream.
    - `--color-accent` becomes navy, `--color-accent-hover` becomes navy-deep.
    - `--color-secondary` becomes navy, used for ghost buttons.
  - **Utility classes:**
    - `.eyebrow`: brass, letter-spaced uppercase, with a leading 22px rule.
    - `.display`: large Cormorant heading. `h1 em` and `.display em` render as italic terracotta at weight 400.
    - `.rule`: a hairline.
    - `.btn-arrow`: the arrow span.
  - **Button component:** `Button` gains `arrow?: boolean`. When true, it renders `<span className="btn-arrow" aria-hidden="true">→</span>` after the children.

- [ ] **Step 1: Write the failing tests**

`src/components/Button.test.tsx`:
```tsx
it('renders a decorative arrow when arrow is set, without changing the accessible name', () => {
  render(<Button arrow>Get your Room Pass — $5</Button>);
  const btn = screen.getByRole('button', { name: 'Get your Room Pass — $5' });
  expect(btn.querySelector('.btn-arrow')).toHaveAttribute('aria-hidden', 'true');
});
it('renders no arrow by default', () => {
  render(<Button>Go</Button>);
  expect(screen.getByRole('button', { name: 'Go' }).querySelector('.btn-arrow')).toBeNull();
});
```

`src/styles/motionSafety.test.ts` reads the CSS source with `fs` and `?raw` and asserts:
```ts
it('never hides content in base styles', () => {
  // strip the no-preference block(s), then no opacity:0 may remain outside keyframes
  expect(baseRulesOutsideKeyframesAndMotionBlocks(globalCss)).not.toMatch(/opacity:\s*0[;\s}]/);
});
it('declares every animation inside a no-preference block', () => {
  expect(animationDeclarationsOutsideNoPreference(globalCss)).toEqual([]);
});
```
- Implement the two helpers inside the test file as small brace-matching string scans.
- `animation: none` declarations are allowed anywhere.
- The existing `.wait-pulse` animation must move inside a no-preference block, which also lets its reduced-motion override go away.

- [ ] **Step 2: Run the tests and confirm they fail.**
  - Run: `npx vitest run src/components/Button.test.tsx src/styles/motionSafety.test.ts`
  - Expected: FAIL. The arrow is missing, and `.wait-pulse` animates outside a no-preference block.

- [ ] **Step 3: Implement.**
  - `npm i @fontsource/cormorant-garamond@^6 @fontsource/montserrat@^6`.
  - Import only the latin files for the weights in Global Constraints. Check the exact filenames in `node_modules/@fontsource/*/` (e.g. `latin-500-italic.css`).
  - **tokens.css:**
    - Add the tokens above.
    - Set `--font-display: 'Cormorant Garamond', ui-serif, Georgia, serif` and `--font-body: 'Montserrat', -apple-system, …`.
    - Update the header comment: fonts are self-hosted via @fontsource, not system-only.
  - **global.css:**
    - Headings use weight 500, colour navy and `letter-spacing: -0.01em`. `h1` is about 2.5rem with line-height 1.04.
    - Body text is 15px, line-height 1.65, colour `#2C2420`.
    - `.card` becomes ivory `#FBF8F2`, with a 1px `--color-line` border, no shadow and a 2px radius.
    - **`.btn`:**
      - 2px radius, uppercase, `letter-spacing: .2em`, font-size `.74rem`, weight 600, min-height 52px.
      - `justify-content: space-between` when an arrow is present, via `.btn:has(.btn-arrow)`.
      - Hover: background transitions over `--dur-slow`, and `.btn-arrow` moves `translateX(6px)`.
      - `.btn-primary` is navy with cream text. A one-time brass sheen `::after` sweeps across, about 3s after mount, inside a no-preference block.
      - `.btn-secondary` is a transparent ghost with a navy border and navy text. On hover it fills navy with cream text.
    - **Inputs:** 2px radius, `--color-line` border, ivory background. Focus shows a 1px navy outline.
    - **Wait pulse:** colour changes to brass. The animation moves inside a no-preference block.
    - **Focus rings:** use navy everywhere `--color-accent` was used.

- [ ] **Step 4: Run all root tests.**
  - Run: `npx vitest run`
  - Expected: the new tests PASS. Everything else matches the baseline: 168 passing, plus the 3 pre-existing LeadCardPage "Give back 1 restyle" failures that also fail on `main`. No new failures.

- [ ] **Step 5: Commit.**
  - `git commit -m "feat(style): Lyssasky brand tokens, self-hosted fonts, refined buttons and surfaces"`

### Task 2: Funnel shell (wordmark, progress line, page entrance)

**Files:**
- Modify: `src/funnel/FunnelLayout.tsx`, `src/styles/global.css`
- Test: `src/funnel/FunnelLayout.test.tsx`

**Interfaces:**
- Consumes: Task 1 tokens.
- Produces: `.funnel-main > *` children rise in on mount, staggered by `nth-child` (1–8, about 90ms apart). Screens get entrances for free by keeping their top-level blocks as direct children of `<main>`.

- [ ] **Step 1: Write the failing test.** Add to `FunnelLayout.test.tsx`:
```tsx
it('renders the progress as a filling line sized to step/total', () => {
  render(<FunnelLayout step={2} totalSteps={4}><p>c</p></FunnelLayout>);
  const fill = screen.getByRole('progressbar').querySelector('.funnel-progress-fill') as HTMLElement;
  expect(fill.style.width).toBe('50%');
});
```
The existing progressbar ARIA tests and the wordmark test (`/lyssasky/i`) must still pass.

- [ ] **Step 2: Run it and confirm it fails.**
  - Run: `npx vitest run src/funnel/FunnelLayout.test.tsx`
  - Expected: FAIL, because there is no `.funnel-progress-fill`.

- [ ] **Step 3: Implement.**
  - Replace the dots with `<span className="funnel-progress-fill" style={{ width: `${(step/totalSteps)*100}%` }} />` inside a 64px × 1px `--color-line` track.
  - The fill is brass and transitions `width` over `--dur-enter`. Keep the ARIA attributes.
  - The wordmark DOM text stays "Lyssasky". It renders uppercase via CSS: Cormorant, weight 500, `letter-spacing: .34em`, navy.
  - Add the `.funnel-main > *` entrance (`lux-rise`: opacity 0 → 1, translateY 14px → 0) in a no-preference block.
  - Delete the now-unused `.funnel-progress-dot` rules.

- [ ] **Step 4: Run the tests.**
  - Run: `npx vitest run src/funnel`
  - Expected: PASS.

- [ ] **Step 5: Commit.**
  - `git commit -m "feat(funnel): brass progress line, letter-spaced wordmark, staggered page entrance"`

### Task 3: BeforeAfterSlider component

**Files:**
- Create: `src/components/BeforeAfterSlider.tsx`, `src/components/BeforeAfterSlider.test.tsx`
- Modify: `src/styles/global.css` (`.ba-*` rules)

**Interfaces:**
- Produces:
```ts
export interface BeforeAfterSliderProps {
  beforeSrc: string; afterSrc: string;
  beforeAlt: string; afterAlt: string;
  /** Start position, 0–100 (percent of width showing "before"). Default 50. */
  initial?: number;
  /** Play a one-time sweep from 100 → initial on mount (CSS; skipped under reduced motion). */
  intro?: boolean;
}
export function BeforeAfterSlider(props: BeforeAfterSliderProps): JSX.Element
```
- **Markup:**
  - The root is `div.ba`, with the position as CSS var `--pos` (e.g. `"50%"`).
  - The before image is underneath. The after image is clipped with `clip-path: inset(0 0 0 var(--pos))`.
  - "Before" and "After" corner tags are `aria-hidden`.
  - The handle has `role="slider"`, `tabIndex=0`, `aria-label="Compare before and after"`, `aria-valuemin=0`, `aria-valuemax=100`, and `aria-valuenow` set to the rounded position.
  - While `intro && !interacted`, the root also carries the class `ba-intro`.

- [ ] **Step 1: Write the failing tests.**
```tsx
it('exposes an accessible slider at the initial position', () => {
  render(<BeforeAfterSlider {...imgs} initial={50} />);
  expect(screen.getByRole('slider', { name: 'Compare before and after' })).toHaveAttribute('aria-valuenow', '50');
  expect(screen.getByAltText('Your room before')).toBeInTheDocument();
  expect(screen.getByAltText('Your new room, after')).toBeInTheDocument();
});
it('moves 5 per arrow key and jumps with Home/End, clamped to 0–100', async () => {
  // ArrowRight → 55, ArrowLeft x2 → 45, End → 100, ArrowRight → 100, Home → 0
});
it('follows the pointer from pointerdown', () => {
  // mock getBoundingClientRect {left:0,width:200}; fireEvent.pointerDown(root,{clientX:150}) → aria-valuenow 75
  // fireEvent.pointerMove(root,{clientX:20}) → 10; after pointerUp, pointerMove does not change it
});
it('drops the intro class on first interaction', () => {
  // intro → root has 'ba-intro'; keyDown ArrowLeft → class removed
});
```
`imgs` = `{ beforeSrc: 'b.jpg', afterSrc: 'a.jpg', beforeAlt: 'Your room before', afterAlt: 'Your new room, after' }`. jsdom has no `setPointerCapture`, so guard the call with `?.`.

- [ ] **Step 2: Run them and confirm they fail.**
  - Run: `npx vitest run src/components/BeforeAfterSlider.test.tsx`
  - Expected: FAIL, because the module isn't found.

- [ ] **Step 3: Implement.**
  - Keep the position in state. Pointer handlers go on the root and call `setPointerCapture`.
  - Root CSS: `touch-action: pan-y`, `cursor: ew-resize`, `user-select: none`, `aspect-ratio: 4/5`, `overflow: hidden`.
  - Images: `object-fit: cover`, `pointer-events: none`.
  - Handle: a 1px cream line, plus a 42px cream knob showing `‹ ›`. The knob gets a navy focus ring when `:focus-visible`.
  - Intro sweep: register `@property --pos { syntax: '<percentage>'; inherits: true; initial-value: 50%; }`. Then `.ba-intro { animation: ba-sweep 2.2s 1.2s var(--ease-lux) both; }` with keyframes running `--pos` from 100% to the initial value, passed as `--pos-to`. Put both inside a no-preference block.
  - Images also get a settle animation (scale 1.06 → 1 over 3s) inside a no-preference block.

- [ ] **Step 4: Run the tests.**
  - Run: `npx vitest run src/components`
  - Expected: PASS.

- [ ] **Step 5: Commit.**
  - `git commit -m "feat(components): accessible before/after slider with intro sweep"`

### Task 4: Landing page

**Files:**
- Create: `public/examples/room-before.jpg`, `public/examples/room-after.jpg`
- Modify: `src/funnel/LandingPage.tsx`, `src/styles/global.css`
- Test: `src/funnel/LandingPage.test.tsx`

**Interfaces:**
- Consumes: `BeforeAfterSlider` (Task 3) and `Button` with `arrow` (Task 1).

- [ ] **Step 1: Create the images.**
  - Use the Gemini smoke-test pair: `before.png` and `after.png` in the session scratchpad (JPEG data despite the extension), or `.superpowers/brainstorm/43926-1798220220/content/{before,after}.jpg`.
  - Run: `sips -s format jpeg -s formatOptions 72 -Z 1000 <src> --out public/examples/room-before.jpg`, and the same for `room-after.jpg`.
  - Expected: each file is ≤ 180 KB.

- [ ] **Step 2: Write the failing tests.** Add to `LandingPage.test.tsx`:
```tsx
it('shows the example restyle as a before/after slider', () => {
  renderLanding();
  expect(screen.getByRole('slider', { name: 'Compare before and after' })).toBeInTheDocument();
  expect(screen.getByAltText('Example room before')).toHaveAttribute('src', '/examples/room-before.jpg');
});
it('lists the three steps', () => {
  renderLanding();
  const steps = within(screen.getByRole('list', { name: 'How it works' })).getAllByRole('listitem');
  expect(steps.map((s) => s.textContent)).toEqual([
    'Share a photo of your room', 'Tell us how you want it to feel', 'See it restyled',
  ]);
});
```
- All existing landing tests stay unchanged, including the exact-copy test and the CTA name `Get your Room Pass — $5`.
- The roman numerals (`i.`, `ii.`, `iii.`) render through CSS counters, so `textContent` stays the bare copy.

- [ ] **Step 3: Run them and confirm they fail.**
  - Run: `npx vitest run src/funnel/LandingPage.test.tsx`
  - Expected: the 2 new tests FAIL.

- [ ] **Step 4: Implement.**
  - Remove `RoomTile` and `EXAMPLE_TILES`.
  - Structure, top-level children of `FunnelLayout`, in this order:
    1. An intro section: `.eyebrow` "Room Preview · with Marjorie", then the `h1` "See your room, <em>restyled</em>", then the existing intro paragraph unchanged.
    2. The slider, with `intro`, `initial={50}` and alts "Example room before" / "Example room after". It's full-bleed: use negative inline margins equal to the shell padding.
    3. `<ol aria-label="How it works" className="steps">`, with hairline-separated rows and italic brass numerals.
    4. The CTA section: `Button arrow` with the unchanged label, then the reassurance line, unchanged and restyled as italic Cormorant centred in brown.
  - Move the inline styles into classes in `global.css`.

- [ ] **Step 5: Run the tests.**
  - Run: `npx vitest run src/funnel/LandingPage.test.tsx`
  - Expected: all PASS.

- [ ] **Step 6: Commit.**
  - `git commit -m "feat(landing): editorial hero with real example restyle, steps, refined CTA"`

### Task 5: Result page

**Files:**
- Modify: `src/funnel/ResultStep.tsx`, `src/styles/global.css`
- Test: `src/funnel/ResultStep.test.tsx`

**Interfaces:**
- Consumes: `BeforeAfterSlider` (Task 3).

- [ ] **Step 1: Write the failing tests.** Add to `ResultStep.test.tsx`, reusing the file's existing render helpers and fixtures for the owned and token flows:
```tsx
it('compares before and after with the slider when the original photo is available', async () => {
  // owned flow with originalPhotoPreviewUrl / originalPath set
  expect(await screen.findByRole('slider', { name: 'Compare before and after' })).toBeInTheDocument();
  expect(screen.getByAltText('Your room before')).toBeInTheDocument();
  expect(screen.getByAltText('Your new room, after')).toBeInTheDocument();
});
it('shows the plain restyled image without a slider when there is no before photo', async () => {
  // token flow (no before)
  expect(await screen.findByAltText('Your new room')).toBeInTheDocument();
  expect(screen.queryByRole('slider')).toBeNull();
});
```

- [ ] **Step 2: Run them and confirm the first fails.**
  - Run: `npx vitest run src/funnel/ResultStep.test.tsx`
  - Expected: the slider test FAILS. The second may already pass, and it stays as a guard.

- [ ] **Step 3: Implement.**
  - Replace the two-figure grid with `<BeforeAfterSlider beforeSrc={beforeUrl} afterSrc={afterUrl} beforeAlt="Your room before" afterAlt="Your new room, after" />`. Under it, add a small "Drag to compare" hint in muted uppercase, `aria-hidden`.
  - Heading: "Your new room, <em>reimagined</em>". The `currentLabel` moves above the heading as an `.eyebrow`. It keeps its text, with `<p>` swapped for `<p className="eyebrow">`.
  - Look thumbnails: remove the inline borders. Use a class with opacity .55, and 1 with a 1px brass outline (offset 3px) when `aria-pressed="true"`. Fade over `--dur-slow`.
  - Pass status becomes `.meta`: small uppercase letter-spaced muted text. The text is unchanged.
  - The "Make it real with Marjorie" card becomes `.card.card-gift`: navy background, cream text, and an inset 1px brass frame via `::before` at `inset: 7px`.
    - Its `h2` is cream Cormorant. The booking link inside uses a cream-on-navy inverted button style (`.btn-on-dark`). The perk code is in brass.
    - All strings stay unchanged.
  - Rating and feedback buttons keep their classes and inherit the new button styles.

- [ ] **Step 4: Run the tests.**
  - Run: `npx vitest run src/funnel`
  - Expected: PASS.

- [ ] **Step 5: Commit.**
  - `git commit -m "feat(result): before/after slider, brass look thumbnails, navy gift card"`

### Task 6: Remaining screens, admin check, full verification

**Files:**
- Modify: `src/funnel/UploadStep.tsx`, `QuestionnaireStep.tsx`, `StylePicker.tsx`, `EmailStep.tsx`, `MockCheckoutPage.tsx`, `WaitScreen.tsx`, `BookingStep.tsx` (only markup needed for styling, e.g. `<em>` in headings, class names in place of inline colour/border styles); `src/styles/global.css`

- [ ] **Step 1: Implement the per-screen polish.**
  - **Headings:** put one italic `<em>` word in each main `h1`. Only add tags; the accessible names stay identical.
    - Upload: "Upload a photo of your <em>room</em>"
    - Questionnaire: "Tell us about your <em>space</em>"
    - Email: "Where should we send your <em>design</em>?"
    - Wait: "…styling your <em>room</em>…"
    - Booking: "…to real <em>life</em>"
  - **Choice chips** (`btn-primary` / `btn-secondary` in the questionnaire and StylePicker): they inherit the Task 1 buttons. Selected is navy, unselected is ghost. Check that long labels wrap.
  - **Style gallery and upload dropzone cards:** inherit the hairline `.card`. The selected gallery card gets a brass outline in place of the inline accent border.
  - **Wait screen:** brass breathing rings, with no other change.
- [ ] **Step 2: Full checks.**
  - `npx vitest run` gives the baseline (only the 3 known LeadCardPage failures).
  - `npm run lint` is clean.
  - `npm run build` succeeds.
  - The CSS bundle grows by no more than about 15 KB. Fonts are emitted as separate woff2 assets.
- [ ] **Step 3: Visual check.**
  - Start the emulators and dev server per the README.
  - With Playwright at 390×844, walk through landing → upload (`e2e/fixtures/room.jpg`) → questionnaire → email → mock checkout → wait → result.
  - Screenshot each step and compare against the mockup's language.
  - Repeat the landing page with `emulateMedia({ reducedMotion: 'reduce' })` and confirm all content is visible with no animation.
  - Open `/admin` login and confirm it's readable with the new tokens and has no motion.
- [ ] **Step 4: Commit.**
  - `git commit -m "feat(funnel): apply refined look to remaining steps"`
  - Deploying to hosting is **not** part of this plan. Ask Derrick after he has reviewed the screenshots.

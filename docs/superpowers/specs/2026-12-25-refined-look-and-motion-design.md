# Refined Look & Motion: Design

**Date:** 2026-12-25
**Status:** Approved. Derrick approved the mockup and the build approach in brainstorming on 2026-12-25.
**Mockup:** `.superpowers/brainstorm/43926-1798220220/content/refined-direction.html` (local only, git-ignored)

## Intent

Derrick: the funnel "looks good" but doesn't feel refined or luxurious enough, and he wants "more motion on the actual app." He chose the direction **"warm editorial with a touch of quiet gallery."** References: Kinfolk, Soho Home and Jenni Kayne for the warmth; Aesop and Aman for the restraint.

The audience is the everyday Canadian homeowner with a West Elm budget (see the `lyssasky-brand` skill). The app should feel **elevated but welcoming**. It should feel like Marjorie's Welcome Guide, not a cold luxury showroom.

## Goals

- Use the **real Lyssasky brand palette**: navy `#1E3A4C`, cream `#F7F3EA`, brass `#C9A961` / `#B0842F`, deep terracotta `#9C5A2E`, brown `#6C4D3E`. Retire the current off-brand terracotta `#c67b5c` and sage.
- **Typography:** an elegant display serif for headlines, using italic for one warm word, plus a clean sans for body text. Letter-spaced uppercase labels are the "eyebrow" detail.
- Replace boxes and drop shadows with **hairline rules and generous spacing**.
- **Motion everywhere in the customer funnel:**
  - Staggered page entrances.
  - Photos settle in with a gentle zoom-out.
  - A before/after wipe on the landing page.
  - A drag-to-compare slider on the result page.
  - Buttons respond with a colour shift, a sliding arrow and a single brass shimmer.
  - A progress line in the header fills as the customer moves through the steps.
- **`prefers-reduced-motion`** turns all motion off. Content stays fully visible.

## Non-goals

- No copy, offer or flow changes. Text stays as it is, except where the mockup tightened layout, such as the landing price block and the numbered steps.
- No new features.

## Anti-goals

Any of these means the work failed, even if it technically ships:

- Content that starts invisible and never appears. If an animation fails to run, text must still show.
- Motion that delays someone using the app, such as blocking clicks or long waits before buttons respond.
- A noticeably slower first load, from heavy libraries or large unoptimized images.
- Feeling cold, dark or intimidating to the audience.

## Approaches considered

1. **CSS-only motion plus a few tiny React helpers. Chosen.**
   - Keyframes and transitions live in `global.css`.
   - Funnel pages are short, so entrances run on page mount; no scroll-triggered reveal is needed.
   - The before/after slider is a plain component using pointer events.
   - Why: no new runtime dependency, smallest bundle, matches the existing framework-free token approach, and makes reduced motion trivial to honour.
2. **An animation library** such as Framer Motion. It gives richer choreography, but it adds about 40–60 KB, overlaps with what CSS already does, and isn't needed at this level of motion.
3. **Re-skin with colours and fonts only, no motion.** Rejected because Derrick explicitly asked for motion.

## Decided

- **Scope:**
  - Every customer step gets the new look and motion: landing, upload, questionnaire and style picker, email, mock checkout, wait screen, result, booking.
  - The admin dashboard gets the new tokens (colours and fonts) only, with no motion, because it's a work tool.
- **Fonts are self-hosted**, not loaded from a CDN, so the app keeps working offline. The existing tokens comment requires this.
- **Reduced motion is honoured.**

## Builder's calls

These are Claude's calls. Derrick can override any of them.

- **Fonts:**
  - **Cormorant Garamond** for display and **Montserrat** for body, the brand guide's stated substitute for Gotham.
  - Installed as `@fontsource/*` packages, latin subset, only the weights used: Cormorant 400/500 plus 400/500 italic, Montserrat 400/500/600.
  - The brand fonts Mansory and Gotham can be swapped in later through the tokens if Marjorie supplies the font files.
- **Landing example imagery:**
  - Replace the inline SVG tiles with one real before/after pair, served as optimized JPEG (about 1000px wide, quality about 72) from `public/`. The local tooling has no WebP encoder.
  - Use the AI-generated before/after from the 2026-12-25 Gemini smoke test. That room is not a real client's home, so no privacy issue.
  - It is shown as an illustration of the product's output.
- **Buttons:** squarer, with a 2px radius in place of pills, and uppercase letter-spaced labels. Primary is navy. Secondary is navy-outline ghost.
- **Progress indicator:** the dots become a thin brass line that fills. The existing `role="progressbar"` and ARIA attributes stay.
- **Motion tokens:** one easing curve, `cubic-bezier(.2,.7,.2,1)`. Durations are 300–600 ms for interactions and about 900–1000 ms for entrances, with a stagger of about 80–120 ms.
- **Entrance safety:** elements are never hidden in their base styles. Entrances use `animation-fill-mode: both` inside `@media (prefers-reduced-motion: no-preference)`, so if an animation doesn't run, the element simply shows.
- **Route changes:** each page fades and rises in on mount, done in `FunnelLayout`. There is no exit animation, so navigation never waits.
- **Wait screen:** the breathing animation is restyled in brass and navy, and keeps the same calm feel.
- **Tests:** existing tests must keep passing. Add tests for the before/after slider (keyboard plus pointer, ARIA slider role) and for the reduced-motion and visible-by-default guarantee.

## Left to the builder

The exact per-screen layout details, provided they follow the mockup's language: eyebrow, display heading, hairlines, navy CTA, italic reassurance line.

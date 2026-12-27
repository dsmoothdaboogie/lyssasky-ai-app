# Room read, intake, paint and designer-rules generation — design

Status: approved in conversation 2026-12-27 ("Sounds good go for it").

## Intent

The Room Preview app exists to land leads for Marjorie (Lyssasky Interior Styling). Marjorie's feedback was that results ignore basic interior design rules (placement, scale) and don't feel like what a designer would deliver. This change:

1. lets the customer tell Marjorie about their room (optional), which also gives Marjorie data on what people struggle with;
2. shows a free, instant **"What Marjorie notices"** read of their room, based on design rules, *before* the email and payment, so the app shows her expertise up front;
3. generates the restyle with the rules-based "plan then edit" method, which tested best (Claude blind score 13/24 vs 8/24 for today's prompt);
4. gives every style real paint colours, and lets the customer choose what happens to their walls;
5. uses all of that on the result page and in the admin, so Marjorie's follow-up starts warm.

**Success:** more customers leave an email and book the free chat; Marjorie can see each lead's challenge and the room read.

**Anti-goals:** a slower or more fragile paid flow (a paid look must never be lost because a new step failed); a required step that makes the funnel longer for people who want to skip; anything that looks like a shop of AI-invented products.

## Non-goals

- Pricing changes. The Room Pass stays: $5 one-time, 7 days, first look plus 5 restyles. "First look free" is a separate decision.
- Follow-up email sequences (email sending isn't set up yet).
- Shop-the-look product matching.
- Editing paint colours in the admin page. Paint is edited in the seed and Firestore for now; the admin save must preserve it.
- "Designer" styles (future research).

## The new funnel

`/` landing → `/upload` → **`/about-room`** (new, optional) → **`/room-read`** (new) → `/questionnaire` (now with walls choice) → `/email` → checkout → `/wait` → `/result` → `/book`

Progress indicator: 7 steps (upload 1, about 2, read 3, questionnaire 4, email 5, checkout 6, booking 7).

### 1. About your room (`/about-room`, optional)

One screen, everything optional, with "Skip" and "Continue":

- **"What's your biggest challenge with this room?"**: tap up to 2 of: Feels cluttered · Layout doesn't work · Too dark · Feels unfinished · Colours feel off · Small space · Doesn't feel like me · Needs to be kid- or pet-proof. Values are fixed slugs (`cluttered, layout, dark, unfinished, colours, small, not_me, kids_pets`) so they can be counted.
- **"What would you like to change?"**: text, up to 500 characters.
- **"What do you love and want to keep?"**: text, up to 500 characters. This replaces the questionnaire's "keep" question. It is written into `answers.keep`, so the existing prompt path keeps working, and the questionnaire hides its `keep` question.

Saved on the lead as `intake: { challenges: string[], change?: string, keep?: string }` via a new owner-only callable `saveIntake`, which validates slugs, a maximum of 2 challenges, and text length. A new analytics event, `intake_completed`, records the challenge count. Skipping saves nothing.

### 2. What Marjorie notices (`/room-read`)

On arrival, the page calls a new owner-only callable, `getRoomRead(leadId)`:

- It is idempotent: if `lead.roomRead` exists it is returned as is, so a refresh never costs a second AI call.
- With `generationMode: 'gemini'`, it sends the photo, the intake and the shared design rules to the planner model (`gemini-flash-latest`, overridable with `GEMINI_PLANNER_MODEL`) and asks for exactly 3 notes. Each note has a short title and one or two warm, plain sentences with a concrete measure, addressed to the homeowner, about placement, scale, light or clutter in *this* photo. It also returns the room type and the fixed features it sees.
- With `generationMode: 'mock'`, it returns fixed sample notes so the emulator and the current prod mock mode work without a key.
- The result is saved on the lead as `roomRead: { roomType, fixed: string[], notes: { title, detail }[], createdAt }`, and an analytics event `room_read_shown` is logged.
- **Free-use cap:** at most 3 Gemini room reads per signed-in (anonymous) user per rolling 24 hours, counted from a `roomReadUsage/{uid}` doc (server-only, list of timestamps). Over the cap, the call returns `resource-exhausted` and the page shows the same graceful "Choose your style" fallback. This stops bots running up the free step; a paid look costs about $0.11 and the Room Pass already caps looks at 6.
- The call has a 30-second time limit. On any failure the page shows a short apology and a "Choose your style" button, and the funnel never blocks. Clicking "Back" goes to `/about-room`.

UI: a calm loading state ("Marjorie's eye is on your room…"), then three numbered cards headed "What Marjorie notices" with a one-line intro, then a primary "Choose your style" button. All 3 notes are shown free.

### 3. Questionnaire: walls

After a style is picked, a **"Your walls"** block appears under the style gallery:

- **[Style] paint (default):** shows the style's paint swatches (colour chip, brand, name, code). The main colour is used.
- **Keep my wall colour**
- **I have a colour in mind:** a text field, up to 80 characters (e.g. "Hale Navy" or "soft sage green").

Saved in `answers` as `walls: 'style' | 'keep' | 'custom'` (default `'style'`) and `wallColour?: string`. Restyles from the result page reuse the lead's walls choice; with `'style'` they use the *new* style's main paint.

### 4. Paint data

`Style` gains `paint?: PaintColour[]`, where `PaintColour = { brand, name, code, hex, description, role: 'main' | 'alt' | 'accent', use?: string }`, with 3 per style. Brands are limited to Farrow & Ball, Benjamin Moore, Sherwin-Williams and Portola Paints, and every colour is verified against the brand's site. Paint is written to the seed (`functions/src/seed/styles.data.ts`) and to the 10 live style documents. `adminSaveStyle` must keep an existing `paint` field when Marjorie edits a style.

### 5. Generation with the design rules

`generateLook`, used for the first look and every restyle, becomes:

1. **Plan:** in Gemini mode only, the planner gets the photo, the style recipe, the design rules, the intake (challenges, change, keep), the room-read notes, and the walls instruction. It returns 5–7 edits (at least 3 style changes, at least 2 placement or scale fixes done in the style), plus the fixed features. This is the eval's "rules v2" logic, moved into shared code. The walls instruction becomes a required repaint edit (`style` → "Repaint the walls in Pale Oak (Benjamin Moore OC-20), a warm soft greige"; `custom` → the customer's text; `keep` → no repaint, and "keep the existing wall colour" is added to the fixed list).
2. **Edit:** the image model gets `buildEditPrompt` (numbered edits, fixed features, the shared fixed-feature rules, the proportion reminder, colour mood, avoid list, keep list).
3. **Fallback:** if planning fails or exceeds 20 seconds, the current `buildGenerationPrompt` (plus the walls line) is used. A paid look is never lost to the planner. The fallback is recorded on the `GenerationRecord` (`planner: 'ok' | 'fallback' | 'skipped'`).
4. In mock mode, planning is skipped.

The edit list is stored on the `GenerationRecord` (`edits`) and on the `Look` (`edits?: string[]`, `paint?: PaintColour | null`, `walls`).

**Timing:** the planner adds about 10–12 seconds. Function time limits rise to 180s for `onLeadPaid` and `restyle`. The provider attempt limit stays at 50s ×2, and the planner is capped at 20s, so a refund path still fits.

Shared code: the design rules, edit-plan types, prompt builders and parsing move from `functions/eval/` to `src/domain/` (pure, tested), so the app and the eval use one copy. The Gemini planner and room-read calls live in `functions/src/generation/planner.ts`. The eval imports the shared versions.

### 6. Result page

Below the before/after:

- **What Marjorie noticed:** the 3 room-read notes.
- **What we changed in this look:** the look's edit list, in plain language.
- **Your wall colour:** a swatch plus "Benjamin Moore Pale Oak OC-20". Captioned "close to the colour shown; screens and lighting vary", and only shown when the walls choice was `style`.
- **Booking card:** when the customer picked a challenge, the copy names it, e.g. "You said *Layout doesn't work* is your biggest challenge. That's exactly what Marjorie sorts out in a free 15-minute chat."

The token result (`getResultByToken`) gains `roomRead`, `challenges`, and per-look `edits` and `paint`, so emailed links show the same content.

### 7. Admin

- The lead card shows **Intake** (challenges, change, keep) and **What Marjorie noticed** (notes), plus each look's edits.
- Analytics gains `challengeDistribution` (count per challenge slug), shown as a simple list on the analytics page.

## Constraints

- Firestore rules are unchanged: all writes go through callables, and owners read their own lead.
- Customer text is length-limited and passed to the model as quoted data, never as instructions.
- Prod is in `generationMode: mock` and `paymentMode: mock` until go-live; everything must work in both modes.
- The repo is public: never commit room photos or secrets.
- Keep the existing look (refined brand styles, calm motion) and the accessibility work (contrast tokens, labelled controls).

## Approaches considered

- **Room read before the email (chosen) vs after payment:** before builds trust and gives value up front, which is the lead goal. The cost is a cheap flash call per upload.
- **All 3 notes free (chosen) vs 1 free and 2 behind the email:** generosity builds trust, and the restyle is still the reason to leave an email.
- **Tap-to-choose challenges plus text (chosen) vs text only:** choices can be counted for Marjorie's insights; the text keeps nuance.
- **Generation:** plan then edit with the rules (chosen, best in blind tests) vs today's single prompt. The latency of about 12s was accepted.

## Builder's calls (made by Claude, marked here for review)

- Challenge labels and slugs as listed. Marjorie can reword the labels later in code.
- Mock-mode room-read sample notes are generic placeholders.
- The room read does not pre-fill the questionnaire's room type (possible later).
- Paint swatches use the brand hex as an approximation.

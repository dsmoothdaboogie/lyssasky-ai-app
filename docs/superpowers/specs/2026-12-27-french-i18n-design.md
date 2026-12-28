# French (Canadian) for the Room Preview — design

Date: 2026-12-27 · Branch: `french-i18n` (off `main` at 66a4d33)

## Intent

Make the customer-facing Room Preview fully available in Canadian French, so Lyssasky can sell the Room Pass to people in Quebec.

The trigger was the legal review. Under Quebec's Charter of the French Language (s. 55, in force since June 2023), a standard-form consumer contract binds a Quebec customer only if a French version was offered first. Without French, the Terms of Use and the "no tax, all sales final" protections do not hold for Quebec customers.

French also widens Marjorie's lead pool, since the app exists to get her leads.

## Goals

- **A fully French funnel.** A French-speaking customer goes through the whole funnel in French with no English mid-flow:
  - landing, upload, about-your-room, room notes, questionnaire, walls choice, email/consent, mock checkout, wait, result, booking;
  - the terms and privacy pages;
  - the customer emails;
  - error messages.
- **AI text in the customer's language.** The AI-written text the customer sees comes back in French: the room notes ("Ce que nous remarquons") and the list of changes ("Ce que nous avons changé").
- **Choosing a language:**
  - The language is picked automatically from the browser: any `fr*` gives French, everything else English.
  - The customer can switch at any time with an EN / FR toggle in the header.
  - The choice is remembered on that device.
- **No missing French.** A French line can't be forgotten: the app fails to compile if any English message lacks a French one.
- **French can wait for sign-off.** French ships switched off in production. It goes live only after a native Quebec speaker has proofread the app copy and a certified translator (OTTIAQ) or Marjorie's lawyer has done the legal pages.

## Non-goals

- The admin area (lead cards, analytics, config, style editor) stays in English. Only its forms gain French fields for content customers see.
- No languages beyond EN/FR. The structure shouldn't prevent a third language, but nothing is built for one.
- No French URLs (`/fr/...`). The language is a setting, not a route.
- No geolocation or IP lookup to detect Quebec.
- The Calendly booking page and the Stripe checkout page (not live yet) are third-party pages. Their language is set by those services. When Stripe goes live, pass `locale: 'fr-CA'` when the lead's language is French; that is noted for Phase 3 and not built here.
- The image-generation prompt sent to Gemini stays in English, because image quality is better in English. Only the text the customer reads is French.

## Anti-goals

These would make it a failure even if it technically works:

- **Mixed-language screens.** French text with English buttons, English errors, or English AI notes on a French screen.
- **Machine-sounding French.** The copy must keep Lyssasky's warm, judgment-free voice, in Quebec-appropriate French: "courriel" not "e-mail", "magasiner" where natural, Canadian price and date formats.
- **Unreviewed French going live.** French that hasn't been reviewed being shown to the public by default.
- **A worse English experience.** Customers with English browsers see exactly what they see today.

## Constraints

- **Testing standard** (user rule): every change has unit tests, integration tests (emulator) and an end-to-end regression run.
  - The e2e suite must run the whole funnel once in French, as well as the existing English runs.
- **Rules carried over from earlier work:**
  - The public repo must never contain secrets or customer photos.
  - No push or deploy without the user's go-ahead.
  - Legal pages stay marked DRAFT for lawyer review.
- **Content that lives in Firestore and is edited in the admin needs French versions:**
  - style `name` and `description`;
  - the questionnaire `prompt` and each option `label`/`description` in `config.questionnaire`;
  - the paint swatch `description` shown on the result page.

  Paint colour names and codes are brand proper nouns and stay as they are.
- **Formats:**
  - Prices are formatted per locale: "$5" in English, "5 $" in French, via `Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' })`.
  - Dates go through `Intl.DateTimeFormat` with the active locale, both in the app and in emails.
- **Legal wording:** the French legal text must be as complete as the English. The legal pages are a parallel French document, not a loose paraphrase.

## Approaches considered

1. **A built-in typed dictionary** (chosen by the user, on my recommendation).
   - Each language is a TypeScript module. `fr.ts` must satisfy the same `Messages` type as `en.ts`, so a missing or misspelled key is a compile error.
   - Messages that need numbers (plurals, prices, "Step 2 of 7") are small functions, e.g. `looksExplored: (n) => ...`.
   - No new dependency. It fits a ~15-screen, 2-language app.
2. **react-i18next with JSON catalogues.** This is the industry standard, with good tooling for translators and many languages. It adds a dependency, and a missing key only surfaces at runtime. That is the kind of gap that leaves English mid-flow for a Quebec customer. It was rejected for now. The dictionary can be exported to JSON later if an agency or a third language arrives.
3. **Duplicated French routes or pages.** Rejected: it doubles every screen and every test, and the copies drift apart.

## The design (decided)

### Language state

- **A `LanguageProvider`** at the app root exposes `{ lang, setLang, t }`. `lang` is `'en' | 'fr'`; `t` is the active `Messages` object.
- **Choosing the initial language:**
  1. A `?lang=fr|en` URL parameter, used by email links.
  2. Otherwise the value saved in `localStorage` (`lyssasky.lang`).
  3. Otherwise `navigator.languages`: the first entry starting `fr` gives French.
  4. Otherwise English.
- **Changing language:** `setLang` saves the choice and updates `<html lang>`.
- **The French feature flag:** `config.featureFlags.french` (the existing flag map, edited in the admin config page) gates French in production.
  - When the flag is off, `lang` is always `en` and the toggle is hidden, even with `?lang=fr` or a French browser.
  - The one exception is `?preview=fr`, which turns French on for that browser session (sessionStorage), so the proofreader can review the live site before launch. A lead created in preview is a real French lead: French AI text, French emails.
  - When the flag is on, everything behaves as described above.
- **The EN / FR toggle** goes in the funnel header, beside the wordmark, as two small text buttons with `aria-pressed`. It also appears on the terms and privacy pages.
  - Switching keeps funnel progress, because state lives in memory and switching is not a navigation.

### Messages

- **Files:** `src/i18n/en.ts`, `src/i18n/fr.ts` and `src/i18n/types.ts` (`Messages` = `typeof en`, with the string and function shapes kept).
- **Grouping:** keys are grouped by screen (`landing`, `upload`, `aboutRoom`, `roomRead`, `questionnaire`, `walls`, `email`, `checkout`, `wait`, `result`, `booking`, `layout`, `errors`).
- **Domain labels** currently hard-coded in `src/domain` move behind the dictionary:
  - the challenge chips in `intake.ts`;
  - the walls sentences shown to customers;
  - the step labels.
- **Stable codes stay English.** Slugs and values stored on leads (`living_room`, `too_dark`, ...) stay English, so analytics and admin are unaffected.
- **Legal pages:** `src/legal/terms.fr.ts` and `privacy.fr.ts` mirror the English modules section for section. `TermsPage` and `PrivacyPage` pick the module for the active language.
  - Each language has its own version string.
  - `npm run legal:docs` also writes `docs/legal/terms-draft.fr.md` and `privacy-draft.fr.md` for the translator and lawyer. The existing drift test extends to them.

### Firestore content (styles, questionnaire, paint)

- **Optional French fields** sit beside the English ones:
  - `Style.nameFr?` and `Style.descriptionFr?`;
  - `QuestionDef.promptFr?` and `QuestionOption.labelFr?` / `descriptionFr?`;
  - `PaintColour.descriptionFr?`.
- **A pure helper,** `localized(value, valueFr, lang)`, returns the French field when the language is French and the field is non-empty, otherwise the English. It is unit-tested.
- **Admin:**
  - The style editor and the questionnaire editor gain a "French" input next to each customer-facing text field.
  - `adminSaveStyle` / `adminUpdateConfig` validation accepts these fields: optional strings with the same length limits as the English.
- **Seeding:** `functions/src/seed/styles.data.ts`, `paintColours.json` and the default questionnaire get my French drafts.
  - **Styles and paint:** at deploy, written to prod with field-mask updates (`nameFr`, `descriptionFr`, `paint`), the same way paint was written.
  - **The questionnaire** is an array on `config/app`, which a field mask can't reach into, and Marjorie may have edited it in the admin. A tested read–merge–write script (`mergeQuestionnaireFr`) matches questions by `id` and options by `value`. It only adds `promptFr`, `labelFr` and `descriptionFr` where they're missing, and leaves everything else as stored *(builder-check call)*. Questions or options it doesn't recognise get no French; the admin form shows them as needing a translation.
  - These prod writes happen at deploy time, under the same go-ahead as the deploy.

### AI text in French

- **The customer's language is stored on the lead.** `Lead.lang` is set when the lead is created (`createLead` takes `lang`) and updated whenever the email step saves answers. That way the server knows it on later calls and in emails.
  - **Switching language later updates the lead too** *(builder-check call)*. When a lead exists, the toggle calls a small `setLeadLang` callable. The caller is authorised the same way as the other lead callables: owner uid, or the result token from email links. A link opened with `?lang=fr` does the same.
  - From then on, new restyles, room reads and the pass-expiring email follow the new language.
- **Room notes:**
  - `readRoom` takes `lang`. The planner and image prompt must stay English. So, for French, the read returns the usual English `notes`, which still feed the planner through `contextLines`, plus `notesDisplay`: the same notes in Canadian French, in the same warm voice, for the customer *(builder-check call)*. It's one model call either way.
  - `roomType` and `fixed` always stay English, because they're reused in the image prompt.
  - This changes `RoomRead`, `ROOM_READ_SCHEMA`, `parseRoomRead` (`notesDisplay` is optional and validated like `notes`; it falls back to `notes` if missing) and `TokenResult`.
  - The read is cached on the lead with `roomRead.lang`. If the customer switches language after the notes were made, the cached notes still show; they are not regenerated. The daily cap stays as it is.
  - Mock mode returns a French `MOCK_ROOM_READ_FR`.
- **List of changes:**
  - For French, the planner returns each edit with an extra `display` field: a French customer-facing version of the English instruction.
  - The English `instruction` still goes into the image prompt. `look.edits` stores the English, and the new `look.editsDisplay` stores the French.
  - Display rule: show `editsDisplay` and `notesDisplay` only when the active language is French and they exist. Otherwise show the English `edits` and `notes`. An English screen never shows French AI text.
  - A look or room read made before a switch to French has only English. It shows in English on a French screen. This is the same accepted exception as cached room notes, and it only affects content made before the switch.
  - The wall-repaint line has a French template in code, so the fallback and skipped paths and mock mode are French too.
- **No extra model calls.** French costs the same as English.

### Server error messages

- Restyle and other customer-visible callable errors are currently shown word for word from the server's English `HttpsError` text.
- Each one gains a stable reason code in `details` (for example `{ reason: 'pass_expired' }`). The client shows the message from the dictionary for that reason, falling back to a generic message in the active language *(builder-check call)*.

### Emails

- **Customer emails are French when `lead.lang === 'fr'`:**
  - the result-ready email;
  - the pass-expiring email;
  - each email's subject.
- **Templates:** `functions/src/email/templates.ts` takes `lang` and uses a small server-side message map (`functions/src/email/messages.ts`, typed the same way so French can't be missing).
- **Email links** carry `?lang=fr` so the result page opens in French on any device.
- **Marjorie's booking notification** stays English.

### Terms consent

- The consent box links to the Terms and Privacy pages in the active language.
- The lead stores `termsLang`, the language of the terms the customer saw and agreed to, alongside `termsVersion`.

### Review workflow for the French

- **A proofreading sheet:** `npm run i18n:review` writes `docs/i18n/fr-review.md`, a table of every key with its English and French side by side, for the proofreader. It is generated from the dictionary and covered by a drift test, like the legal docs.
- **Corrections** go straight into `fr.ts`.
- **French stays switched off in production** until the user confirms sign-off by the proofreader and the translator or lawyer. Then the user turns on `featureFlags.french` in the admin config page. No deploy is needed for the switch.

### Tests

- **Unit:**
  - `localized()`, language detection (each source in priority order), the flag-off behaviour and `?preview=fr`;
  - a test that no message is empty and every function message returns non-empty text for sample inputs;
  - French price and date formatting;
  - the French walls sentence;
  - email templates in French;
  - French `readRoom` prompt construction;
  - planner `display` parsing, including the fallback when `display` is missing.
- **Component:** every funnel screen gets at least one test rendered in French, asserting its heading and primary button are French. A shared `renderWithLang` helper supports this. There are also toggle tests: switching keeps answers and updates `<html lang>`.
- **Integration (emulator):**
  - `createLead` and `updateLeadAnswers` store `lang` and `termsLang`;
  - French fields on style and config save, and are validated;
  - a French room read caches `lang`;
  - `runGeneration` stores `editsDisplay` for French leads;
  - the emails render in French for French leads.
- **E2E:** a new spec runs the full funnel in French with the flag on in the emulator seed. It covers landing to result, including the French room notes, French walls swatches, the French consent box, the French result page, and the French terms page. The existing English specs run unchanged and prove English didn't regress. Another spec checks that with the flag off, a French browser still sees English.

## Left to the builder

- Exact key names and file split inside `src/i18n`.
- How the header toggle is styled, within the existing brand look: small caps text, navy or brass.
- The French wording itself. This is my draft, to be proofread. It uses "courriel", "vous", and Canadian typography: a space before ":" and "?", and « » quotes in the legal text.
- Whether domain label maps live in the dictionary or next to their domain modules, as long as customer-visible text comes from the active language.
- The order of work.

## Open questions for Marjorie's lawyer (not blocking the build)

- **"French first" for English-browser Quebec customers.** Is it enough to show the language picked from the browser, with a visible FR toggle and French terms linked on the consent box? Or must a Quebec customer with an English browser be shown the French terms first? (The design can put both language links on the consent box cheaply if needed.)
- **Formal French translation.** Does the French legal text need to be prepared by a certified translator, or is a lawyer's review of our draft enough?

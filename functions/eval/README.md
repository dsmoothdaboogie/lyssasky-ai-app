# AI restyle eval

Restyles real room photos in every style with the **same prompt and Gemini model customers get**, then grades each result. It makes real API calls and costs about **$0.10 per image**, so it is not part of `npm test`. Run it on demand, for example after changing the prompt (`src/domain/prompt.ts`), a style recipe, or the image model.

```bash
cd functions
npm run eval:ai                                      # every room × every style
npm run eval:ai -- --rooms kitchen --styles boho     # a slice
npm run eval:ai -- --no-judge                        # images and basic checks only
```

`GEMINI_API_KEY` is read from `functions/.env.local`. `GEMINI_IMAGE_MODEL` and `EVAL_JUDGE_MODEL` override the models.

## What it checks

1. **Basic checks.** An image came back, with the same framing as the input (within 5%). It isn't blank, and it isn't the input handed back unchanged.
2. **AI judge** (`gemini-pro-latest`). It sees the before and after photos plus the style recipe, and scores 1–5 on four things:
   - style
   - same room
   - looks like a real photo
   - avoids the recipe's "avoid" list

   A result passes at **4 or more on every score**.
3. **Blind style test.** The judge sees only the after photo and must pick which of the 8 styles it is. The run needs **75%** right, which shows the styles actually look different from each other.

The command exits non-zero if any result fails or the blind accuracy is under 75%.

## Room photos are private

Put test photos in `eval/rooms/` (jpg, png or webp); the file name becomes the room name. This repo is **public**, so `eval/rooms/` and `eval/results/` are git-ignored and excluded from the Cloud Functions upload. Never commit them.

Style recipes come from `src/seed/styles.data.ts`. If a recipe was edited in the admin, the eval still tests the seeded version.

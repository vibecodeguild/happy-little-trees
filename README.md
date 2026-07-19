# 🌲 Happy Little Trees

A browser painting game in the spirit of Bob Ross. Paint wet-on-wet landscapes
with his technique brushes, place and customize happy little scene elements,
mix his 13-color oil palette like real paint, and share your masterpiece with
the world.

> *"We don't make mistakes, just happy little accidents."*

Built in one shot by an AI coding agent from a single prompt — see
[PROMPT.md](PROMPT.md) for the exact prompt, so you can run the same
experiment with your own tools.

## Run it

```bash
npm install       # dev dependencies only — the app itself has zero dependencies
npm start         # → http://localhost:4173
```

The app is **pure static files** (`index.html` + `src/`). Host the folder on
any static host (GitHub Pages, Netlify, S3) — no backend, no build step.

## Features

- **Six technique brushes** — round, 2" background brush, fan brush (foliage!),
  script liner, palette knife, and a blender that smudges what's already there.
- **14 parametric scene elements** — mountains, evergreens, happy little trees,
  spooky trees, lakes, rivers, clouds, cabins, meadows, birds and more. Every
  element is draggable, resizable, recolorable, flippable, and re-shuffleable.
- **Real paint mixing** — Bob's 13-paint palette mixed in RYB pigment space
  (blue + yellow = green, like on a real palette), with guided recipes such as
  *Mountain Blue* and *Happy Tree Green* for beginners.
- **Premade canvases** — seven starting scenes across five theme packs
  (Classic, Winter Holiday, Halloween, Vaporwave, Autumn), all built from
  fully editable elements.
- **Save / load / duplicate** — paintings persist in your browser; duplicate
  one and take the copy somewhere new.
- **JPG export with watermark** — one click downloads a watermarked JPEG
  ready for social media. Change the watermark in `src/core/config.js`.
- **Hot or Not + Leaderboard** — flip through community paintings, vote 👍/👎,
  and watch the leaderboard (Wilson-score ranked) shift. Submit your own work
  and compete.
- **Gentle encouragement** — the soft voice over your shoulder, at all the
  right moments.

## Tests

```bash
npm test              # everything
npm run test:unit     # Vitest — color mixing, ranking, storage, content integrity
npm run test:e2e      # Playwright — paints, saves, exports, votes in a real browser
```

First E2E run needs a browser: `npx playwright install chromium`.

The E2E suite genuinely uses the app: it drags brush strokes and verifies
pixels changed, reloads the page and confirms paintings replay stroke-for-stroke,
downloads an export and checks the JPEG bytes and the visible watermark, and
votes its way through the community queue.

## Architecture notes

- A painting is an **ordered list of items** — parametric elements + recorded
  brush gestures (points + seed). Rendering is deterministic, so save files
  are tiny JSON and reproduce pixel-for-pixel.
- Color mixing converts RYB → RGB by trilinear interpolation (Gossett & Chen).
- Persistence is isolated in `src/core/storage.js` behind a small interface —
  swap in a REST backend later without touching the app.
- Leaderboard ranking uses the **Wilson score lower bound**, so a painting
  with 5 lucky votes doesn't dethrone a 47-6 favorite.

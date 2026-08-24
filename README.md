# 🎂 A Birthday Surprise

A six-scene interactive birthday page. Fully static — no build step, no dependencies,
no server code. Drop it on GitHub Pages and send the link.

**The journey:** open the gift → blow out the candles → read the letter → flip six wishes →
pop the balloons → fireworks finale. Everything is tap/click driven, and it's built
portrait-first for phones.

---

## 1. Make it hers

Open **`js/config.js`**. That's the only file you need to touch.

```js
name: "Jayalakshmi",  // ← her name. Shows up everywhere.
age: null,         // ← set to 22 (etc.) to show it in the finale, or leave null
letter: [ ... ],   // ← the actual letter. One string per paragraph.
wishes: [ ... ],   // ← the six flip cards
balloonCount: 9,
musicOn: true      // ← start the melody when she opens the gift
```

Rewrite the `letter` paragraphs in your own words — that's the part she'll actually read,
and the generic version is only there so nothing looks broken before you edit it.

**Personalised links without editing:** add `?to=Name` to the URL and it overrides the
name — `.../index.html?to=Priya`.

**Jumping to a scene while you tweak things:** `?scene=3` opens straight to that scene
(0 = gift, 1 = cake, 2 = letter, 3 = wishes, 4 = balloons, 5 = finale).

---

## 2. Put it online (GitHub Pages, free)

1. Create a new repo on GitHub — call it whatever you like.
2. Upload everything in this folder (`index.html`, `css/`, `js/`, this README) to the
   repo root. Drag-and-drop on github.com works fine; no git needed.
3. Repo → **Settings** → **Pages** → under *Build and deployment*, set
   **Source: Deploy from a branch**, **Branch: `main`**, **Folder: `/ (root)`** → Save.
4. Wait ~60 seconds. Your link is `https://<your-username>.github.io/<repo-name>/`

Send her that link. It's designed to be opened on a phone.

---

## 3. What's under the hood

Everything is hand-built; nothing is pulled from a CDN except the two Google fonts.

| File | What it does |
|---|---|
| `js/config.js` | All your content. The only file you edit. |
| `js/audio.js` | Every sound is **synthesised live** via the Web Audio API — the music-box "Happy Birthday", the pad chords, balloon pops, whooshes, firework booms. There are no audio files to host. |
| `js/background.js` | Canvas backdrop: drifting aurora blooms, bokeh, a twinkling starfield, all with mouse parallax. |
| `js/fx.js` | The particle engine: confetti ribbons that flip in 3D, fireworks with trailing sparks, pop bursts, and cursor dust. One canvas, one loop, capped at 1400 particles. |
| `js/app.js` | Scene director, candles, letter reveal, cards, balloons, finale. |
| `css/style.css` | The whole look. The cake, gift, envelope and balloons are pure CSS — no images anywhere. |

**On phones:** portrait layouts down to 320px wide, plus separate rules for short screens
and landscape. Candles get an oversized invisible tap target so thumbs hit them easily,
tap-highlight flashes and the 300ms tap delay are disabled, and a bouncing chevron appears
whenever a scene is taller than the screen (the letter, mostly) so she knows to scroll.
The finale name shrinks automatically to fit however long it is.

**Also handled:** keyboard nav (← →, and `C` for confetti), `prefers-reduced-motion`, and
a graceful no-op if the browser has no audio output.

---

## 4. Tuning

- **Candle count** — `CANDLE_COUNT` at the top of the cake section in `js/app.js`.
- **Colour palette** — the `:root` block at the top of `css/style.css` (`--rose`, `--gold`,
  `--lilac`, `--mint`…). Change those five and the whole site re-skins.
- **Confetti colours** — `PALETTE` in `js/fx.js`.
- **Music tempo** — `BPM` in `js/audio.js`.

Happy birthday to her. 🎉

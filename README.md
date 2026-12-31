# Portfolio clone — daikifujita.com structure, rebuilt lighter

A single-page portfolio mirroring daikifujita.com's layout and interactions
(preloader, marquee hero, disciplines, sticky horizontal works filmstrip,
click-to-open case-study overlay, 3D DreamShift game, awards, contact),
rebuilt as vanilla HTML/CSS/JS with **your** placeholder content.

## Run it
```powershell
cd D:\3d
python -m http.server 8000
# open http://localhost:8000
```
(Three.js dream mode requires http — `file://` blocks module imports.)

## Edit your information
Everything personal lives in **`js/data.js`** — name, role, city, email,
socials, about text, disciplines, projects (title/type/role/stack/year/
summary/link/images), awards. Replace the placeholders there; no layout
code changes needed. Project images live in `assets/img/` (SVG placeholders
at the original 2732×1746 ratio — drop in your own `.webp` and update paths).

## Files
- `index.html`, `404.html` — pages
- `css/style.css` — all styling (tokens measured from the source site)
- `js/data.js` — **your content**
- `js/main.js` — clock, preloader, cursor, hold-to-dream, filmstrip, case overlay, sound
- `js/dream.js` — lazy-loaded Three.js dream game (hold to crack the ice, collect 3 memories)
- `assets/vendor/three.module.js` — vendored Three.js 0.169 (loaded only in dream mode)
- `docs/research/daikifujita/page-brief.md` — source analysis notes

## Notes
- Layout/motion recreated from analysis; copy and artwork are placeholders — swap in your own.
- The signature ice block (`js/block.js`) floats over the whole awake page: center-frame
  over the hero title, traveling right/down as you scroll, shattering into shards at
  Works, dark at Awards, top-right at Contact — with an orbiting text ring that changes
  per section. Your cursor is a pixel ice shard; the WAKE/DREAM pill sits bottom-center.
- Hold on the hero (title area) to crack the block, or use the DREAM pill / "Enter the
  dream" buttons. Dream game: WASD/arrows/drag to fly, collect the 3 memories, avoid
  red shards (3 lives, 60 seconds).

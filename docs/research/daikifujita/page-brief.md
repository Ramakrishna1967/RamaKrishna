# Source brief — daikifujita.com (observed 2026, analysis phase)

## Route map
| Source | Local |
|---|---|
| `/` | `D:\3d\index.html` |
| `/404` | `D:\3d\404.html` |
| `#top/#about/#work/#dream-mode/#contact` | anchors on index |
| project case overlay `.aw-case` | in-page state, `js/data.js` |
| `lab.daikifujita.com`, `aday.daikifujita.com` | out of scope (placeholder links) |

## Platform
Framer site (single route + 404). React/Motion/Framer bundles + one ~1,500-line custom
" DreamShift" JS bundle; Three.js 0.169.0 preloaded from esm.sh. Lenis smooth scroll
provided by DreamShift. Framer analytics present.

## Tokens (from rendered CSS)
```
--paper:#ECEAE4 --ink:#121212 --night:#07081a
--rule:rgba(18,18,18,.16) --m:clamp(20px,2.8vw,48px) --g:20px --cols:12 (4 mobile)
--top:clamp(78px,10.5vh,104px)
--ease:cubic-bezier(.19,1,.22,1) --io:cubic-bezier(.77,0,.18,1)
accent cyan #7df9ff, pink #ff4fa3; dream dot conic #ff9ee8/#b98cff/#7df9ff
JS palettes: night #05061a->#0e0a26, dusk #776b9b/#e7a07a, dawn #aaa6d0/#f1c2ad
```

## Typography
Inter Tight 400/500/600 (labels 11px/600 uppercase tnum); Instrument Serif italic
accents (1.1em, sky photo background-clip:text, 24s pan); DM Mono (HUD); Noto Sans JP
(subset, JP bio — dropped in light clone per user choice); Framer-default Geist/Inter
subsets unused (dropped).

## Sections (order)
Header (12-col: name 1-3, nav 4-6, local time 10-11, contact 12; sound toggle center;
mobile menu) → preloader (`000` counter + [Enter]) → hero (marquee H1 x2 "Sites for
waking. Worlds for dreaming.", per-letter spans `--ci/--k`, mouse hint, hold-to-dream
on title) → about (uppercase statement + EN/JP bio columns) → disciplines (6 rows,
scroll-dimmed) → works (sticky 100vh horizontal filmstrip, plate ratio 2732/1746,
ghost next images, counter 01/03) → case overlay (FLIP fly, 14vw title, serif summary,
details dl, gallery full/l/r/off, next project) → dream teaser (dark pinned, serif lines,
glass pill Enter) → DreamShift game (ice-block GLB + ~40-uniform shader, crack on hold,
warp/dive, 3 memory textures, HUD timer/lives/skills/rules, level-up, end nav) →
awards (giant count, year/project/org/honour rows, hover dim others) → contact
("Say hello." 16vw, pills, back-to-top).

## Fixed layers
sky paper → 12 grid lines (difference) → WebGL canvas z8 → SVG grain (.055, steps jitter)
→ project cursor caption (difference) → custom cursor z30 (dot/link x2.6/label pill x8.64/
dream ring 100.8px SVG progress+r.ipple, labels Hold to dream/Dreaming/View project/Say hello).

## Motion drivers
scroll (filmstrip view-timeline, reveals IO, discipline dimming, awards highlight),
click (case overlay, dream enter, menu, sound), hover (underlines, pills, caption, rows),
time (marquee, sky pan, grain, mouse dot, dream dots), pointer (cursor, hold-to-crack),
keyboard/touch in dream game (WASD/arrows/drag).

## Breakpoints
1440 / 1180 (works ghost off, stacked) / 1024 hover-fine (X link) / 810 Framer tablet /
760-759 custom mobile (4-col, menu, stacked bio/awards/contact) / 640 dream HUD.

## Light-clone mapping (this build)
Framer+React -> vanilla; Three.js preloaded -> vendored `assets/vendor/three.module.js`,
dynamic import only on dream entry; ice GLB/shader -> procedural crack shader box;
5 font families -> 3; CDN JPGs -> own SVG plates (same 2732/1746 ratio); Lenis ->
native scroll + IO + rAF filmstrip; JP column -> dropped (English-only choice).
All personal content in `js/data.js` placeholders.

## Correction — persistent ice block (from live screenshots, v2)
The 3D object is ONE ice chunk on a fixed full-screen WebGL canvas ABOVE the
content, visible from load: hero = large, centered over the title (text occluded
behind it), slow rotation, rainbow refraction, orbiting text ring cycling project
names. Scrolling: block lerps to the right side and shrinks (About/Disciplines),
tilts/rotates per section, slides off-left and shatters into small shards at
Works, re-forms dark on the right at Awards (dark navy section), top-right at
Contact. Ring text changes per section (projects -> disciplines -> awards ->
"THE NEXT MEMORY · SAY HELLO"). A soft light pool glows beneath the block.
Cursor = pixel-art ice shard sprite (tilts with velocity; OPEN lens on works).
Fixed bottom-center WAKE/DREAM pill switches modes. Hold on the hero block
cracks it in place, then dive into the game world.
Implemented in `js/block.js` (lazy-loaded after preloader Enter).

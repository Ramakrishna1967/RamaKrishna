# Rama Krishna — Portfolio

Personal portfolio for Rama Krishna, AI engineer. Built with Nuxt 3, GSAP and Lenis.

## Requirements

- Node.js 20+
- pnpm 9+

## Development

```bash
pnpm install
pnpm dev
```

The site runs at `http://localhost:3000`.

## Build

```bash
pnpm build
```

The production server is written to `.output/server/index.mjs`:

```bash
node .output/server/index.mjs
```

Set `PORT` to override the default port.

## Metadata

Canonical URLs, Open Graph URLs and the sitemap are derived from the incoming request origin, so the site works on any host without configuration. `robots.txt` and `sitemap.xml` are served by Nitro routes.

## GitHub contributions

The contribution graph reads from `server/routes/api/contributions.get.ts`, which proxies the public `github-contributions-api.jogruber.de` endpoint for `Ramakrishna1967`.

- The route keeps a six-hour in-memory cache per range.
- `data/contributions-fallback.json` is a committed snapshot used for instant server render and when the upstream API is unreachable. Refresh it when the numbers should be current.
- The client only requests a range when its tab is selected, so the initial page load fetches nothing extra.

## Structure

- `pages/index.vue` — single-page composition
- `components/` — sections, canvas layers, cursor, HUD and overlays
- `composables/useFrameLoop.ts` — one shared rAF loop for every canvas
- `data/content.ts` — profile, case studies, services, team and footer copy
- `assets/css/main.css` — design system and responsive rules
- `plugins/motion.client.ts` — smooth scroll, scroll reveals and magnetic controls
- `server/routes/` — robots, sitemap and the contributions proxy
- `public/` — fonts, favicon and social image

## Deploy

Any Node.js host that can run Nitro output works. Build with `pnpm build`, then run `.output/server/index.mjs`.

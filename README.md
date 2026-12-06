# Rama Krishna — Portfolio

Personal portfolio for Rama Krishna, AI engineer. Built with Nuxt 3, Three.js, GSAP and Lenis.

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

## Structure

- `pages/index.vue` — single-page composition
- `components/` — sections, canvas layers and overlays
- `data/content.ts` — profile, case studies, services, team and footer copy
- `assets/css/main.css` — design system and responsive rules
- `plugins/motion.client.ts` — smooth scroll and scroll-triggered motion
- `server/routes/` — robots and sitemap
- `public/` — fonts, favicon and social image

## Deploy

Any Node.js host that can run Nitro output works. Build with `pnpm build`, then run `.output/server/index.mjs`.

# Overtimeworks Games (`games.overtimeworks.kr`)

Cloudflare Workers + Static Assets hub serving Overtimeworks browser-playable WebGPU ray-traced games:

- **Hub (KO / EN)**: `https://games.overtimeworks.kr/` · `https://games.overtimeworks.kr/en/`
- **RATTLER** ([`controlguy-ys/RattleAce`](https://github.com/controlguy-ys/RattleAce)): `https://games.overtimeworks.kr/rattler/`
- **Tori and the Dark Lighthouse** ([`controlguy-ys/rattle-tori`](https://github.com/controlguy-ys/rattle-tori)): `https://games.overtimeworks.kr/tori/`

## How Auto-Deploy Works

1. `npm run build` (`scripts/build.mjs`) pulls the latest `main` branch of `RattleAce` and `rattle-tori` (automatically cloning via `git clone --depth 1` in CI / Cloudflare Workers Builds, or using sibling checkouts locally).
2. Packages `web/` + `third_party/` into `dist/rattler/` and `dist/tori/`, dynamically detects versioned folders (`v4`, `v18`, etc.) for `Cache-Control: public, max-age=31536000, immutable` in `dist/_headers`, and injects unified GA4 (`G-QR36TX5W8Q`, `cookie_domain: "auto"`) + non-intrusive hub back-links on each game's `#title` screen.
3. Cloudflare Workers Builds deploys on push to `overtimeworks-games` AND on Deploy Hook triggers sent by `RattleAce` and `rattle-tori` webhooks whenever either game is updated.

## Local Development

```bash
npm install
npm run build        # Uses sibling ../RattleAce & ../rattle-tori if present, else clones them
npm run build:ci     # Always fresh-clones latest main from GitHub into .cache/
npm run check        # Build + TypeScript check
```

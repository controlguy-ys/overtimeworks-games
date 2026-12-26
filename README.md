# Overtimeworks Games (`games.overtimeworks.kr`)

Cloudflare Workers + Static Assets architecture serving Overtimeworks browser-playable WebGPU ray-traced games with **zero-secret native GitHub auto-deploy**:

| Route | Cloudflare Worker | Auto-Deployed From (`main`) |
|---|---|---|
| `https://games.overtimeworks.kr/` · `/en/` | `overtimeworks-games` | [`controlguy-ys/overtimeworks-games`](https://github.com/controlguy-ys/overtimeworks-games) |
| `https://games.overtimeworks.kr/rattler/` | `overtimeworks-game-rattler` | [`controlguy-ys/RattleAce`](https://github.com/controlguy-ys/RattleAce) |
| `https://games.overtimeworks.kr/tori/` | `overtimeworks-game-tori` | [`controlguy-ys/rattle-tori`](https://github.com/controlguy-ys/rattle-tori) |

## How Auto-Deploy Works

- Pushing to **`RattleAce` (`main`)** automatically triggers Cloudflare Workers Builds for `overtimeworks-game-rattler`, which clones this hub repo, runs `scripts/build-game.mjs rattler .` (dynamically detecting `v4`, `v5`, … for immutable `_headers`, injecting GA4 `G-QR36TX5W8Q` + hub back-link), and deploys to `games.overtimeworks.kr/rattler*`.
- Pushing to **`rattle-tori` (`main`)** automatically triggers Cloudflare Workers Builds for `overtimeworks-game-tori`, runs `scripts/build-game.mjs tori .`, and deploys to `games.overtimeworks.kr/tori*`.
- Pushing to **`overtimeworks-games` (`main`)** automatically rebuilds and deploys the bilingual KO/EN Games Hub (`/` and `/en/`).

## Local Development

```bash
npm install
npm run build        # Uses sibling ../RattleAce & ../rattle-tori if present, else clones them
npm run build:ci     # Always fresh-clones latest main from GitHub into .cache/
npm run check        # Build + TypeScript check
```

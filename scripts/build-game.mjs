import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://games.overtimeworks.kr";
const GA4_ID = "G-QR36TX5W8Q";

const game = process.argv[2];
const sourceRepoDir = path.resolve(process.argv[3] || ".");

if (game !== "rattler" && game !== "tori") {
  console.error("Usage: node scripts/build-game.mjs <rattler|tori> <source-repo-dir>");
  process.exit(1);
}

const webDir = path.join(sourceRepoDir, "web");
if (!existsSync(path.join(webDir, "index.html"))) {
  throw new Error(`Missing web/index.html in ${sourceRepoDir}`);
}

const distDir = path.join(ROOT, `dist-${game}`);
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

function ga4Snippet(gameId) {
  const cfg = { cookie_domain: "auto", site_section: "games", game_id: gameId };
  return [
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA4_ID}"></script>`,
    `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA4_ID}',${JSON.stringify(cfg)});</script>`,
  ].join("\n");
}

function detectVersionDirs(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^v\d+$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function injectRattler(html) {
  const headParts = [
    `<link rel="canonical" href="${ORIGIN}/rattler/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="RATTLER — Overtimeworks Games">`,
    `<meta property="og:description" content="Rattle + WebGPU로 만든 레이트레이싱 전투기 액션 게임. 브라우저에서 바로 플레이하세요.">`,
    `<meta property="og:url" content="${ORIGIN}/rattler/">`,
    `<meta property="og:image" content="${ORIGIN}/assets/img/rattler-flight.jpg">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="icon" href="/assets/games-favicon.svg" type="image/svg+xml">`,
    `<style>.otw-hub-back{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(10,16,24,.62);color:#e6f0f8;text-decoration:none;font:600 12px/1.2 'IBM Plex Sans KR',system-ui,sans-serif;letter-spacing:.02em;backdrop-filter:blur(8px);transition:background .15s,border-color .15s}.otw-hub-back:hover{background:rgba(20,32,46,.88);border-color:rgba(255,255,255,.45)}</style>`,
  ];
  if (!html.includes(GA4_ID)) headParts.push(ga4Snippet("rattler"));

  let out = html.replace(/<\/head>/i, `${headParts.join("\n")}\n</head>`);
  if (!out.includes("otw-hub-back")) {
    const wrapped = out.replace(
      /(<section\s+id="title"[^>]*>)\s*(<h1>RATTLER<\/h1>)/i,
      '$1\n    <div><a class="otw-hub-back" href="/" tabindex="-1">← Overtimeworks Games</a>$2</div>',
    );
    out = wrapped !== out
      ? wrapped
      : out.replace(/(<section\s+id="title"[^>]*>)/i, '$1\n    <a class="otw-hub-back" href="/" tabindex="-1">← Overtimeworks Games</a>');
  }
  return out;
}

function injectTori(html) {
  const headParts = [
    `<link rel="canonical" href="${ORIGIN}/tori/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="Tori and the Dark Lighthouse (토리와 꺼진 등대) — Overtimeworks Games">`,
    `<meta property="og:description" content="Rattle + WebGPU로 만든 레이트레이싱 3D 스토리 어드벤처. 한국어·영어 지원, 17개 챕터.">`,
    `<meta property="og:url" content="${ORIGIN}/tori/">`,
    `<meta property="og:image" content="${ORIGIN}/assets/img/tori-title.jpg">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="icon" href="/assets/games-favicon.svg" type="image/svg+xml">`,
    `<style>.otw-hub-back{position:absolute;top:18px;left:18px;z-index:3;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:rgba(26,20,48,.72);border:1px solid rgba(255,243,218,.22);color:#fff3da;text-decoration:none;font:600 13px/1.2 'Fredoka','Gowun Dodum',system-ui,sans-serif;backdrop-filter:blur(8px);transition:background .15s,border-color .15s}.otw-hub-back:hover{background:rgba(42,32,74,.9);border-color:rgba(255,243,218,.48)}@media (max-width:600px){.otw-hub-back{top:14px;left:14px;padding:7px 11px;font-size:12px}}</style>`,
  ];
  if (!html.includes(GA4_ID)) headParts.push(ga4Snippet("tori"));

  let out = html.replace(/<\/head>/i, `${headParts.join("\n")}\n</head>`);
  if (!out.includes("otw-hub-back")) {
    out = out.replace(
      /(<section\s+id="title"[^>]*>)/i,
      '$1\n    <a class="otw-hub-back" href="/" tabindex="-1">← Overtimeworks Games</a>',
    );
  }
  return out;
}

const versions = detectVersionDirs(webDir);
const outSubdir = path.join(distDir, game);

cpSync(webDir, outSubdir, {
  recursive: true,
  filter: (src) => {
    if (game !== "rattler") return true;
    const base = path.basename(src);
    return base !== "frame.html" && base !== "view.html";
  },
});

if (game === "rattler" && existsSync(path.join(sourceRepoDir, "third_party"))) {
  cpSync(path.join(sourceRepoDir, "third_party"), path.join(outSubdir, "third_party"), {
    recursive: true,
  });
}

const rawHtml = readFileSync(path.join(webDir, "index.html"), "utf8");
writeFileSync(
  path.join(outSubdir, "index.html"),
  game === "rattler" ? injectRattler(rawHtml) : injectTori(rawHtml),
  "utf8",
);

const immutableRules = versions
  .map((v) => `/${game}/${v}/*\n  Cache-Control: public, max-age=31536000, immutable`)
  .join("\n\n");

writeFileSync(
  path.join(distDir, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

${immutableRules}
`,
  "utf8",
);

writeFileSync(
  path.join(distDir, "404.html"),
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>404 — Overtimeworks Games</title><meta name="robots" content="noindex"></head><body style="font-family:system-ui,sans-serif;text-align:center;padding:80px 20px;background:#0b0b0d;color:#f5f5f7"><h1>404</h1><p><a href="/${game}/" style="color:#fff">Back to ${game}</a> · <a href="/" style="color:#a1a1aa">Overtimeworks Games</a></p></body></html>\n`,
  "utf8",
);

console.log(`Built ${game} -> ${path.relative(ROOT, distDir)} (versions=[${versions.join(",")}], GA4=${GA4_ID})`);

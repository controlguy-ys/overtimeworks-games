import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPOS_ROOT = path.resolve(ROOT, "..");
const CACHE_DIR = path.join(ROOT, ".cache");
const DIST = path.join(ROOT, "dist");
const ORIGIN = "https://games.overtimeworks.kr";
const GA4_ID = "G-QR36TX5W8Q";
const FORCE_FETCH =
  process.argv.includes("--fetch") ||
  process.env.CI === "true" ||
  process.env.CI === "1" ||
  Boolean(process.env.WORKERS_CI);

function ensureGameRepo(name, repoUrl) {
  const sibling = path.join(REPOS_ROOT, name);
  if (!FORCE_FETCH && existsSync(path.join(sibling, "web", "index.html"))) {
    return sibling;
  }
  const dest = path.join(CACHE_DIR, name);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(CACHE_DIR, { recursive: true });
  console.log(`Cloning latest ${name} from ${repoUrl}...`);
  execFileSync("git", ["clone", "--depth", "1", "--branch", "main", repoUrl, dest], {
    stdio: "inherit",
  });
  if (!existsSync(path.join(dest, "web", "index.html"))) {
    throw new Error(`Cloned ${name} is missing web/index.html`);
  }
  return dest;
}

const RATTLE_ACE_DIR = ensureGameRepo("RattleAce", "https://github.com/controlguy-ys/RattleAce.git");
const RATTLE_TORI_DIR = ensureGameRepo("rattle-tori", "https://github.com/controlguy-ys/rattle-tori.git");

function detectVersionDirs(webDir) {
  return readdirSync(webDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^v\d+$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function utm(rawUrl, medium, content) {
  const u = new URL(rawUrl);
  u.searchParams.set("utm_source", "overtimeworks_games");
  u.searchParams.set("utm_medium", medium);
  u.searchParams.set("utm_campaign", "ecosystem_loop");
  if (content) u.searchParams.set("utm_content", content);
  return u.toString();
}

function ga4Snippet(extraConfig = {}) {
  const cfg = { cookie_domain: "auto", site_section: "games", ...extraConfig };
  return [
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA4_ID}"></script>`,
    `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA4_ID}',${JSON.stringify(cfg)});</script>`,
  ].join("\n");
}

function write(relPath, content) {
  const full = path.join(DIST, relPath);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, "utf8");
}

const FEATURED_GAMES = [
  {
    id: "rattler",
    slug: "/rattler/",
    repoUrl: "https://github.com/controlguy-ys/RattleAce",
    techBadge: "Rattle · WebGPU · WASM",
    sizeLabel: "8.1 MB · WebGPU",
    title: { ko: "RATTLER", en: "RATTLER" },
    subtitle: {
      ko: "Rattle 레이트레이싱 전투기 액션 게임",
      en: "Ray-Traced WebGPU Jet Fighter Action",
    },
    desc: {
      ko: "6자유도 비행역학, 적기 에이스 도그파이트, 함대·기지 타격, 미사일 추적 시점까지. 기체·조종석·구름·파도·지형 광선 커널을 모두 Rattle로 작성하고 WebAssembly와 WGSL로 컴파일했습니다.",
      en: "6DoF flight physics, enemy ace dogfights, fleet strikes, and missile-ride camera. Flight, combat, volumetric clouds, FFT sea, and terrain ray kernels are written in Rattle and compiled to WASM + WGSL.",
    },
    specs: {
      ko: ["임무 3종 + 자유 비행", "6DoF 공력·실속 시뮬레이션", "조종석 / 추적 / 미사일 시점", "키보드 · 마우스 · 게임패드 · 터치"],
      en: ["3 Missions + Free Flight", "6DoF Flight & Stall Physics", "Cockpit / Chase / Missile Cam", "Keyboard · Mouse · Gamepad · Touch"],
    },
    controls: {
      ko: "<strong>조작:</strong> WASD/방향키(피치·롤) · Q/E(러더) · Shift/Z(가감속) · Space/좌클릭(기총) · Enter/우클릭(미사일)",
      en: "<strong>Controls:</strong> WASD/Arrows (Pitch & Roll) · Q/E (Rudder) · Shift/Z (Throttle) · Space/LMB (Gun) · Enter/RMB (Missile)",
    },
    playLabel: { ko: "RATTLER 플레이 →", en: "Play RATTLER →" },
    sublinks: {
      ko: [{ label: "GitHub 소스 (RattleAce)", href: "https://github.com/controlguy-ys/RattleAce", target: "github_rattleace" }],
      en: [{ label: "GitHub Source (RattleAce)", href: "https://github.com/controlguy-ys/RattleAce", target: "github_rattleace" }],
    },
    shots: [
      { src: "/assets/img/rattler-flight.jpg", alt: { ko: "RATTLER 비행 및 구름 레이트레이싱 장면", en: "RATTLER ray-traced flight over sea and clouds" } },
      { src: "/assets/img/rattler-cockpit.jpg", alt: { ko: "RATTLER 조종석 내부 시점", en: "RATTLER cockpit view" } },
      { src: "/assets/img/rattler-missile.jpg", alt: { ko: "RATTLER 미사일 추적 시점", en: "RATTLER missile camera view" } },
      { src: "/assets/img/rattler-kill.jpg", alt: { ko: "RATTLER 공중전 격추 장면", en: "RATTLER dogfight takedown" } },
    ],
  },
  {
    id: "tori",
    slug: "/tori/",
    repoUrl: "https://github.com/controlguy-ys/rattle-tori",
    techBadge: "Rattle · WebGPU / CPU · KO/EN",
    sizeLabel: "17 Chapters · ~3h",
    title: { ko: "토리와 꺼진 등대", en: "Tori and the Dark Lighthouse" },
    subtitle: {
      ko: "Tori and the Dark Lighthouse · 레이트레이싱 3D 스토리 게임",
      en: "Ray-Traced 3D Story Adventure for Desktop & Mobile",
    },
    desc: {
      ko: "도토리 모자를 쓴 작은 배달 로봇 토리가 꺼진 등불에 빛을 나누며 17개 장을 여행합니다. 실시간 반사·굴절·간접광·구름바다를 WebGPU로 그리며, WebGPU가 없어도 CPU 렌더러와 모바일 포켓 모드를 지원합니다.",
      en: "A small delivery robot in an acorn cap travels across 17 chapters sharing light with dark lanterns. Real-time mirrors, glass, water, bounced light, and cloud seas on WebGPU—with CPU fallback and mobile Pocket mode.",
    },
    specs: {
      ko: ["17개 챕터 · 약 3시간 플레이", "한국어 / English 실시간 전환", "WebGPU + CPU(?classic) + 모바일(?pocket)", "실시간 오케스트라 사운드 · 포토 모드"],
      en: ["17 Chapters · ~3 Hours", "Live English / Korean Switch", "WebGPU + CPU (?classic) + Mobile (?pocket)", "Live Orchestra Audio · Photo Mode"],
    },
    controls: {
      ko: "<strong>조작:</strong> WASD(이동) · 마우스/방향키(시점) · Space(점프/활강) · E(빛 나누기) · F(파동) · R(레이트레이싱 비교)",
      en: "<strong>Controls:</strong> WASD (Move) · Mouse/Arrows (Look) · Space (Jump/Glide) · E (Share Light) · F (Pulse) · R (Toggle Ray Tracing)",
    },
    playLabel: { ko: "토리와 꺼진 등대 플레이 →", en: "Play Tori →" },
    sublinks: {
      ko: [
        { label: "모바일/경량 모드 (?pocket)", href: "/tori/?pocket", target: "tori_pocket", local: true },
        { label: "CPU 렌더러 (?classic)", href: "/tori/?classic", target: "tori_classic", local: true },
        { label: "GitHub 소스 (rattle-tori)", href: "https://github.com/controlguy-ys/rattle-tori", target: "github_rattletori" },
      ],
      en: [
        { label: "Pocket Edition (?pocket)", href: "/tori/?pocket", target: "tori_pocket", local: true },
        { label: "CPU Renderer (?classic)", href: "/tori/?classic", target: "tori_classic", local: true },
        { label: "GitHub Source (rattle-tori)", href: "https://github.com/controlguy-ys/rattle-tori", target: "github_rattletori" },
      ],
    },
    shots: [
      { src: "/assets/img/tori-title.jpg", alt: { ko: "토리와 꺼진 등대 타이틀 화면", en: "Tori and the Dark Lighthouse title screen" } },
      { src: "/assets/img/tori-forest.jpg", alt: { ko: "빛나는 숲 레이트레이싱 장면", en: "Glowing forest ray-traced scene" } },
      { src: "/assets/img/tori-village.jpg", alt: { ko: "버섯 마을 탐험 장면", en: "Mushroom village scene" } },
      { src: "/assets/img/tori-snow.jpg", alt: { ko: "설원 언덕 장면", en: "Snowy hills scene" } },
    ],
  },
];

const MORE_GAMES = [
  {
    id: "oddbout",
    kicker: "ODDBOUT HUB",
    title: { ko: "ODDBOUT 게임 허브", en: "ODDBOUT Games Hub" },
    desc: { ko: "브라우저에서 바로 즐기는 인디 웹게임 & 인터랙티브 실험실 모음.", en: "Collection of instant-play indie browser games and interactive experiments." },
    href: (lang) => utm(lang === "ko" ? "https://oddbout.com/" : "https://oddbout.com/home/en/", "catalog", "oddbout"),
    cta: { ko: "oddbout.com 열기 ↗", en: "Visit oddbout.com ↗" },
  },
  {
    id: "legendary_forge",
    kicker: "MERGE · RPG",
    title: { ko: "머지 대장간 · Legendary Forge", en: "Legendary Forge" },
    desc: { ko: "장비를 합성하고 전설 무기를 단조하는 브라우저 머지 대장간 게임.", en: "Browser merge-and-forge RPG where you craft and upgrade legendary gear." },
    href: () => utm("https://forge.oddbout.com/", "catalog", "legendary_forge"),
    cta: { ko: "forge.oddbout.com 플레이 ↗", en: "Play Legendary Forge ↗" },
  },
  {
    id: "pudding_escape",
    kicker: "WEB · IOS",
    title: { ko: "슈퍼 젤리: 푸딩 탈출", en: "Super Jelly: Pudding Escape" },
    desc: { ko: "탱글한 젤리 물리로 스테이지를 돌파하는 웹·iOS 아케이드 게임.", en: "Bouncy jelly physics arcade escape game on Web and iOS App Store." },
    href: () => utm("https://pudding.oddbout.com/", "catalog", "pudding_escape"),
    cta: { ko: "pudding.oddbout.com 플레이 ↗", en: "Play Pudding Escape ↗" },
  },
  {
    id: "nova_merge",
    kicker: "IOS APP STORE",
    title: { ko: "Nova Merge: Planet Puzzle", en: "Nova Merge: Planet Puzzle" },
    desc: { ko: "행성을 합쳐 더 큰 천체를 만들어 나가는 iOS 물리 머지 퍼즐.", en: "Physics planet-merging puzzle game published on the iOS App Store." },
    href: (lang) => lang === "ko"
      ? "https://apps.apple.com/kr/app/nova-merge-planet-puzzle/id6809883105"
      : "https://apps.apple.com/us/app/nova-merge-planet-puzzle/id6809883105",
    cta: { ko: "App Store 보기 ↗", en: "View on App Store ↗" },
  },
  {
    id: "super_jelly_merge",
    kicker: "WEB · IOS",
    title: { ko: "슈퍼 젤리 머지 (뭐지아이템)", en: "Super Jelly Merge" },
    desc: { ko: "웹과 iOS에서 모두 즐길 수 있는 ODDBOUT 대표 머지 퍼즐.", en: "ODDBOUT's signature jelly merge puzzle on Web and iOS." },
    href: () => utm("https://oddbout.com/games/merge/", "catalog", "super_jelly_merge"),
    cta: { ko: "웹에서 바로 플레이 ↗", en: "Play on Web ↗" },
  },
  {
    id: "app_store_dev",
    kicker: "DEVELOPER PROFILE",
    title: { ko: "App Store 전체 앱 & Slop Games", en: "App Store Profile & Slop Games" },
    desc: { ko: "장윤수(Yunsoo Jang) 개발자 프로필에 등록된 모든 iOS 게임과 앱을 확인하세요.", en: "Browse all iOS games and apps by Yunsoo Jang on the Apple App Store." },
    href: (lang) => lang === "ko"
      ? "https://apps.apple.com/kr/developer/yunsoo-jang/id6809883107"
      : "https://apps.apple.com/us/developer/yunsoo-jang/id6809883107",
    cta: { ko: "개발자 프로필 열기 ↗", en: "Open Developer Profile ↗" },
  },
];

function renderHub(lang) {
  const isKo = lang === "ko";
  const canonical = isKo ? `${ORIGIN}/` : `${ORIGIN}/en/`;
  const switchHref = isKo ? "/en/" : "/";
  const switchLabel = isKo ? "EN" : "KO";
  const title = isKo
    ? "Overtimeworks Games — 브라우저에서 바로 플레이하는 WebGPU 레이트레이싱 웹게임"
    : "Overtimeworks Games — Browser WebGPU Ray-Traced Games";
  const description = isKo
    ? "Rattle + WebGPU + WebAssembly로 만든 레이트레이싱 전투기 게임 RATTLER와 3D 스토리 어드벤처 토리와 꺼진 등대를 설치 없이 브라우저에서 바로 플레이하세요."
    : "Play RATTLER (ray-traced WebGPU jet fighter) and Tori and the Dark Lighthouse (17-chapter 3D ray-traced story adventure) directly in your browser.";

  const mainUrl = utm(isKo ? "https://overtimeworks.kr/" : "https://overtimeworks.kr/en/", "nav", "main");
  const techUrl = utm(isKo ? "https://tech.overtimeworks.kr/" : "https://tech.overtimeworks.kr/en/", "nav", "tech");
  const oddboutNav = utm(isKo ? "https://oddbout.com/" : "https://oddbout.com/home/en/", "nav", "oddbout");

  const gameCardsHtml = FEATURED_GAMES.map((g, idx) => {
    const firstShot = g.shots[0];
    const thumbs = g.shots.map((shot, sIdx) => `
      <button type="button" class="thumb-btn" aria-pressed="${sIdx === 0 ? "true" : "false"}"
        aria-label="${esc(shot.alt[lang])}" data-src="${shot.src}" data-alt="${esc(shot.alt[lang])}">
        <img src="${shot.src}" alt="" width="320" height="180" loading="${idx === 0 && sIdx === 0 ? "eager" : "lazy"}">
      </button>`).join("");

    const specs = g.specs[lang].map((s) => `<li>${esc(s)}</li>`).join("");
    const sublinks = g.sublinks[lang].map((sl) => {
      const attrs = sl.local
        ? `href="${sl.href}" data-track-group="play" data-track-target="${sl.target}"`
        : `href="${sl.href}" target="_blank" rel="noopener noreferrer" data-track-group="social" data-track-target="${sl.target}"`;
      return `<a ${attrs}>${esc(sl.label)}</a>`;
    }).join("");

    return `
      <article class="game-card" data-gallery id="game-${g.id}">
        <div class="game-media">
          <a class="game-stage" href="${g.slug}" data-track-group="play" data-track-target="${g.id}" aria-label="${esc(g.playLabel[lang])}">
            <img data-gallery-main src="${firstShot.src}" alt="${esc(firstShot.alt[lang])}" width="1280" height="720" loading="eager">
            <span class="game-route-pill">games.overtimeworks.kr${g.slug}</span>
          </a>
          <div class="game-thumbs" role="group" aria-label="${esc(g.title[lang])} screenshots">${thumbs}</div>
        </div>
        <div class="game-body">
          <div class="game-meta-row">
            <span class="game-tag">${esc(g.techBadge)}</span>
            <span>${esc(g.sizeLabel)}</span>
          </div>
          <div class="game-title-block">
            <h3>${esc(g.title[lang])}</h3>
            <p class="game-subtitle">${esc(g.subtitle[lang])}</p>
          </div>
          <p class="game-desc">${esc(g.desc[lang])}</p>
          <ul class="spec-list">${specs}</ul>
          <div class="game-controls">${g.controls[lang]}</div>
          <div class="game-actions">
            <a class="btn btn-primary" href="${g.slug}" data-track-group="play" data-track-target="${g.id}">${esc(g.playLabel[lang])}</a>
          </div>
          <div class="game-sublinks">${sublinks}</div>
        </div>
      </article>`;
  }).join("\n");

  const catalogHtml = MORE_GAMES.map((item) => `
    <a class="catalog-card" href="${esc(item.href(lang))}" target="_blank" rel="noopener noreferrer" data-track-group="games" data-track-target="${item.id}">
      <span class="catalog-kicker">${esc(item.kicker)}</span>
      <h3>${esc(item.title[lang])}</h3>
      <p>${esc(item.desc[lang])}</p>
      <span class="catalog-link">${esc(item.cta[lang])}</span>
    </a>`).join("\n");

  const ecoLinks = [
    { label: "Overtimeworks", href: utm(isKo ? "https://overtimeworks.kr/" : "https://overtimeworks.kr/en/", "footer", "main"), group: "ecosystem", target: "main" },
    { label: "Oddbout Studio", href: utm(isKo ? "https://overtimeworks.kr/OddboutStudio/" : "https://overtimeworks.kr/en/OddboutStudio/", "footer", "oddbout_studio"), group: "ecosystem", target: "oddbout_studio" },
    { label: "Oddbout Study", href: utm(isKo ? "https://overtimeworks.kr/OddboutStudy/" : "https://overtimeworks.kr/en/OddboutStudy/", "footer", "oddbout_study"), group: "ecosystem", target: "oddbout_study" },
    { label: "Tech", href: utm(isKo ? "https://tech.overtimeworks.kr/" : "https://tech.overtimeworks.kr/en/", "footer", "tech"), group: "ecosystem", target: "tech" },
    { label: "Lab", href: utm(isKo ? "https://lab.overtimeworks.kr/" : "https://lab.overtimeworks.kr/en/", "footer", "lab"), group: "ecosystem", target: "lab" },
    { label: "Mio", href: utm(isKo ? "https://mio.overtimeworks.kr/" : "https://mio.overtimeworks.kr/en/", "footer", "mio"), group: "ecosystem", target: "mio" },
    { label: "ODDBOUT", href: utm(isKo ? "https://oddbout.com/" : "https://oddbout.com/home/en/", "footer", "oddbout"), group: "games", target: "oddbout" },
    { label: "Slop Games", href: utm(isKo ? "https://slop-games.com/" : "https://slop-games.com/en", "footer", "slop_games"), group: "games", target: "slop_games" },
    { label: "itch.io", href: "https://oddbout.itch.io/", group: "games", target: "itchio" },
    { label: "X @ysChangAI", href: "https://x.com/ysChangAI", group: "social", target: "x_yschangai" },
    { label: "X @yoooonion", href: "https://x.com/yoooonion", group: "social", target: "x_yoooonion" },
    { label: "YouTube", href: "https://www.youtube.com/@oddbout", group: "social", target: "youtube" },
    { label: "GitHub", href: "https://github.com/controlguy-ys", group: "social", target: "github" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://overtimeworks.kr/#organization",
        name: "Overtimeworks",
        url: "https://overtimeworks.kr/",
        sameAs: [
          "https://games.overtimeworks.kr/",
          "https://tech.overtimeworks.kr/",
          "https://lab.overtimeworks.kr/",
          "https://mio.overtimeworks.kr/",
          "https://oddbout.com/",
          "https://x.com/ysChangAI",
          "https://x.com/yoooonion",
          "https://github.com/controlguy-ys",
          "https://apps.apple.com/kr/developer/yunsoo-jang/id6809883107",
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: isKo ? "ko-KR" : "en-US",
        isPartOf: { "@id": "https://overtimeworks.kr/#organization" },
      },
      {
        "@type": "VideoGame",
        name: "RATTLER",
        url: `${ORIGIN}/rattler/`,
        genre: ["Flight simulation", "Action"],
        gamePlatform: "Web Browser (WebGPU, WebAssembly)",
        applicationCategory: "Game",
        image: `${ORIGIN}/assets/img/rattler-flight.jpg`,
        author: { "@id": "https://overtimeworks.kr/#organization" },
      },
      {
        "@type": "VideoGame",
        name: "Tori and the Dark Lighthouse",
        alternateName: "토리와 꺼진 등대",
        url: `${ORIGIN}/tori/`,
        genre: ["Adventure", "3D Platformer"],
        gamePlatform: "Web Browser (WebGPU, WebAssembly)",
        applicationCategory: "Game",
        image: `${ORIGIN}/assets/img/tori-title.jpg`,
        author: { "@id": "https://overtimeworks.kr/#organization" },
      },
    ],
  };

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#0b0b0d">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="ko" href="${ORIGIN}/">
  <link rel="alternate" hreflang="en" href="${ORIGIN}/en/">
  <link rel="alternate" hreflang="x-default" href="${ORIGIN}/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Overtimeworks Games">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ORIGIN}/assets/img/rattler-flight.jpg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="720">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${ORIGIN}/assets/img/rattler-flight.jpg">
  <link rel="icon" href="/assets/games-favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/games.css">
  <noscript><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"></noscript>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  ${ga4Snippet()}
</head>
<body>
  <a class="skip" href="#main">${isKo ? "본문으로 건너뛰기" : "Skip to content"}</a>

  <header class="site-header">
    <div class="wrap header-inner">
      <div class="brand-group">
        <a class="brand-parent" href="${esc(mainUrl)}" target="_blank" rel="noopener noreferrer" data-track-group="ecosystem" data-track-target="main">Overtimeworks</a>
        <span class="brand-sep" aria-hidden="true">/</span>
        <a class="brand-current" href="${isKo ? "/" : "/en/"}" aria-current="page"><span class="brand-dot" aria-hidden="true"></span><span>Games</span></a>
      </div>
      <nav class="header-nav" aria-label="${isKo ? "주요 메뉴" : "Primary navigation"}">
        <a href="#featured">${isKo ? "WebGPU 게임" : "WebGPU Games"}</a>
        <a href="#architecture">${isKo ? "구현 기술" : "Tech Stack"}</a>
        <a href="#catalog">ODDBOUT</a>
        <a href="${esc(techUrl)}" target="_blank" rel="noopener noreferrer" data-track-group="ecosystem" data-track-target="tech">Tech ↗</a>
        <a href="${esc(oddboutNav)}" target="_blank" rel="noopener noreferrer" data-track-group="games" data-track-target="oddbout">ODDBOUT ↗</a>
      </nav>
      <div class="header-actions">
        <a class="chip-btn" href="${switchHref}" aria-label="${isKo ? "Switch to English" : "한국어로 전환"}">${switchLabel}</a>
        <button class="chip-btn" id="theme-toggle" type="button" aria-pressed="false">${isKo ? "다크" : "Dark"}</button>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="hero">
      <div class="wrap">
        <div class="hero-kicker">
          <span>OVERTIMEWORKS · RATTLE + WEBGPU</span>
          <span class="gpu-badge" id="webgpu-badge">${isKo ? "WebGPU 확인 중…" : "Checking WebGPU…"}</span>
        </div>
        <h1>${isKo
          ? '설치 없이 브라우저에서 도는<br><span class="muted">레이트레이싱 웹게임.</span>'
          : 'Ray-traced 3D games,<br><span class="muted">running directly in your browser.</span>'}</h1>
        <p class="hero-lead">${isKo
          ? "비행역학·전투·3D 세계·광선 추적 커널까지 Rattle 소스에서 WebAssembly와 WebGPU(WGSL)로 직접 컴파일한 최신 웹게임 2종을 Cloudflare 엣지에서 바로 플레이할 수 있습니다."
          : "Two ray-traced games compiled from Rattle source directly to WebAssembly and WebGPU (WGSL), served globally from Cloudflare's edge with zero install."}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="/rattler/" data-track-group="play" data-track-target="rattler">${isKo ? "RATTLER 플레이 →" : "Play RATTLER →"}</a>
          <a class="btn btn-secondary" href="/tori/" data-track-group="play" data-track-target="tori">${isKo ? "토리와 꺼진 등대 플레이 →" : "Play Tori and the Dark Lighthouse →"}</a>
        </div>
      </div>
    </section>

    <section class="section" id="featured" aria-labelledby="featured-title">
      <div class="wrap">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">PLAYABLE NOW · WEBGPU + WASM</span>
            <h2 id="featured-title">${isKo ? "최신 Rattle 레이트레이싱 웹게임" : "Featured Rattle Ray-Traced Games"}</h2>
          </div>
          <p class="section-sub">${isKo ? "썸네일을 클릭해 실제 인게임 광선 추적 스크린샷을 미리 볼 수 있습니다." : "Click thumbnails below each stage to preview live ray-traced frames."}</p>
        </div>
        <div class="games-grid">
          ${gameCardsHtml}
        </div>
      </div>
    </section>

    <section class="section section-alt" id="architecture" aria-labelledby="arch-title">
      <div class="wrap">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">CUSTOM COMPILER PIPELINE</span>
            <h2 id="arch-title">${isKo ? "하나의 Rattle 소스에서 CPU와 GPU로" : "One Rattle Source to CPU & GPU"}</h2>
          </div>
          <p class="section-sub">${isKo ? "게임 엔진이나 외부 3D 라이브러리 없이 직접 만든 IR → WASM / WGSL 번역기로 빌드했습니다." : "Built without external 3D engines using custom IR-to-WASM and IR-to-WGSL translators."}</p>
        </div>
        <div class="arch-grid">
          <article class="arch-card">
            <span class="arch-num">01 · IR → WASM</span>
            <h3>${isKo ? "WebAssembly 게임·물리 코어" : "WebAssembly Simulation Core"}</h3>
            <p>${isKo ? "6DoF 공력·적기 AI·BVH 공간 트리·17개 챕터 스토리를 결정론적 WebAssembly로 실행합니다." : "Runs 6DoF aerodynamics, AI, BVH acceleration trees, and 17 story chapters in lean WebAssembly."}</p>
          </article>
          <article class="arch-card">
            <span class="arch-num">02 · IR → WGSL</span>
            <h3>${isKo ? "실시간 WebGPU 광선 추적" : "Live WebGPU Path & Ray Kernels"}</h3>
            <p>${isKo ? "그림자, 간접광, 거울·물 반사, 볼류메트릭 구름, 노이즈 제거, 블룸까지 전 패스를 WGSL 커널로 처리합니다." : "Traces shadows, bounced light, mirrors, water, volumetric clouds, denoising, and bloom in WGSL."}</p>
          </article>
          <article class="arch-card">
            <span class="arch-num">03 · CLOUDFLARE EDGE</span>
            <h3>${isKo ? "버전 고정 불변 캐시 배포" : "Immutable Edge Asset Delivery"}</h3>
            <p>${isKo ? "WASM·WGSL 커널·오케스트라 오디오를 버전 폴더(v4/v18) 불변 캐시로 제공해 재방문 시 즉시 기동합니다." : "Serves WASM, WGSL kernels, and orchestra audio with immutable versioned caching for instant reloads."}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="catalog" aria-labelledby="catalog-title">
      <div class="wrap">
        <div class="section-head">
          <div>
            <span class="section-eyebrow">ODDBOUT · APP STORE · MORE GAMES</span>
            <h2 id="catalog-title">${isKo ? "더 많은 게임 & ODDBOUT 라인업" : "More Games by ODDBOUT & Yunsoo Jang"}</h2>
          </div>
          <p class="section-sub">${isKo ? "머지 게임, 아케이드, iOS App Store 출시작까지 모두 이어집니다." : "Explore merge RPGs, arcade browser games, and iOS App Store releases."}</p>
        </div>
        <div class="catalog-grid">
          ${catalogHtml}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-top">
        <span class="footer-brand">Overtimeworks · Games</span>
        <nav class="footer-links" aria-label="${isKo ? "게임 바로가기" : "Game quick links"}">
          <a href="/rattler/" data-track-group="play" data-track-target="rattler">RATTLER</a>
          <a href="/tori/" data-track-group="play" data-track-target="tori">${isKo ? "토리와 꺼진 등대" : "Tori and the Dark Lighthouse"}</a>
          <a href="/llms.txt">llms.txt</a>
          <a href="mailto:contact@overtimeworks.kr">contact@overtimeworks.kr</a>
        </nav>
      </div>
      <nav class="footer-eco" aria-label="${isKo ? "Overtimeworks 생태계 및 채널" : "Overtimeworks ecosystem and channels"}">
        <span class="footer-eco-label">${isKo ? "생태계 & 채널" : "Ecosystem & Channels"}</span>
        ${ecoLinks.map((e) => `<a href="${esc(e.href)}" target="_blank" rel="noopener noreferrer" data-track-group="${e.group}" data-track-target="${e.target}">${esc(e.label)}</a>`).join("")}
      </nav>
      <div class="footer-meta">
        <span>© 2026 Overtimeworks (오버타임웍스)</span>
        <span>${isKo ? "대표 장윤수" : "Founder: Yunsoo Jang"}</span>
        <span>games.overtimeworks.kr</span>
      </div>
    </div>
  </footer>
  <script src="/assets/js/games.js" defer></script>
</body>
</html>
`;
}

function renderNotFound() {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>404 — Overtimeworks Games</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/assets/games-favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/games.css">
  ${ga4Snippet()}
</head>
<body>
  <main class="wrap notfound">
    <h1>404</h1>
    <p>페이지를 찾을 수 없습니다. · Page not found.</p>
    <div class="hero-actions" style="justify-content:center">
      <a class="btn btn-primary" href="/">Overtimeworks Games</a>
      <a class="btn btn-secondary" href="/rattler/">RATTLER</a>
      <a class="btn btn-secondary" href="/tori/">Tori</a>
    </div>
  </main>
</body>
</html>
`;
}

function injectIntoRattlerHtml(html) {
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
  if (!html.includes(GA4_ID)) headParts.push(ga4Snippet({ game_id: "rattler" }));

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

function injectIntoToriHtml(html) {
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
  if (!html.includes(GA4_ID)) headParts.push(ga4Snippet({ game_id: "tori" }));

  let out = html.replace(/<\/head>/i, `${headParts.join("\n")}\n</head>`);
  if (!out.includes("otw-hub-back")) {
    out = out.replace(
      /(<section\s+id="title"[^>]*>)/i,
      '$1\n    <a class="otw-hub-back" href="/" tabindex="-1">← Overtimeworks Games</a>',
    );
  }
  return out;
}

// 1. Clean dist/
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

// 2. Copy hub static assets + real game screenshots
cpSync(path.join(ROOT, "public"), DIST, { recursive: true });
mkdirSync(path.join(DIST, "assets/img"), { recursive: true });
for (const name of ["flight", "cockpit", "missile", "kill"]) {
  const src = path.join(RATTLE_ACE_DIR, "docs", `${name}.jpg`);
  if (existsSync(src)) cpSync(src, path.join(DIST, "assets/img", `rattler-${name}.jpg`));
}
for (const name of ["title", "forest", "village", "snow"]) {
  const src = path.join(RATTLE_TORI_DIR, "docs/img", `${name}.jpg`);
  if (existsSync(src)) cpSync(src, path.join(DIST, "assets/img", `tori-${name}.jpg`));
}

// 3. Package RATTLER -> dist/rattler/ (web/ excluding dev frame.html & view.html + third_party/)
const rattlerVersions = detectVersionDirs(path.join(RATTLE_ACE_DIR, "web"));
cpSync(path.join(RATTLE_ACE_DIR, "web"), path.join(DIST, "rattler"), {
  recursive: true,
  filter: (src) => {
    const base = path.basename(src);
    return base !== "frame.html" && base !== "view.html";
  },
});
if (existsSync(path.join(RATTLE_ACE_DIR, "third_party"))) {
  cpSync(path.join(RATTLE_ACE_DIR, "third_party"), path.join(DIST, "rattler/third_party"), {
    recursive: true,
  });
}
write(
  "rattler/index.html",
  injectIntoRattlerHtml(readFileSync(path.join(RATTLE_ACE_DIR, "web/index.html"), "utf8")),
);

// 4. Package Tori and the Dark Lighthouse -> dist/tori/
const toriVersions = detectVersionDirs(path.join(RATTLE_TORI_DIR, "web"));
cpSync(path.join(RATTLE_TORI_DIR, "web"), path.join(DIST, "tori"), { recursive: true });
write(
  "tori/index.html",
  injectIntoToriHtml(readFileSync(path.join(RATTLE_TORI_DIR, "web/index.html"), "utf8")),
);

// 5. Render hub pages, 404, SEO, llms.txt, _headers
write("index.html", renderHub("ko"));
write("en/index.html", renderHub("en"));
write("404.html", renderNotFound());

write(
  "robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`,
);

const today = new Date().toISOString().slice(0, 10);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url><loc>${ORIGIN}/</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="ko" href="${ORIGIN}/"/><xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/en/"/><xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/"/></url>
  <url><loc>${ORIGIN}/en/</loc><lastmod>${today}</lastmod><xhtml:link rel="alternate" hreflang="ko" href="${ORIGIN}/"/><xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/en/"/><xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/"/></url>
  <url><loc>${ORIGIN}/rattler/</loc><lastmod>${today}</lastmod></url>
  <url><loc>${ORIGIN}/tori/</loc><lastmod>${today}</lastmod></url>
</urlset>
`,
);

write(
  "llms.txt",
  `# Overtimeworks Games (games.overtimeworks.kr)

> Browser-playable WebGPU ray-traced games built with Rattle, WebAssembly, and WGSL by Overtimeworks (Yunsoo Jang), hosted on Cloudflare Workers.

## Playable Games
- RATTLER (Ray-Traced Jet Fighter Action): ${ORIGIN}/rattler/ (Source: https://github.com/controlguy-ys/RattleAce)
- Tori and the Dark Lighthouse / 토리와 꺼진 등대 (Ray-Traced 3D Story Adventure, 17 Chapters, KO/EN): ${ORIGIN}/tori/ (Pocket: ${ORIGIN}/tori/?pocket, CPU Classic: ${ORIGIN}/tori/?classic, Source: https://github.com/controlguy-ys/rattle-tori)

## Hubs
- Korean Hub: ${ORIGIN}/
- English Hub: ${ORIGIN}/en/

## Overtimeworks & ODDBOUT Ecosystem
- Overtimeworks Main Hub: https://overtimeworks.kr/ (EN: https://overtimeworks.kr/en/)
- Overtimeworks Tech (Engineering Blog & R&D Archive): https://tech.overtimeworks.kr/ (EN: https://tech.overtimeworks.kr/en/)
- Overtimeworks Lab (Hardware R&D): https://lab.overtimeworks.kr/
- Mio (7-Language Assistant Portal): https://mio.overtimeworks.kr/
- ODDBOUT Hub: https://oddbout.com/ | Legendary Forge: https://forge.oddbout.com/ | Pudding Escape: https://pudding.oddbout.com/ | Nova Merge: https://apps.apple.com/kr/app/nova-merge-planet-puzzle/id6809883105
- App Store Developer Profile: https://apps.apple.com/kr/developer/yunsoo-jang/id6809883107
- X: https://x.com/ysChangAI | https://x.com/yoooonion
- GitHub: https://github.com/controlguy-ys
`,
);

const immutableRules = [
  ...rattlerVersions.map((v) => `/rattler/${v}/*\n  Cache-Control: public, max-age=31536000, immutable`),
  ...toriVersions.map((v) => `/tori/${v}/*\n  Cache-Control: public, max-age=31536000, immutable`),
].join("\n\n");

write(
  "_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

${immutableRules}

/assets/*
  Cache-Control: public, max-age=604800
`,
);

console.log(
  `Built games.overtimeworks.kr -> dist/ (Hub KO/EN + /rattler/[${rattlerVersions.join(",")}] + /tori/[${toriVersions.join(",")}], GA4=${GA4_ID})`,
);


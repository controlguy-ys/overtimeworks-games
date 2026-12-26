(() => {
  const root = document.documentElement;
  const lang = root.lang === "en" ? "en" : "ko";

  // 1. Theme toggle
  const THEME_KEY = "otw_games_theme";
  const themeBtn = document.getElementById("theme-toggle");
  const getPreferredTheme = () => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch {}
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
      themeBtn.textContent = theme === "dark" ? (lang === "en" ? "Light" : "라이트") : (lang === "en" ? "Dark" : "다크");
    }
  };

  applyTheme(getPreferredTheme());
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      applyTheme(next);
    });
  }

  // 2. WebGPU capability badge
  const gpuBadge = document.getElementById("webgpu-badge");
  if (gpuBadge) {
    const hasGpu = typeof navigator !== "undefined" && "gpu" in navigator;
    if (hasGpu) {
      gpuBadge.classList.add("is-ready");
      gpuBadge.textContent = lang === "en" ? "WebGPU Ready" : "WebGPU 지원 브라우저";
    } else {
      gpuBadge.classList.add("is-fallback");
      gpuBadge.textContent = lang === "en" ? "WebGPU Unavailable (Tori CPU fallback ready)" : "WebGPU 미감지 (토리는 CPU 모드 지원)";
    }
  }

  // 3. Screenshot gallery switcher per game card
  document.querySelectorAll("[data-gallery]").forEach((card) => {
    const mainImg = card.querySelector("[data-gallery-main]");
    const buttons = card.querySelectorAll(".thumb-btn");
    if (!mainImg || !buttons.length) return;
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.dataset.src;
        const alt = btn.dataset.alt || "";
        if (src) mainImg.src = src;
        if (alt) mainImg.alt = alt;
        buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
      });
    });
  });

  // 4. Unified GA4 event tracking (ecosystem_click & game_launch)
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest("a[data-track-group]");
    if (!link || typeof window.gtag !== "function") return;
    const group = link.dataset.trackGroup || "";
    const target = link.dataset.trackTarget || "";
    const payload = {
      site_section: "games",
      page_lang: lang,
      page_path: location.pathname,
      link_group: group,
      link_target: target,
      link_url: link.getAttribute("href") || "",
      cta_label: (link.textContent || "").trim(),
    };
    window.gtag("event", group === "play" ? "game_launch" : "ecosystem_click", payload);
  });

  // 5. Async non-blocking webfont load
  const loadFonts = () => {
    const href = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
    if (document.querySelector(`link[href="${href}"]`)) return;
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  };
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadFonts, { timeout: 2500 });
  } else {
    setTimeout(loadFonts, 120);
  }
})();

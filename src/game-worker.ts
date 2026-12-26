/**
 * Minimal Cloudflare Worker entrypoint for individual game subpath Workers
 * (`overtimeworks-game-rattler` on `/rattler*`, `overtimeworks-game-tori` on `/tori*`).
 * Static game assets (WASM, WGSL JSON, audio, HTML) are served directly from
 * Cloudflare Workers Static Assets with zero Worker CPU invocations.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

interface GameEnv {
  ASSETS: Fetcher;
  GAME_SLUG?: string;
}

export default {
  async fetch(request: Request, env: GameEnv): Promise<Response> {
    const url = new URL(request.url);
    const slug = env.GAME_SLUG || "rattler";

    if (url.pathname === "/" || url.pathname === "") {
      return Response.redirect(new URL(`/${slug}/`, url.origin).toString(), 302);
    }

    if (url.pathname === `/${slug}/health`) {
      return Response.json(
        { ok: true, game: slug, host: url.hostname, timestamp: new Date().toISOString() },
        { status: 200, headers: { ...SECURITY_HEADERS, "Cache-Control": "no-store" } },
      );
    }

    return env.ASSETS.fetch(request);
  },
};

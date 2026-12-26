/**
 * Cloudflare Worker entrypoint for games.overtimeworks.kr.
 * Serves the Overtimeworks WebGPU Games Hub (`/`, `/en/`), RATTLER (`/rattler/`),
 * and Tori and the Dark Lighthouse (`/tori/`) directly from Workers Static Assets,
 * while handling `/api/*` health diagnostics with structured logging.
 */
const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const requestId = crypto.randomUUID();

    if (url.pathname === "/api/health") {
      console.log(
        JSON.stringify({
          level: "info",
          message: "health_check",
          requestId,
          method: request.method,
          path: url.pathname,
        }),
      );
      return Response.json(
        {
          ok: true,
          service: "overtimeworks-games",
          host: url.hostname,
          games: ["rattler", "tori"],
          timestamp: new Date().toISOString(),
        },
        {
          status: 200,
          headers: {
            ...SECURITY_HEADERS,
            "Cache-Control": "no-store",
          },
        },
      );
    }

    if (url.pathname.startsWith("/api/")) {
      console.log(
        JSON.stringify({
          level: "warn",
          message: "api_not_found",
          requestId,
          method: request.method,
          path: url.pathname,
        }),
      );
      return Response.json(
        { ok: false, error: "Not Found" },
        { status: 404, headers: SECURITY_HEADERS },
      );
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

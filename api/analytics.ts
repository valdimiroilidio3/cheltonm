import {
  auditLog,
  bodyTooLarge,
  clampTimestamp,
  clean,
  fetchWithTimeout,
  hashedClient,
  isProduction,
  jsonError,
  rateLimit,
  safeExternalUrl,
  safeNumber,
  safePath,
  safeSessionId,
  sameOrigin,
  setCors,
} from "./_security";

const ALLOWED_EVENTS = new Set([
  "pageview", "project_view", "cta_click", "link_click", "lead_created",
  "navigation_ttfb", "navigation_dom_content_loaded", "navigation_load",
  "web_vital_fcp", "web_vital_lcp", "web_vital_cls", "web_vital_inp",
  "runtime_error", "unhandled_rejection",
]);

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const originAllowed = setCors(req, res);
  if (!originAllowed || !sameOrigin(req)) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return jsonError(res, 405, "Método não permitido");

  const quota = rateLimit(req, "analytics", 120);
  res.setHeader("X-RateLimit-Remaining", String(quota.remaining));
  if (!quota.allowed) return jsonError(res, 429, "Limite de eventos atingido");

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (bodyTooLarge(body, 16_384)) return jsonError(res, 413, "Evento demasiado grande");

    const name = clean(body.name, 64);
    if (!ALLOWED_EVENTS.has(name)) return jsonError(res, 400, "Evento inválido");

    const path = safePath(body.path);
    if (path.startsWith("/adminchelton")) return res.status(204).end();

    const event = {
      id: crypto.randomUUID(),
      name,
      path,
      label: clean(body.label, 120),
      value: safeNumber(body.value),
      unit: clean(body.unit, 16),
      sessionId: safeSessionId(body.sessionId),
      timestamp: clampTimestamp(body.timestamp),
      viewport: clean(body.viewport, 32),
      connection: clean(body.connection, 20),
      userAgent: clean(req.headers?.["user-agent"], 180),
    };

    const storageUrl = safeExternalUrl(process.env.ANALYTICS_STORAGE_WEBHOOK_URL, {
      allowHttp: !isProduction(),
    });
    if (process.env.ANALYTICS_STORAGE_WEBHOOK_URL && !storageUrl) {
      auditLog("analytics_storage_invalid", { client: hashedClient(req) });
      return jsonError(res, 503, "Analytics indisponível");
    }

    if (storageUrl) {
      const stored = await fetchWithTimeout(
        storageUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Analytics-Event": name },
          body: JSON.stringify(event),
        },
        8000,
      );
      if (!stored.ok) return jsonError(res, 503, "Analytics indisponível");
    }

    return res.status(204).end();
  } catch (error) {
    console.error("analytics_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível registar o evento");
  }
}

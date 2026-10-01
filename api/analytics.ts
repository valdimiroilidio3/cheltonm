import { clean, jsonError, rateLimit, sameOrigin, setCors } from "./_security";

const ALLOWED_EVENTS = new Set([
  "pageview", "project_view", "cta_click", "link_click", "lead_created",
  "navigation_ttfb", "navigation_dom_content_loaded", "navigation_load",
  "web_vital_fcp", "web_vital_lcp", "web_vital_cls", "web_vital_inp",
  "runtime_error", "unhandled_rejection",
]);

export default async function handler(req: any, res: any) {
  const originAllowed = setCors(req, res);
  if (!originAllowed || !sameOrigin(req)) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return jsonError(res, 405, "Método não permitido");

  const quota = rateLimit(req, "analytics", 120);
  if (!quota.allowed) return jsonError(res, 429, "Limite de eventos atingido");

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = clean(body.name, 64);
    if (!ALLOWED_EVENTS.has(name)) return jsonError(res, 400, "Evento inválido");

    const event = {
      id: crypto.randomUUID(),
      name,
      path: clean(body.path, 180),
      label: clean(body.label, 120),
      value: typeof body.value === "number" && Number.isFinite(body.value) ? Math.round(body.value * 100) / 100 : undefined,
      unit: clean(body.unit, 16),
      sessionId: clean(body.sessionId, 80),
      timestamp: typeof body.timestamp === "number" ? body.timestamp : Date.now(),
      viewport: clean(body.viewport, 32),
      connection: clean(body.connection, 20),
      userAgent: clean(req.headers?.["user-agent"], 180),
    };

    const storageUrl = process.env.ANALYTICS_STORAGE_WEBHOOK_URL;
    if (storageUrl) {
      const parsed = new URL(storageUrl);
      if (!["https:", "http:"].includes(parsed.protocol)) return jsonError(res, 500, "Storage inválido");
      const stored = await fetch(parsed, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Analytics-Event": name },
        body: JSON.stringify(event),
      });
      if (!stored.ok) return jsonError(res, 503, "Analytics indisponível");
    }

    return res.status(204).end();
  } catch (error) {
    console.error("analytics_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível registar o evento");
  }
}

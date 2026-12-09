import {
  auditLog,
  bodyTooLarge,
  checkAdminKey,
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
} from "./_security.js";
import { hasDatabase, persistEvent, queryTraffic } from "./_db.js";

const ALLOWED_EVENTS = new Set([
  "pageview", "project_view", "cta_click", "link_click", "lead_created",
  "navigation_ttfb", "navigation_dom_content_loaded", "navigation_load",
  "web_vital_fcp", "web_vital_lcp", "web_vital_cls", "web_vital_inp",
  "runtime_error", "unhandled_rejection",
]);

function header(req: any, name: string) {
  const value = req?.headers?.[name.toLowerCase()] ?? req?.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

/** Referrer guardado como hostname, nunca com caminho nem query string. */
function cleanReferrer(value: unknown) {
  const raw = clean(value, 240);
  if (!raw || raw === "direto") return "direto";
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    return clean(url.hostname.replace(/^www\./i, ""), 120) || "direto";
  } catch {
    return "direto";
  }
}

/** País fornecido pela Vercel (sem guardar IP). */
function cleanCountry(req: any) {
  const raw = clean(header(req, "x-vercel-ip-country"), 8).toUpperCase();
  return /^[A-Z]{2}$/.test(raw) ? raw : "";
}

function deviceFromViewport(viewport: string) {
  const width = Number(viewport.split("x")[0]);
  if (!Number.isFinite(width) || width <= 0) return "desconhecido";
  return width < 768 ? "mobile" : "desktop";
}

function daysFromQuery(req: any) {
  const raw = req?.query?.days;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number.parseInt(String(value ?? "7"), 10);
  return Number.isFinite(parsed) ? Math.min(90, Math.max(1, parsed)) : 7;
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  /* ------------------------------------------------------------------ */
  /* GET: relatório agregado, apenas com a chave de administração.       */
  /* ------------------------------------------------------------------ */
  if (req.method === "GET") {
    const originAllowed = setCors(req, res);
    if (!originAllowed) return jsonError(res, 403, "Origem não autorizada");

    const key = checkAdminKey(req);
    if (!key.configured) return jsonError(res, 503, "Servidor sem chave de administração");
    if (!key.ok) {
      auditLog("traffic_unauthorized", { client: hashedClient(req) });
      return jsonError(res, 401, "Chave inválida");
    }

    const quota = rateLimit(req, "traffic-read", 60);
    if (!quota.allowed) return jsonError(res, 429, "Demasiados pedidos");

    const days = daysFromQuery(req);
    if (!hasDatabase()) {
      return res.status(200).json({ ok: true, source: "none", days });
    }

    try {
      const report = await queryTraffic(days);
      return res.status(200).json({ ok: true, ...report });
    } catch (error) {
      console.error("traffic_query_failed", error instanceof Error ? error.name : "unknown_error");
      auditLog("traffic_query_failed", { client: hashedClient(req) });
      return jsonError(res, 502, "Não foi possível ler o tráfego");
    }
  }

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
      value: safeNumber(body.value) ?? null,
      unit: clean(body.unit, 16),
      sessionId: safeSessionId(body.sessionId),
      timestamp: clampTimestamp(body.timestamp),
      viewport: clean(body.viewport, 32),
      connection: clean(body.connection, 20),
      userAgent: clean(req.headers?.["user-agent"], 180),
      referrer: cleanReferrer(body.referrer),
      country: cleanCountry(req),
      device: deviceFromViewport(clean(body.viewport, 32)),
    };

    /* Neon/Postgres é a fonte principal. O webhook externo continua a
       funcionar como alternativa para quem não configura DATABASE_URL. */
    if (hasDatabase()) {
      try {
        await persistEvent(event);
      } catch (error) {
        console.error("analytics_persist_failed", error instanceof Error ? error.name : "unknown_error");
        auditLog("analytics_persist_failed", { client: hashedClient(req) });
      }
      return res.status(204).end();
    }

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

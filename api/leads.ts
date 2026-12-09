import {
  auditLog,
  checkAdminKey,
  hashedClient,
  jsonError,
  rateLimit,
  setCors,
} from "./_security.js";
import { hasDatabase, deleteLead, queryLeads } from "./_db.js";

function limitFromQuery(req: any) {
  const raw = req?.query?.limit;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number.parseInt(String(value ?? "200"), 10);
  return Number.isFinite(parsed) ? Math.min(500, Math.max(1, parsed)) : 200;
}

function idFromQuery(req: any) {
  const raw = req?.query?.id;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === "string" && /^lead_[A-Za-z0-9-]{8,64}$/.test(value) ? value : "";
}

/**
 * GET /api/leads — contactos recebidos pelo site, guardados no Neon.
 * Só responde com a chave de administração; nenhum dado sai sem ela.
 */
export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  const originAllowed = setCors(req, res);
  if (!originAllowed) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "DELETE") {
    return jsonError(res, 405, "Método não permitido");
  }

  const key = checkAdminKey(req);
  if (!key.configured) return jsonError(res, 503, "Servidor sem chave de administração");
  if (!key.ok) {
    auditLog("leads_unauthorized", { client: hashedClient(req) });
    return jsonError(res, 401, "Chave inválida");
  }

  if (req.method === "DELETE") {
    const id = idFromQuery(req);
    if (!id) return jsonError(res, 400, "Contacto inválido");
    if (!hasDatabase()) return res.status(200).json({ ok: true, source: "none" });

    try {
      await deleteLead(id);
      auditLog("lead_deleted", { client: hashedClient(req) });
      return res.status(200).json({ ok: true, source: "database" });
    } catch (error) {
      console.error("leads_delete_failed", error instanceof Error ? error.name : "unknown_error");
      return jsonError(res, 502, "Não foi possível apagar o contacto");
    }
  }

  const quota = rateLimit(req, "leads-read", 60);
  if (!quota.allowed) return jsonError(res, 429, "Demasiados pedidos");

  if (!hasDatabase()) {
    return res.status(200).json({ ok: true, source: "none", leads: [] });
  }

  try {
    const leads = await queryLeads(limitFromQuery(req));
    return res.status(200).json({ ok: true, source: "database", leads });
  } catch (error) {
    console.error("leads_query_failed", error instanceof Error ? error.name : "unknown_error");
    auditLog("leads_query_failed", { client: hashedClient(req) });
    return jsonError(res, 502, "Não foi possível ler os contactos");
  }
}

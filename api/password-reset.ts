import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  auditLog,
  bodyTooLarge,
  checkAdminKey,
  clean,
  hashedClient,
  jsonError,
  rateLimit,
  setCors,
} from "./_security.js";
import { consumeReset, hasDatabase, storeReset } from "./_db.js";

/**
 * Reposição da palavra-passe local do painel.
 *
 * A palavra-passe (PBKDF2) vive no localStorage do dispositivo e o servidor
 * nunca a vê. O que o servidor pode fazer é confirmar que quem pede a reposição
 * tem a ADMIN_API_KEY — a barreira real de publicação.
 *
 * 1. POST com X-Admin-Key  -> emite um token HMAC de uso único (10 min).
 * 2. POST com { token }    -> consome o token; o browser pode então definir
 *                            uma nova palavra-passe local.
 *
 * Com DATABASE_URL o uso único é garantido na tabela password_resets; sem
 * base de dados fica registado apenas na memória da instância.
 */

const TTL_MS = 10 * 60 * 1000;
const usedInMemory = new Set<string>();

type Token = { nonce: string; exp: number };

function secret() {
  return String(process.env.ADMIN_API_KEY || "");
}

function sign(nonce: string, exp: number) {
  return createHmac("sha256", secret()).update(`password-reset:${nonce}:${exp}`).digest("base64url");
}

function issue() {
  const nonce = randomUUID();
  const exp = Date.now() + TTL_MS;
  return { nonce, exp, token: `${nonce}.${exp}.${sign(nonce, exp)}` };
}

function verify(token: string): Token | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [nonce, expRaw, signature] = parts;
  const exp = Number(expRaw);
  if (!nonce || !Number.isFinite(exp) || exp <= Date.now()) return null;

  const expected = Buffer.from(sign(nonce, exp));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;

  return { nonce, exp };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  const originAllowed = setCors(req, res);
  if (!originAllowed) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return jsonError(res, 405, "Método não permitido");

  if (!secret()) return jsonError(res, 503, "Servidor sem chave de administração");

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (bodyTooLarge(body, 8_192)) return jsonError(res, 413, "Pedido demasiado grande");

  const token = clean(body.token, 512);
  if (token) {
    const quota = rateLimit(req, "password-reset-consume", 20);
    if (!quota.allowed) return jsonError(res, 429, "Demasiadas tentativas");

    const parsed = verify(token);
    if (!parsed) {
      auditLog("password_reset_denied", { client: hashedClient(req) });
      return jsonError(res, 401, "Token inválido ou expirado");
    }

    let fresh = true;
    if (hasDatabase()) {
      try {
        fresh = await consumeReset(parsed.nonce);
      } catch {
        auditLog("password_reset_db_failed", { client: hashedClient(req) });
        return jsonError(res, 502, "Não foi possível validar o token");
      }
    } else if (usedInMemory.has(parsed.nonce)) {
      fresh = false;
    }

    if (!fresh) {
      auditLog("password_reset_reused", { client: hashedClient(req) });
      return jsonError(res, 401, "Token já utilizado");
    }
    usedInMemory.add(parsed.nonce);

    auditLog("password_reset_consumed", { client: hashedClient(req) });
    return res.status(200).json({ ok: true });
  }

  /* Fase 1: autorizar a reposição com a chave de administração. */
  const key = checkAdminKey(req);
  if (!key.configured) return jsonError(res, 503, "Servidor sem chave de administração");
  if (!key.ok) {
    auditLog("password_reset_unauthorized", { client: hashedClient(req) });
    return jsonError(res, 401, "Chave inválida");
  }

  const quota = rateLimit(req, "password-reset-issue", 5);
  if (!quota.allowed) return jsonError(res, 429, "Demasiados pedidos");

  const issued = issue();

  if (hasDatabase()) {
    try {
      await storeReset(issued.nonce, new Date(issued.exp).toISOString());
    } catch {
      auditLog("password_reset_db_failed", { client: hashedClient(req) });
      return jsonError(res, 502, "Não foi possível preparar a reposição");
    }
  }

  auditLog("password_reset_issued", { client: hashedClient(req) });
  return res.status(200).json({ ok: true, token: issued.token, expiresAt: issued.exp });
}

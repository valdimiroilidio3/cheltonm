import { createHash, timingSafeEqual } from "node:crypto";

const WINDOW_MS = 60_000;
const MAX_BUCKETS = 10_000;
const MAX_CONTENT_BYTES = 2 * 1024 * 1024;
const MAX_JSON_DEPTH = 20;

const buckets = new Map<string, { count: number; resetAt: number }>();

const PRIVATE_TOP_LEVEL = ["auth", "leads", "events", "activity"] as const;
const PRIVATE_SITE_FIELDS = ["telegramToken", "telegramChatId"] as const;
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function header(req: any, name: string) {
  const value = req?.headers?.[name.toLowerCase()] ?? req?.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

export function isProduction() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

export function allowedOrigin(req: any) {
  const origin = header(req, "origin");
  const configured = (process.env.ALLOWED_ORIGINS || "https://cheltonmahoze.vercel.app")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const local = !isProduction();
  const allowed = local
    ? [...configured, /^http:\/\/localhost:\d+$/.test(origin || ""), /^http:\/\/127\.0\.0\.1:\d+$/.test(origin || "")]
    : configured;
  const isAllowed =
    !origin ||
    allowed.some((entry) => (typeof entry === "boolean" ? entry : entry === origin));
  return isAllowed ? origin || configured[0] : null;
}

export function setCors(req: any, res: any) {
  const origin = allowedOrigin(req);
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");
  res.setHeader("Access-Control-Max-Age", "600");
  return Boolean(origin);
}

export function sameOrigin(req: any) {
  const origin = header(req, "origin");
  if (!origin) return !isProduction();
  return Boolean(allowedOrigin(req));
}

/* ------------------------------------------------------------------ */
/* Rate limiting (in-memory, per-instance). Bounded to avoid memory DoS. */
/* ------------------------------------------------------------------ */
function pruneBuckets(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, value] of buckets) {
    if (value.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size < MAX_BUCKETS) return;
  // Map preserves insertion order: evict the oldest bucket(s) first.
  const overflow = buckets.size - MAX_BUCKETS + 1;
  let removed = 0;
  for (const key of buckets.keys()) {
    if (removed++ >= overflow) break;
    buckets.delete(key);
  }
}

export function rateLimit(req: any, key: string, limit: number) {
  const forwarded = String(header(req, "x-forwarded-for") || "");
  const ip = forwarded.split(",")[0].trim() || String(header(req, "x-real-ip") || "unknown");
  const bucketKey = `${key}:${ip}`;
  const now = Date.now();
  pruneBuckets(now);

  const current = buckets.get(bucketKey);
  if (!current || current.resetAt <= now) {
    const resetAt = now + WINDOW_MS;
    buckets.set(bucketKey, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfter: Math.ceil(WINDOW_MS / 1000),
      resetAt,
    };
  }

  current.count += 1;
  return {
    allowed: current.count <= limit,
    remaining: Math.max(0, limit - current.count),
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    resetAt: current.resetAt,
  };
}

/* ------------------------------------------------------------------ */
/* Strings and validation                                              */
/* ------------------------------------------------------------------ */
export function clean(value: unknown, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}

export function cleanLead(input: any) {
  return {
    name: clean(input?.name, 120),
    email: clean(input?.email, 254).toLowerCase(),
    phone: clean(input?.phone, 40),
    company: clean(input?.company, 120),
    projectType: clean(input?.projectType, 80),
    budget: clean(input?.budget, 80),
    timeline: clean(input?.timeline, 80),
    message: clean(input?.message, 4000),
  };
}

export function validLead(lead: ReturnType<typeof cleanLead>) {
  return Boolean(
    lead.name &&
      lead.name.length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email) &&
      lead.message.length <= 4000,
  );
}

export function bodyTooLarge(body: unknown, maxBytes = 32_768) {
  try {
    return Buffer.byteLength(JSON.stringify(body ?? {}), "utf8") > maxBytes;
  } catch {
    return true;
  }
}

/* ------------------------------------------------------------------ */
/* Content sanitization (shared by GET, POST and the Vite dev server)  */
/* ------------------------------------------------------------------ */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cloneSafe(value: unknown, depth = 0): unknown {
  if (depth > MAX_JSON_DEPTH) return undefined;
  if (Array.isArray(value)) {
    return value.slice(0, 5000).map((item) => cloneSafe(item, depth + 1));
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    let count = 0;
    for (const [key, item] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      const cloned = cloneSafe(item, depth + 1);
      if (cloned !== undefined) out[key] = cloned;
      if (++count > 5000) break;
    }
    return out;
  }
  if (typeof value === "string") return value.slice(0, 2 * 1024 * 1024);
  if (typeof value === "number" || typeof value === "boolean" || value === null) return value;
  return undefined;
}

/**
 * Strips every private CMS field before public data leaves the server.
 * The public website only needs the presentational part of the content.
 */
export function publicContent(value: unknown): Record<string, unknown> {
  const cloned = cloneSafe(isPlainObject(value) ? value : {});
  const out = isPlainObject(cloned) ? cloned : {};

  for (const key of PRIVATE_TOP_LEVEL) delete out[key];
  if (isPlainObject(out.site)) {
    for (const key of PRIVATE_SITE_FIELDS) delete (out.site as Record<string, unknown>)[key];
  }
  return out;
}

/**
 * Server-side write sanitizer. The browser also strips private fields, but the
 * server must never trust the client. Returns null when the payload is invalid
 * or exceeds the accepted size.
 */
export function sanitizeContentInput(value: unknown): {
  content: Record<string, unknown>;
  bytes: number;
} | null {
  if (!isPlainObject(value)) return null;
  const content = publicContent(value);
  if (!isPlainObject(content.site)) return null;
  try {
    const serialized = JSON.stringify(content);
    const bytes = Buffer.byteLength(serialized, "utf8");
    if (bytes <= 0 || bytes > MAX_CONTENT_BYTES) return null;
    return { content, bytes };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Administrative authorization                                        */
/* ------------------------------------------------------------------ */
const PLACEHOLDER_KEY = /gere-uma-chave|changeme|placeholder|your[-_ ]?key/i;

export function adminKeyStatus() {
  const expected = String(process.env.ADMIN_API_KEY || "");
  const configured = expected.length >= 32 && !PLACEHOLDER_KEY.test(expected);
  return { configured };
}

export function checkAdminKey(req: any) {
  const expected = String(process.env.ADMIN_API_KEY || "");
  if (expected.length < 32 || PLACEHOLDER_KEY.test(expected)) {
    return { ok: false, configured: false };
  }
  const received = String(header(req, "x-admin-key") || "");
  if (!received) return { ok: false, configured: true };

  // Hash both values so timingSafeEqual always receives 32 bytes.
  const expectedHash = createHash("sha256").update(expected).digest();
  const receivedHash = createHash("sha256").update(received).digest();
  return { ok: timingSafeEqual(expectedHash, receivedHash), configured: true };
}

/* ------------------------------------------------------------------ */
/* External integrations                                               */
/* ------------------------------------------------------------------ */
const PRIVATE_HOST =
  /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.|\[::1\])/i;

export function safeExternalUrl(raw: unknown, options: { allowHttp?: boolean } = {}) {
  try {
    const url = new URL(String(raw ?? ""));
    if (url.username || url.password) return null;
    if (url.protocol !== "https:" && !(options.allowHttp && url.protocol === "http:")) return null;
    if (isProduction() && PRIVATE_HOST.test(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

export async function fetchWithTimeout(
  input: string | URL,
  init: RequestInit = {},
  timeoutMs = 8000,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/* Auditing                                                            */
/* ------------------------------------------------------------------ */
export function hashedClient(req: any) {
  const forwarded = String(header(req, "x-forwarded-for") || "");
  const ip = forwarded.split(",")[0].trim() || String(header(req, "x-real-ip") || "unknown");
  return createHash("sha256").update(`audit:${ip}`).digest("hex").slice(0, 16);
}

export function auditLog(event: string, meta: Record<string, unknown> = {}) {
  try {
    console.info(
      JSON.stringify({
        ts: new Date().toISOString(),
        event,
        ...meta,
      }),
    );
  } catch {
    console.info(event);
  }
}

/* ------------------------------------------------------------------ */
/* Analytics payload guards                                            */
/* ------------------------------------------------------------------ */
export function safePath(value: unknown) {
  const path = clean(value, 180);
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/adminchelton")) return "/";
  return path.replace(/[^\x20-\x7E]/g, "").slice(0, 180) || "/";
}

export function safeSessionId(value: unknown) {
  const id = clean(value, 80);
  return /^[A-Za-z0-9_-]{8,80}$/.test(id) ? id : "";
}

export function clampTimestamp(value: unknown) {
  const now = Date.now();
  const timestamp =
    typeof value === "number" && Number.isFinite(value) ? Math.round(value) : now;
  return Math.min(now + 60_000, Math.max(now - 86_400_000, timestamp));
}

export function safeNumber(value: unknown, max = 1_000_000_000) {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.max(-max, Math.min(max, Math.round(value * 100) / 100));
}

export function jsonError(res: any, status: number, message: string) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json({ ok: false, error: message });
}

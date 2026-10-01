const WINDOW_MS = 60_000;
const buckets = new Map<string, { count: number; resetAt: number }>();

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
  const local = ["http://localhost:5173", "http://127.0.0.1:5173"];
  const allowed = [...configured, ...(!isProduction() ? local : [])];
  return !origin || allowed.includes(origin) ? origin || allowed[0] : null;
}

export function setCors(req: any, res: any) {
  const origin = allowedOrigin(req);
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key");
  res.setHeader("Access-Control-Max-Age", "600");
  return Boolean(origin);
}

export function sameOrigin(req: any) {
  const origin = header(req, "origin");
  if (!origin) return !isProduction();
  return Boolean(allowedOrigin(req));
}

export function rateLimit(req: any, key: string, limit: number) {
  const forwarded = String(header(req, "x-forwarded-for") || "");
  const ip = forwarded.split(",")[0].trim() || String(header(req, "x-real-ip") || "unknown");
  const bucketKey = `${key}:${ip}`;
  const now = Date.now();
  const current = buckets.get(bucketKey);
  if (!current || current.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfter: 60 };
  }
  current.count += 1;
  return {
    allowed: current.count <= limit,
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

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
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email) &&
      lead.message.length <= 4000,
  );
}

export function jsonError(res: any, status: number, message: string) {
  return res.status(status).json({ ok: false, error: message });
}

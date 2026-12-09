/**
 * Sanitização de URLs controladas pelo CMS.
 * Impede `javascript:`, `data:text/html`, `vbscript:` e URLs malformadas em
 * links e media. Nunca confiar apenas na validação do painel.
 */

const SAFE_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);
const SAFE_IMAGE_DATA = /^data:image\/(?:png|jpe?g|webp|gif|avif|svg\+xml);base64,[a-z0-9+/=\s]+$/i;
const SAFE_FONT_DATA =
  /^data:(?:font\/[a-z0-9.+-]+|application\/(?:font-[a-z0-9.+-]+|octet-stream|vnd\.ms-fontobject));base64,[a-z0-9+/=\s]+$/i;

function baseUrl(base?: string) {
  return base || (typeof window !== "undefined" ? window.location.origin : "https://example.invalid");
}

function isRelative(value: string) {
  return (
    (value.startsWith("/") && !value.startsWith("//")) ||
    value.startsWith("#") ||
    value.startsWith("?")
  );
}

export function safeHref(value: unknown, fallback = "#", base?: string): string {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  if (isRelative(raw)) return raw;
  try {
    const url = new URL(raw, baseUrl(base));
    return SAFE_LINK_PROTOCOLS.has(url.protocol) ? raw : fallback;
  } catch {
    return fallback;
  }
}

export function safeImageSrc(value: unknown, fallback = ""): string {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  if (raw.startsWith("blob:") || SAFE_IMAGE_DATA.test(raw)) return raw;
  if (isRelative(raw)) return raw;
  try {
    const url = new URL(raw, baseUrl());
    return url.protocol === "https:" || url.protocol === "http:" ? raw : fallback;
  } catch {
    return fallback;
  }
}

export function safeMediaSrc(value: unknown, fallback = ""): string {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  if (raw.startsWith("blob:")) return raw;
  if (isRelative(raw)) return raw;
  try {
    const url = new URL(raw, baseUrl());
    return url.protocol === "https:" || url.protocol === "http:" ? raw : fallback;
  } catch {
    return fallback;
  }
}

/** Nomes de fonte só podem conter caracteres seguros para CSS. */
export function sanitizeFontFamily(value: unknown, fallback = "Geist"): string {
  const name = String(value ?? "").trim();
  return /^[a-zA-Z0-9][a-zA-Z0-9 _-]{0,63}$/.test(name) ? name : fallback;
}

/** Só aceita data URLs de fontes legítimas (upload do CMS). */
export function sanitizeFontDataUrl(value: unknown): string {
  const raw = String(value ?? "").trim();
  return SAFE_FONT_DATA.test(raw) ? raw : "";
}

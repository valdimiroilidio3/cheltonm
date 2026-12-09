/**
 * Persistência. JSON leve em localStorage; binários (media) em IndexedDB
 * para não estourar a quota de 5 MB.
 */

const DB_NAME = "chelton-cms";
const STORE = "media";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function idbSet(key: string, value: string) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbGet(key: string): Promise<string | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as string | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function idbDel(key: string) {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbAll(): Promise<Record<string, string>> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const out: Record<string, string> = {};
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        out[String(cursor.key)] = cursor.value as string;
        cursor.continue();
      } else resolve(out);
    };
    req.onerror = () => reject(req.error);
  });
}

/* ------------------------------------------------------------------ */
/* localStorage JSON                                                    */
/* ------------------------------------------------------------------ */
export function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Utils                                                                */
/* ------------------------------------------------------------------ */
export const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const MIN_PASSWORD_LENGTH = 12;
export const PBKDF2_ITERATIONS = 310_000;
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const LOGIN_LOCK_KEY = "chelton-cms-lock";
const MAX_LOGIN_ATTEMPTS = 5;

export type PasswordRecord = {
  passwordHash: string;
  salt: string;
  iterations: number;
  algorithm: "PBKDF2-SHA256";
  updatedAt: number;
};

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function legacySha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function derive(password: string, salt: string, iterations: number) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedKey = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return Array.from(new Uint8Array(derivedKey))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateSalt(bytes = 16) {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return Array.from(value)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createPasswordRecord(password: string): Promise<PasswordRecord> {
  const salt = generateSalt();
  return {
    passwordHash: await derive(password, salt, PBKDF2_ITERATIONS),
    salt,
    iterations: PBKDF2_ITERATIONS,
    algorithm: "PBKDF2-SHA256",
    updatedAt: Date.now(),
  };
}

type StoredPassword = {
  passwordHash: string;
  salt?: string;
  iterations?: number;
};

/**
 * Verifica a palavra-passe e classifica registos antigos para migração
 * automática (PBKDF2 com salt global ou SHA-256 simples).
 */
export async function verifyPassword(
  password: string,
  record: StoredPassword,
): Promise<"ok" | "legacy-pbkdf2" | "legacy-sha256" | "fail"> {
  if (!record.passwordHash) return "fail";

  if (record.salt && record.iterations) {
    const hash = await derive(password, record.salt, record.iterations);
    return constantTimeEqual(hash, record.passwordHash) ? "ok" : "fail";
  }

  const legacyPbkdf2 = await derive(password, "chelton-portfolio-ultra-secure-salt-2026", 100_000);
  if (constantTimeEqual(legacyPbkdf2, record.passwordHash)) return "legacy-pbkdf2";

  const legacy = await legacySha256(password);
  if (constantTimeEqual(legacy, record.passwordHash)) return "legacy-sha256";

  return "fail";
}

/* ------------------------------------------------------------------ */
/* Sessão administrativa (expira automaticamente)                       */
/* ------------------------------------------------------------------ */
export function saveSession(key: string) {
  try {
    const now = Date.now();
    sessionStorage.setItem(key, JSON.stringify({ at: now, exp: now + SESSION_TTL_MS }));
  } catch {
    // sessionStorage indisponível: a sessão fica apenas em memória
  }
}

export function hasValidSession(key: string) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { exp?: number };
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      sessionStorage.removeItem(key);
      return false;
    }
    return raw !== "1";
  } catch {
    return false;
  }
}

export function clearSession(key: string) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Proteção contra força bruta no login                                 */
/* ------------------------------------------------------------------ */
type LockState = { count: number; until: number };
let memoryLock: LockState = { count: 0, until: 0 };

function readLock(): LockState {
  try {
    const raw = sessionStorage.getItem(LOGIN_LOCK_KEY);
    if (!raw) return memoryLock;
    const parsed = JSON.parse(raw) as LockState;
    if (typeof parsed.count !== "number" || typeof parsed.until !== "number") return memoryLock;
    return parsed;
  } catch {
    return memoryLock;
  }
}

function writeLock(state: LockState) {
  memoryLock = state;
  try {
    sessionStorage.setItem(LOGIN_LOCK_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loginLockRemainingMs() {
  return Math.max(0, readLock().until - Date.now());
}

export function registerLoginFailure() {
  const current = readLock();
  const count = current.count + 1;
  const until =
    count >= MAX_LOGIN_ATTEMPTS
      ? Date.now() + Math.min(15 * 60_000, 30_000 * 2 ** (count - MAX_LOGIN_ATTEMPTS))
      : 0;
  writeLock({ count, until });
}

export function clearLoginFailures() {
  writeLock({ count: 0, until: 0 });
}


export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

export const formatDate = (ts: number) =>
  new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);

/**
 * Redimensiona e comprime uma imagem no browser antes de guardar.
 * Devolve data URL + dimensões finais.
 */
export function processImage(
  file: File,
  maxW = 1600,
  quality = 0.82,
): Promise<{ dataUrl: string; w: number; h: number; size: number }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = () =>
        resolve({ dataUrl: String(reader.result), w: 0, h: 0, size: file.size });
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      ctx.drawImage(img, 0, 0, w, h);
      const type = file.type === "image/png" ? "image/png" : "image/jpeg";
      const dataUrl = canvas.toDataURL(type, quality);
      URL.revokeObjectURL(url);
      resolve({ dataUrl, w, h, size: Math.round(dataUrl.length * 0.75) });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

import { useEffect, useState } from "react";
import { idbAll } from "./storage";

/**
 * Os ficheiros da biblioteca vivem em IndexedDB (não em localStorage, que
 * só tem ~5 MB). Este hook carrega-os uma vez e mantém uma cache partilhada.
 */
let cache: Record<string, string> | null = null;
const listeners = new Set<(v: Record<string, string>) => void>();

export function primeMediaCache(next: Record<string, string>) {
  cache = next;
  listeners.forEach((l) => l(next));
}

export function setMediaUrl(id: string, dataUrl: string) {
  cache = { ...(cache ?? {}), [id]: dataUrl };
  listeners.forEach((l) => l(cache as Record<string, string>));
}

export function dropMediaUrl(id: string) {
  if (!cache) return;
  const next = { ...cache };
  delete next[id];
  cache = next;
  listeners.forEach((l) => l(next));
}

export function useMediaUrls() {
  const [urls, setUrls] = useState<Record<string, string>>(cache ?? {});

  useEffect(() => {
    listeners.add(setUrls);
    if (cache === null) {
      idbAll()
        .then(primeMediaCache)
        .catch(() => primeMediaCache({}));
    }
    return () => {
      listeners.delete(setUrls);
    };
  }, []);

  return urls;
}

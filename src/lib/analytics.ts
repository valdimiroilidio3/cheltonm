type AnalyticsPayload = {
  name: string;
  path?: string;
  label?: string;
  value?: number;
  unit?: string;
  sessionId?: string;
  meta?: Record<string, string | number | boolean>;
};

let sessionId = "";
let started = false;

function getSessionId() {
  if (sessionId) return sessionId;
  try {
    sessionId = sessionStorage.getItem("chelton-analytics-session") || crypto.randomUUID();
    sessionStorage.setItem("chelton-analytics-session", sessionId);
  } catch {
    sessionId = `session_${Math.random().toString(36).slice(2)}`;
  }
  return sessionId;
}

function getReferrer() {
  try {
    return document.referrer ? new URL(document.referrer).hostname : "direto";
  } catch {
    return "direto";
  }
}

export function trackServerEvent(payload: AnalyticsPayload) {
  if (typeof window === "undefined" || payload.path?.startsWith("/adminchelton")) return;
  const body = JSON.stringify({
    ...payload,
    sessionId: getSessionId(),
    path: payload.path || `${location.pathname}${location.hash}`,
    referrer: getReferrer(),
    device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
    timestamp: Date.now(),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    connection: (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType || "unknown",
  });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    // Analytics must never interfere with the portfolio.
  }
}

function metric(name: string, value: number, unit = "ms") {
  if (Number.isFinite(value) && value >= 0) trackServerEvent({ name, value: Math.round(value * 100) / 100, unit });
}

export function initMonitoring() {
  if (started || typeof window === "undefined") return;
  started = true;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const reportNavigation = () => {
    const entry = nav || performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (!entry) return;
    metric("navigation_ttfb", entry.responseStart - entry.requestStart);
    metric("navigation_dom_content_loaded", entry.domContentLoadedEventEnd - entry.startTime);
    metric("navigation_load", entry.loadEventEnd - entry.startTime);
  };
  if (document.readyState === "complete") reportNavigation();
  else window.addEventListener("load", reportNavigation, { once: true });

  try {
    const paint = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => metric(entry.name === "first-contentful-paint" ? "web_vital_fcp" : "paint", entry.startTime));
    });
    paint.observe({ type: "paint", buffered: true });

    const lcp = new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) metric("web_vital_lcp", last.startTime);
    });
    lcp.observe({ type: "largest-contentful-paint", buffered: true });

    let cls = 0;
    const layout = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
        if (!shift.hadRecentInput) cls += shift.value || 0;
      });
      metric("web_vital_cls", cls, "score");
    });
    layout.observe({ type: "layout-shift", buffered: true });

    const interaction = new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1) as PerformanceEventTiming | undefined;
      if (last) metric("web_vital_inp", last.duration);
    });
    interaction.observe({ type: "event", buffered: true, durationThreshold: 40 } as PerformanceObserverInit);
  } catch {
    // PerformanceObserver types vary between browsers.
  }

  window.addEventListener("error", (event) => {
    trackServerEvent({ name: "runtime_error", label: String(event.message || "unknown"), meta: { source: "window" } });
  });
  window.addEventListener("unhandledrejection", (event) => {
    trackServerEvent({ name: "unhandled_rejection", label: event.reason instanceof Error ? event.reason.name : "unknown" });
  });
}

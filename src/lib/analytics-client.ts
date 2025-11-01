type AnalyticsOptions = {
  pageType?: string;
};

export function trackPageView(path: string, options: AnalyticsOptions = {}) {
  if (typeof window === "undefined" || !path) return;

  const payload = JSON.stringify({
    path,
    pageType: options.pageType,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/events", blob);
      return;
    }

    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.warn("trackPageView failed", err);
    }
  }
}

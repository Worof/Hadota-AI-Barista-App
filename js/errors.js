/* Error reports. Loaded before everything else, so it also catches a file that breaks while loading.
   Sent: the message, the file and line, the page, the version and the browser's name. Never sent: the name, the account, anything typed. */
const VERSION = "1.1.1";
const Report = (() => {
  /* what is not a bug: no internet, a blocked sound, a browser extension, a wrong password */
  const NOT_OURS =
    /Failed to fetch|NetworkError|Load failed|fetch failed|network|timed? ?out|AbortError|NotAllowedError|play\(\)|interrupted|ResizeObserver|Script error|extension:|table_full|confirm-email|Invalid login|already registered|password should|weak.password|email.*(invalid|exceeded)|invalid.*email|rate limit|429|no-server|no-preview-db|no-account|no-service-worker/i;
  const seen = new Set();
  const mask = s =>
    String(s)
      .replace(/\S+@\S+/g, "(mail)")
      .replace(/\d{6,}/g, "(number)")
      .replace(/"[^"]{30,}"/g, '"…"')
      .slice(0, 300);
  const place = e =>
    (String((e && e.stack) || "").match(/[\w-]+\.js(?:\?[^:]*)?:\d+/g) || [])
      .slice(0, 3)
      .join(" < ")
      .replace(/\?[^:]*/g, "");
  const browser = () => {
    const a = navigator.userAgent,
      n = /(SamsungBrowser|EdgA?|OPR|Firefox|CriOS|Chrome|Version)\/(\d+)/.exec(a) || ["", "?", ""];
    return `${n[1] === "Version" ? "Safari" : n[1]} ${n[2]}, ${/Android/.test(a) ? "Android" : /iP(hone|ad)/.test(a) ? "iPhone" : "computer"}`;
  };
  function send(e, at) {
    const c = window.HADOTA_CONFIG || {},
      m = mask((e && (e.code ? e.code + " " : "") + (e.message || "")) || e || "?"),
      p = at || place(e),
      k = m + p;
    if (NOT_OURS.test(m + p) || seen.has(k) || seen.size >= 5) return false;
    seen.add(k);
    if (!c.supabaseUrl) return true;
    fetch(c.supabaseUrl + "/rest/v1/rpc/report_error", {
      method: "POST",
      keepalive: true,
      headers: { apikey: c.supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify({ message: m, place: p, page: (location.hash || "#home").slice(1).split("/")[0], version: VERSION, browser: browser() }),
    }).catch(() => {});
    return true;
  }
  addEventListener("error", e => {
    if (e.error || e.message) send(e.error || e.message, e.error ? "" : `${String(e.filename).split("/").pop()}:${e.lineno}`);
  });
  addEventListener("unhandledrejection", e => send(e.reason));
  return { send };
})();
/* a problem the app handled itself: shown to the developer, and reported */
function logErr(e) {
  console.error("Hadota:", e);
  Report.send(e);
}

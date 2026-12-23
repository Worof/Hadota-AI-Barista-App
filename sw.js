// Service worker: lets the app open offline after the first visit. Network first, cache as fallback.
const V = "hadota-v25";
const FILES = ["./", "index.html", "style.css", "js/errors.js", "js/core.js", "js/voice.js", "js/blend.js", "js/home.js", "js/shop.js", "js/chat.js", "js/guide.js", "js/community.js", "js/alerts.js", "js/account.js", "js/rate.js", "js/caffeine.js", "js/brew.js", "js/shelf.js", "js/owner.js", "js/dialin.js", "js/hands.js", "js/share.js", "js/story.js", "js/alike.js", "js/safety.js", "js/privacy.js", "js/memory.js", "js/fresh.js", "js/today.js", "js/photo.js", "js/party.js", "js/guests.js", "js/host.js", "js/invite.js", "js/train.js", "js/main.js", "hadota.js", "engine.js", "knowledge.js", "brain-model.js", "brain.js", "data.js", "gender.js", "backend.js", "config.js", "manifest.webmanifest", "assets/hadota/back.webp", "assets/hadota/body.webp", "assets/hadota/head.webp", "assets/hadota/jaw.webp", "assets/hadota/brows.webp", "assets/hadota/arm-l.webp", "assets/hadota/arm-r.webp", "assets/hadota/leg-l.webp", "assets/hadota/leg-r.webp", "assets/hadota/stream.webp", "assets/cafe.mp3", "assets/fonts/lalezar-arabic.woff2", "assets/fonts/plex-arabic-400.woff2", "assets/fonts/plex-arabic-600.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/badge.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // Supabase and CDN calls go straight to the network
  // network first, so updates always arrive; the cache is only the offline fallback
  e.respondWith(fetch(e.request).then((r) => { if (r.status === 200) { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)).catch(() => {}); } return r; }).catch(() => caches.match(e.request)));
});

// notifications: the text is prepared by supabase/functions/send-push
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* an empty push still shows the app's name */ }
  e.waitUntil(self.registration.showNotification(d.title || "حدوتة", { body: d.body || "", tag: d.tag, renotify: !!d.tag, icon: "icons/icon-192.png", badge: "icons/badge.png", dir: "rtl", lang: "ar", data: { url: /^#[a-z]/.test(d.url || "") ? d.url : "#alerts" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL("./" + e.notification.data.url, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (l) => { const w = l.find((c) => c.url.startsWith(self.registration.scope)); if (!w) return self.clients.openWindow(url); await w.focus(); w.postMessage({ go: e.notification.data.url }); }));
});

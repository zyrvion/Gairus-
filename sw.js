/* ZYRVION service worker — app shell + installabilité PWA + Web Push */
const CACHE = "zyrvion-v12"; // bump 19/11 : carte ZYRVION (zèbres) ; // bump 19/11 : page /carte-3d jamais mise en cache à la place de l'app ; bump 18/08 : fix téléchargement APK (jamais intercepté) + anti-poison cache index.html
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/favicon.png", "/pwa-192.png", "/pwa-512.png"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Ne jamais intercepter les autres origines (API Convex, etc.)
  if (url.origin !== self.location.origin) return;

  // Médias (vidéo/audio) : JAMAIS d'interception. Les lecteurs mobiles exigent
  // des requêtes Range (206) que le cache SW casse → vidéos qui ne jouent pas.
  if (
    req.headers.get("range") ||
    /\.(mp4|webm|m4v|mov|mp3|m4a|ogg|wav)(\?.*)?$/i.test(url.pathname)
  ) {
    return;
  }

  // Fichiers téléchargeables (APK, archives, documents) : JAMAIS d'interception.
  // Une navigation vers un .apk passait dans le fallback index.html → fichier
  // HTML renommé .apk → « problème lors de l'analyse du package ».
  if (/\.(apk|aab|zip|pdf|xlsx|docx|csv)(\?.*)?$/i.test(url.pathname)) {
    return;
  }

  // Navigations (pages) : réseau d'abord, repli sur le cache si hors-ligne.
  // Carte 3D : page autonome, ne jamais la mettre à la place de l'app.
  if (url.pathname.startsWith("/carte-3d") || url.pathname.startsWith("/zmap")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Ne mettre en cache que du HTML (jamais un binaire téléchargé par navigation)
          const ct = res.headers.get("content-type") || "";
          if (res.status === 200 && ct.includes("text/html")) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/index.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match("/index.html").then((r) => r || caches.match("/")))
    );
    return;
  }

  // Assets statiques : cache d'abord, puis réseau (les fichiers Vite sont hachés).
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

/* ─── Web Push (free, VAPID) ─── */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "ZYRVION", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "ZYRVION";
  const isCall = data.type === "call";
  const options = {
    body: data.body || "",
    icon: "/pwa-192.png",
    badge: "/pwa-192.png",
    data: { route: data.route || "/" },
    // Appel : vibration longue type sonnerie + notification qui RESTE affichée
    vibrate: isCall ? [400, 150, 400, 150, 400, 150, 400, 150, 400] : [80, 40, 80],
    tag: data.tag || (isCall ? "zyrvion-call" : undefined),
    renotify: isCall,
    requireInteraction: isCall,
    actions: isCall ? [{ action: "answer", title: "📞 Répondre" }] : [],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const route = (event.notification.data && event.notification.data.route) || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          client.navigate(route);
          return client.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(route);
    }),
  );
});

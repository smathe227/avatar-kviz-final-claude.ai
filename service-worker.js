// ════════════════════════════════════════════════
// AVATAR KVÍZ — SERVICE WORKER
// Stratégia:
//   • HTML (index.html)  → NAJPRV SIEŤ, cache len ako záloha keď nie je internet.
//     Vďaka tomu sa po nahratí novej verzie na GitHub appka vždy aktualizuje.
//   • Obrázky, ikony     → NAJPRV CACHE (menia sa zriedka, načítajú sa okamžite).
// ════════════════════════════════════════════════
const VERSION = "v17";
const CACHE_NAME = "avatar-kviz-" + VERSION;

const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "avatar-assets/app-icon-192.png",
  "avatar-assets/app-icon-512.png",
  "avatar-assets/app-icon-192-maskable.png",
  "avatar-assets/app-icon-512-maskable.png",
  "avatar-assets/avatar_01.jpg",
  "avatar-assets/avatar_02.jpg",
  "avatar-assets/avatar_03.jpg",
  "avatar-assets/avatar_04.jpg",
  "avatar-assets/avatar_05.jpg",
  "avatar-assets/avatar_06.jpg",
  "avatar-assets/avatar_07.jpg",
  "avatar-assets/avatar_08.jpg",
  "avatar-assets/avatar_09.jpg",
  "avatar-assets/avatar_10.jpg",
  "avatar-assets/avatar_12.jpg",
  "avatar-assets/avatar_13.jpg",
  "avatar-assets/avatar_14.jpg",
  "avatar-assets/avatar_16.webp",
  "avatar-assets/avatar_17.jpg",
  "avatar-assets/avatar_18.jpg",
  "avatar-assets/avatar_20.jpg",
  "avatar-assets/avatar_26.jpg",
  "avatar-assets/avatar_27.jpg",
  "avatar-assets/avatar_28.jpg",
  "avatar-assets/avatar_32.jpg",
  "avatar-assets/avatar_40.jpg",
  "avatar-assets/avatar_41.jpg",
  "avatar-assets/avatar_42.jpg",
  "avatar-assets/avatar_43.jpg",
  "avatar-assets/avatar_44.jpg",
  "avatar-assets/avatar_45.jpg",
  "avatar-assets/avatar_46.jpg",
  "avatar-assets/avatar_47.jpg",
  "avatar-assets/avatar_48.jpg",
  "avatar-assets/avatar_49.jpg",
  "avatar-assets/avatar_50.jpg",
  "avatar-assets/avatar_51.jpg",
  "avatar-assets/avatar_52.jpg",
  "avatar-assets/avatar_53.jpg",
  "avatar-assets/avatar_54.jpg",
  "avatar-assets/avatar_55.jpg",
  "avatar-assets/avatar_56.jpg",
  "avatar-assets/avatar_57.jpg",
  "avatar-assets/avatar_58.jpg",
  "avatar-assets/avatar_59.jpg",
];

// Pri inštalácii sa sťahuje len to, bez čoho appka nenaštartuje.
// Obrázky puzzle pribudnú do cache postupne, keď sa naozaj zobrazia —
// inak by prvé spustenie stiahlo na mobilných dátach všetky fotky naraz.
const ZAKLAD = ASSETS.filter(a => !/avatar_\d+\.(jpg|webp)$/.test(a));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // cache:"reload" — inak by sa do novej verzie mohol uložiť starý súbor
      // z vyrovnávacej pamäte prehliadača (GitHub Pages ju drží 10 minút)
      .then(cache => cache.addAll(ZAKLAD.map(a => new Request(a, { cache: "reload" }))))
      .catch(() => {})   // keď je jeden súbor nedostupný, inštalácia nespadne
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // cudzie domény nechaj tak

  const isHTML = req.mode === "navigate" ||
                 (req.headers.get("accept") || "").includes("text/html");

  if (isHTML) {
    // NAJPRV SIEŤ — vždy najnovšia verzia appky
    event.respondWith(
      // no-cache = vždy sa opýtaj servera, či nie je novšia verzia
      fetch(req, { cache: "no-cache" })
        .then(res => {
          if (res.ok) {                    // chybovú stránku si neukladaj
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match("index.html")))
    );
    return;
  }

  // NAJPRV CACHE — obrázky a ikony
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        // Uloží sa len podarené stiahnutie. Predtým sa zapamätala aj chyba 404
        // a obrázok už potom chýbal natrvalo.
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

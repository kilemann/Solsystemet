/* Gjør at appen virker uten nett. Kode hentes fra nettet først, bilder og biblioteker fra lageret. */
const VERSJON = "0.7.2", LAGER = "solsystemet-" + VERSJON;
const KODE = ["./", "index.html", "stil.css", "manifest.webmanifest", "src/main.js", "src/astro.js", "src/data.js", "src/kamera.js", "src/scene.js", "src/skala.js", "src/kveld.js", "src/kveldvindu.js", "src/skins.js", "src/kalender.js", "src/sonder.js", "src/varsel.js", "src/magnetfelt.js", "src/kamerahimmel.js", "src/projeksjon.js"];
const FAST = ["lib/three.js", "lib/astronomy.js", "lib/stjerner.json", "fonts/b612-latin-400-normal.woff2", "fonts/b612-latin-700-normal.woff2", "fonts/comic-neue-latin-400-normal.woff2", "fonts/comic-neue-latin-700-normal.woff2",
  ..."merkur venus jorda jorda-natt mars jupiter saturn uranus neptun pluto maanen io europa ganymedes kallisto".split(" ").map(n => `tex/${n}.webp`), "icons/ikon.svg", "icons/ikon-192.png", "icons/ikon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(LAGER).then(c => c.addAll([...KODE, ...FAST].map(u => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(n => Promise.all(n.filter(x => x.startsWith("solsystemet-") && x !== LAGER).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const fast = /\/(lib|tex|fonts|icons)\//.test(u.pathname);
  const nett = () => fetch(e.request, fast ? {} : { cache: "no-cache" }).then(r => { if (r.ok) { const k = r.clone(); caches.open(LAGER).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(fast ? caches.match(e.request).then(r => r || nett()) : nett().catch(() => caches.match(e.request, { ignoreSearch: true })));
});

/* Service worker – Inventaire Terrain R210
   Garde l'outil en cache pour qu'il s'ouvre sans réseau, même après fermeture.
   Stratégie : on sert la copie en cache tout de suite, et on la met à jour
   en arrière-plan quand le réseau est là (la nouvelle version sert au lancement suivant).
   Pour forcer une mise à jour : changer VERSION. */
const VERSION = "inventaire-terrain-v1";
const FICHIERS = [
  "./Inventaire_Terrain_R210.html",
  "./inventaire-terrain.webmanifest",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
  "./icones/icone-512-masquable.png",
  "./icones/apple-touch-icon.png"
];

self.addEventListener("install", ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", ev => {
  ev.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k.startsWith("inventaire-terrain-") && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", ev => {
  const req = ev.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const portee = new URL("./", self.registration.scope).pathname;
  if (!url.pathname.startsWith(portee)) return;

  // une ouverture de l'application (y compris via un lien #lot=…) renvoie toujours la page de l'outil
  const cle = req.mode === "navigate" ? "./Inventaire_Terrain_R210.html" : req;
  ev.respondWith(
    caches.open(VERSION).then(async cache => {
      const enCache = await cache.match(cle, {ignoreSearch: true});
      const reseau = fetch(req).then(rep => {
        if (rep && rep.ok) cache.put(cle, rep.clone());
        return rep;
      }).catch(() => null);
      if (enCache) { ev.waitUntil(reseau); return enCache; }
      return (await reseau) || new Response("Hors ligne : ouvrez l'application une première fois avec du réseau.", {status: 503, headers: {"Content-Type": "text/plain; charset=utf-8"}});
    })
  );
});

// Pelin toiminta ilman nettiä. Netin kanssa haetaan aina uusin versio, ja edistyminen ei kulje täällä lainkaan.
const NIMI = 'sanaliito-v1';
const TIEDOSTOT = ['./', 'sanasto.js', 'manifest.webmanifest', 'fontit/rubik-latin-wght-normal.woff2',
  'fontit/rubik-latin-ext-wght-normal.woff2', 'kuvakkeet/180.png', 'kuvakkeet/192.png', 'kuvakkeet/512.png', 'kuvakkeet/maski-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NIMI).then(c => c.addAll(TIEDOSTOT.map(t => new Request(t, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('sanaliito-') && n !== NIMI).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const avain = r.mode === 'navigate' ? './' : r;
  const verkosta = fetch(r.mode === 'navigate' ? r.url : r, {cache: 'no-cache'}).then(async v => {
    if (v.ok) await (await caches.open(NIMI)).put(avain, v.clone());
    return v;
  });
  e.waitUntil(verkosta.catch(() => {}));
  // Hidas tai puuttuva verkko: kolmen sekunnin jälkeen käytetään tallennettua versiota.
  e.respondWith((async () => {
    const vanha = await caches.match(avain, {ignoreSearch: true});
    if (!vanha) return verkosta;
    const odotus = new Promise(ok => setTimeout(ok, 3000, vanha));
    return Promise.race([verkosta.then(v => v.ok ? v : vanha, () => vanha), odotus]);
  })());
});

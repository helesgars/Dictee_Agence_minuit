/* Mode hors ligne. Limité au dossier du jeu ; ne touche jamais aux caches d'un autre jeu. */
importScripts('./js/version.js');
const PREFIXE = 'agence-minuit-', CACHE = PREFIXE + self.VERSION;
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'css/polices.css', 'css/style.css', 'img/icone-192.png', 'img/icone-512.png',
  'js/version.js', 'js/donnees.js', 'js/lexique.js', 'js/regles.js', 'js/moteur.js', 'js/dessins.js', 'js/voix.js', 'js/clavier.js', 'js/ocr.js', 'js/jeu.js', 'js/sons.js', 'js/arcade.js', 'js/jeux2.js', 'js/affaires.js', 'js/betises.js', 'js/repaire.js', 'js/rapport.js', 'js/parent.js', 'js/fichiers.js', 'js/app.js',
  'data/explications.json', 'data/contextes.json', 'data/dictees.json', 'data/voix.json', ...['a', 'b', 'c', 'd', 'e', 'fg', 'hijk', 'lm', 'no', 'pq', 'r', 's', 'tuvwxyz'].map(g => `data/lex/${g}.csv`),
  'lib/ocr/tesseract.min.js', 'lib/ocr/worker.min.js', 'lib/ocr/coeur-simd.js', 'lib/ocr/coeur-simple.js', 'lib/ocr/fra.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIXE) && !n.startsWith(PREFIXE + 'voix-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'activer') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((u.pathname.includes('/voix/') ? caches.match(e.request.url) : caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }))).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('index.html')) : Response.error())));
});

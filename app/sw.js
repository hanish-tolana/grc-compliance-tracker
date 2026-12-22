// Offline support: keeps a copy of the app so it opens without a connection.
// Bump VERSION whenever app files change so visitors get the new copy.
const VERSION = 'trustboard-v5';
const SHELL = [
  './',
  'index.html',
  'glass.css',
  'styles.css',
  'fx.js',
  'app.js',
  'model.js',
  'store.js',
  'report.js',
  'demo.js',
  'catalog/index.js',
  'catalog/nist-csf-2.js',
  'catalog/soc2.js',
  'catalog/iso27001.js',
  'catalog/gdpr.js',
  'catalog/hipaa.js',
  'catalog/cis-controls-8.js',
  'catalog/nis2.js',
  'catalog/nist-800-171.js',
  'catalog/ccpa-cpra.js',
  'catalog/coppa.js',
  'catalog/in-dpdp.js',
  'catalog/iso27018.js',
  'catalog/iso27701.js',
  'catalog/lgpd.js',
  'catalog/nist-privacy.js',
  'catalog/sg-pdpa.js',
  'catalog/pipeda.js',
  'catalog/pipl.js',
  'catalog/csa-ccm-4.js',
  'catalog/iso27017.js',
  'catalog/dora.js',
  'catalog/iso13485.js',
  'catalog/iso22000.js',
  'catalog/pci-dss-4.js',
  'catalog/tpn-mpa.js',
  'catalog/au-essential-eight.js',
  'catalog/bizsafe.js',
  'catalog/in-cert-in.js',
  'catalog/uk-cyber-essentials.js',
  'catalog/sg-cyber-essentials.js',
  'catalog/sg-cyber-trust.js',
  'catalog/glba-safeguards.js',
  'catalog/sox-itgc.js',
  'catalog/cobit-2019.js',
  'catalog/iso14001.js',
  'catalog/iso37001.js',
  'catalog/iso37301.js',
  'catalog/iso45001.js',
  'catalog/iso50001.js',
  'catalog/iso20000-1.js',
  'catalog/cmmi-3.js',
  'catalog/iso9001.js',
  'catalog/iso22301.js',
  'catalog/eu-ai-act.js',
  'catalog/iso42001.js',
  'catalog/wcag-2-2.js',
  'catalog/starter-controls.js',
  'manifest.webmanifest',
  'fonts/InterVariable-latin.woff2',
  'fonts/InterVariable-latin-ext.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'media/explainer-poster.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      // cache: 'reload' skips the HTTP cache, so a new version never stores files from the old one.
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('trustboard-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Serve from the cache straight away, and refresh the cached copy in the background.
// The explainer video (media/) is never cached: it is large, and browsers fetch it in ranges.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // The video is large and streamed in ranges, so it always comes from the network. Its poster image is kept offline.
  if (url.pathname.endsWith('.mp4')) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const key = request.mode === 'navigate' ? 'index.html' : request;
      const cached = await cache.match(key, { ignoreSearch: true });
      const network = fetch(request)
        .then((response) => {
          if (response.status === 200 && response.type === 'basic') cache.put(key, response.clone());
          return response;
        })
        .catch(() => cached);
      if (cached) {
        event.waitUntil(network.catch(() => {}));
        return cached;
      }
      return network.then((r) => r || Response.error());
    }),
  );
});

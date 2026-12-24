// Offline support: keeps a copy of the app so it opens without internet.
// Written by scripts/offline.mjs from the files the pages load. Run it after changing the app.
const VERSION = 'covenara-v2.0.1-f748baba';
const SHELL = [
  './',
  'app.js',
  'catalog/au-essential-eight.js',
  'catalog/bizsafe.js',
  'catalog/ccpa-cpra.js',
  'catalog/cis-controls-8.js',
  'catalog/cmmi-3.js',
  'catalog/cobit-2019.js',
  'catalog/coppa.js',
  'catalog/csa-ccm-4.js',
  'catalog/dora.js',
  'catalog/eu-ai-act.js',
  'catalog/gdpr.js',
  'catalog/glba-safeguards.js',
  'catalog/hipaa.js',
  'catalog/in-cert-in.js',
  'catalog/in-dpdp.js',
  'catalog/index.js',
  'catalog/iso13485.js',
  'catalog/iso14001.js',
  'catalog/iso20000-1.js',
  'catalog/iso22000.js',
  'catalog/iso22301.js',
  'catalog/iso27001.js',
  'catalog/iso27017.js',
  'catalog/iso27018.js',
  'catalog/iso27701.js',
  'catalog/iso37001.js',
  'catalog/iso37301.js',
  'catalog/iso42001.js',
  'catalog/iso45001.js',
  'catalog/iso50001.js',
  'catalog/iso9001.js',
  'catalog/lgpd.js',
  'catalog/nis2.js',
  'catalog/nist-800-171.js',
  'catalog/nist-csf-2.js',
  'catalog/nist-privacy.js',
  'catalog/pci-dss-4.js',
  'catalog/pipeda.js',
  'catalog/pipl.js',
  'catalog/sg-cyber-essentials.js',
  'catalog/sg-cyber-trust.js',
  'catalog/sg-pdpa.js',
  'catalog/soc2.js',
  'catalog/sox-itgc.js',
  'catalog/starter-controls.js',
  'catalog/tpn-mpa.js',
  'catalog/uk-cyber-essentials.js',
  'catalog/wcag-2-2.js',
  'demo.js',
  'fonts/InterVariable-latin-ext.woff2',
  'fonts/InterVariable-latin.woff2',
  'fx.js',
  'glass.css',
  'guide.js',
  'guides/compliance-checklist-for-startups.html',
  'guides/soc-2-vs-iso-27001.html',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'manifest.webmanifest',
  'media/explainer-poster.jpg',
  'media/explainer.vtt',
  'model.js',
  'report.js',
  'store.js',
  'styles.css',
  'suite.css',
  'suite.js',
  'theme.js',
];
// ---- end of the generated part

const APP = VERSION.slice(0, VERSION.indexOf('-v') + 2);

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
      // Only this app's old copies: the other apps live on the same address and share this storage.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(APP) && k !== VERSION && !k.endsWith('inbox')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Answers from the saved copy, all from one version, so old and new files never mix. A new version
// arrives as a new sw.js, which the browser looks for each time the app opens.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // The video is large and streamed in ranges, so it always comes from the network.
  if (request.method !== 'GET' || request.headers.has('range') || url.pathname.endsWith('.mp4')) return;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      try {
        return await fetch(request);
      } catch {
        return (request.mode === 'navigate' && (await cache.match('index.html'))) || Response.error();
      }
    }),
  );
});

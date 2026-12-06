import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Il service worker: tutto il gioco in cache alla prima visita, poi si gioca senza rete.
// Il nome della cache contiene lo scope: due copie del gioco sullo stesso dominio non si cancellano a vicenda.
const SW = `const PREFIX = 'outstanding-' + self.registration.scope + '-';
const CACHE = PREFIX + '__HASH__';
const cached = (req) =>
  caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true, ignoreVary: true }));
const FILES = __FILES__;
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    // ignoreVary: il server può rispondere con «Vary: Origin» e la cache non troverebbe i file.
    cached(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).catch(() =>
          e.request.mode === 'navigate' ? cached('./') : Response.error(),
        ),
    ),
  );
});
`;

function offline(): Plugin {
  return {
    name: 'outstanding-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const files = new Set(['./']);
      for (const [name, chunk] of Object.entries(bundle)) {
        if (name === 'index.html') {
          // La pagina non ha un nome con impronta: conta il suo contenuto.
          hash.update(chunk.type === 'asset' ? String(chunk.source) : '');
          continue;
        }
        files.add(name);
      }
      const dir = new URL('./public/', import.meta.url);
      for (const name of readdirSync(dir)) {
        if (name.startsWith('.')) continue;
        files.add(name);
        hash.update(readFileSync(new URL(name, dir)));
      }
      const list = [...files].sort();
      hash.update(list.join('|'));
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: SW.replace('__HASH__', hash.digest('hex').slice(0, 12)).replace(
          '__FILES__',
          JSON.stringify(list),
        ),
      });
    },
  };
}

export default defineConfig({
  // Percorsi relativi: il gioco funziona in qualunque cartella lo si pubblichi.
  base: './',
  plugins: [offline()],
});

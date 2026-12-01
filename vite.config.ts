import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function offlineApp(): Plugin {
  return {
    name: 'caselook-offline-app',
    apply: 'build',
    async closeBundle() {
      const directory = fileURLToPath(new URL('./dist/', import.meta.url));
      const notices = await Promise.all(
        [
          'THIRD_PARTY_NOTICES.md',
          'node_modules/react/LICENSE',
          'node_modules/react-dom/LICENSE',
          'node_modules/lucide-react/LICENSE',
          'node_modules/@fontsource-variable/dm-sans/LICENSE',
          'node_modules/@fontsource-variable/jetbrains-mono/LICENSE',
        ].map(
          async (path) =>
            `\n\n--- ${path} ---\n\n${await readFile(new URL(path, import.meta.url), 'utf8')}`,
        ),
      );
      await writeFile(`${directory}NOTICE.txt`, notices.join(''));
      const files: string[] = [];
      async function collect(relative: string) {
        for (const entry of await readdir(`${directory}${relative}`, { withFileTypes: true })) {
          const path = `${relative}${entry.name}`;
          if (entry.isDirectory()) {
            await collect(`${path}/`);
          } else if (entry.name !== 'sw.js') {
            files.push(path);
          }
        }
      }
      await collect('');
      files.sort();
      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(await readFile(`${directory}${file}`));
      }
      const version = hash.digest('hex').slice(0, 16);
      const worker = `
const PREFIX = 'afterlook:' + self.registration.scope + ':';
const CACHE = PREFIX + ${JSON.stringify(version)};
const FILES = ${JSON.stringify(files)}.map(path => new URL(path, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) {
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      const shell = await cache.match(new URL('index.html', self.registration.scope).href);
      if (shell) {
        return shell;
      }
    }
    const saved = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
    if (saved) {
      return saved;
    }
    return fetch(request);
  })());
});
`;
      await writeFile(`${directory}sw.js`, worker.trim());
      console.log(`Offline cache: ${files.length} local files, version ${version}`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offlineApp()],
  worker: { format: 'es' },
  build: {
    // cubing.js module workers cannot use Vite's DOM-only preload helper or import the UI bundle.
    modulePreload: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('/node_modules/cubing/') &&
            !id.includes('search-worker-entry') &&
            !id.includes('/inside-')
          ) {
            return 'cube-core';
          }
        },
      },
    },
  },
  server: { port: 5180, strictPort: true },
  preview: { port: 4180, strictPort: true },
});

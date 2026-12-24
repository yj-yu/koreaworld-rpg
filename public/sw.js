// Keeps the files of the last visits on the device, so that a second visit and a visit after a publish load only what changed.
// SWITCH OFF: set ON to false and publish. Each device then deletes its copies and this worker on its next visit. Never delete this
// file and never give it another address: browsers would go on using the version they have. One device: open the game with ?sw=0.
const ON = true;

// Only addresses with a key of the content are kept (lib/x.js?AbC123, chunks/c_0_0.bin?AbC1, assets/x-12345678.js), and only when the bytes
// fit the key. The page, *.id, sounds, films, other sites and everything without a key never come from here, so no wrong version can.
const NAME = 'koop-files-1', INDEX = 'sw-index', BASE = new URL('./', location.href).href;
// Two ways to write a key: six (or for map tiles four) characters of the hash, and the older ?v= with ten hex digits of it.
const KEY = /[?&](v=[0-9a-f]{10}|[\w-]{4,6})$/, HASHED = /^assets\/[^?/]+-[\w-]{8}\.(?:js|css|json)$/, TYPE = /\.(?:js|css|json|bin|fmb|glb|kpl|webp)\?/;
// The address inside the game folder, or '' when it is not kept.
const own = url => {
  const a = url.startsWith(BASE) ? url.slice(BASE.length) : '';
  return HASHED.test(a) || TYPE.test(a) && KEY.test(a) ? a : '';
};
const plain = a => a.replace(KEY, '');

async function fits(a, bytes) {
  if (HASHED.test(a)) return true;
  const key = KEY.exec(a)[1];
  // Built modules carry their key on the last line, because it also covers the files they name (scripts/vite-public-modules.mjs).
  if (/\.js\?/.test(a) && new TextDecoder().decode(bytes.subarray(-key.length - 3)) === '\n//' + key) return true;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (key.startsWith('v=')) return key === 'v=' + Array.from(hash.subarray(0, 5), n => n.toString(16).padStart(2, '0')).join('');
  return btoa(String.fromCharCode(...hash.subarray(0, 6))).replaceAll('+', '-').replaceAll('/', '_').startsWith(key);
}

// Files that a kept module names with a key. Workers load them where the page does not see it.
function named(a, bytes) {
  if (!/\.js(?:\?|$)/.test(a)) return [];
  const out = [];
  for (const [, ref] of new TextDecoder().decode(bytes).matchAll(/["'`](\.{0,2}[\w./-]+\.(?:js|css|json|bin|webp)(?:\?[\w-]{4,6})?)["'`]/g))
    for (const base of new Set([BASE + a, BASE])) { const b = own(new URL(ref, base).href); if (b) out.push(b); }
  return out;
}

const seen = new Set(); // what workers asked for since the last round
const pause = ms => new Promise(done => setTimeout(done, ms));

// One round after play has begun: takes the files of this visit out of the browser's own cache, never from the network, one at a time.
async function keep(list, room) {
  const cache = await caches.open(NAME);
  // address -> bytes, the longest unused first
  let index; try { index = new Map(await (await cache.match(INDEX)).json()); } catch { index = new Map(); }
  const have = new Set((await cache.keys()).map(r => own(r.url)).filter(Boolean));
  index = new Map([...[...have].filter(a => !index.has(a)).map(a => [a, 1e5]), ...[...index].filter(([a]) => have.has(a))]);
  let held = 0; for (const n of index.values()) held += n;
  const { quota = Infinity, usage = 0 } = await navigator.storage?.estimate?.().catch(() => ({})) ?? {};
  room = Math.min(room, held + (quota - usage) / 2);
  const save = () => cache.put(INDEX, new Response(JSON.stringify([...index])));
  const drop = async a => { held -= index.get(a) || 0; index.delete(a); have.delete(a); await cache.delete(a); };
  const used = new Set(), paths = new Map([...index.keys()].map(a => [plain(a), a]));
  const trim = async limit => { for (const a of [...index.keys()]) { if (held <= limit) return true; if (!used.has(a)) await drop(a); } return held <= limit; };
  const wanted = new Set([...list.map(own), ...seen]); wanted.delete(''); seen.clear();
  let n = 0;
  for (const a of wanted) {
    if (index.has(a)) { const size = index.get(a); index.delete(a); index.set(a, size); used.add(a); continue; }
    try {
      const r = await fetch(BASE + a, { cache: 'only-if-cached', mode: 'same-origin' });
      if (r.status !== 200 || r.redirected) continue;
      const copy = r.clone(), bytes = new Uint8Array(await copy.arrayBuffer());
      if (!await fits(a, bytes)) continue;
      const before = paths.get(plain(a));
      if (before && before !== a) await drop(before);
      if (!await trim(room - bytes.length)) continue;
      await cache.put(BASE + a, r);
      index.set(a, bytes.length); used.add(a); have.add(a); paths.set(plain(a), a); held += bytes.length;
      for (const b of named(a, bytes)) wanted.add(b);
    } catch (e) {
      if (e?.name === 'QuotaExceededError') { await trim(held / 2); break; }
      // Not in the browser's cache: the next visit brings it.
    }
    if (++n % 8 === 0) await pause(60);
    if (n % 200 === 0) await save();
  }
  await save();
}

// A look into the store. A device whose storage hangs gets the file from the network.
const look = request => Promise.race([caches.match(request, { cacheName: NAME }), pause(2000)]).catch(() => {});

self.addEventListener('install', event => {
  self.skipWaiting();
  if (!ON) return;
  // The browser itself looks files up, without starting this worker. Where it cannot, the worker is not installed: every
  // file would have to pass through it, and nothing has been measured there.
  if (!event.addRoutes) throw new Error('no static routes');
  event.waitUntil(event.addRoutes([
    { condition: { requestMode: 'navigate' }, source: 'network' },
    { condition: { requestMethod: 'GET', urlPattern: new URLPattern({ baseURL: BASE, pathname: new URL(BASE).pathname + '*', search: '*' }) }, source: { cacheName: NAME } },
  ]));
});
self.addEventListener('activate', event => {
  if (!ON) event.waitUntil(caches.delete(NAME).then(() => self.registration.unregister()));
});
// Only requests of web workers still come here, the routes above do not reach them.
self.addEventListener('fetch', event => {
  const { request } = event, a = ON && request.method === 'GET' && !request.headers.has('range') && own(request.url);
  if (!a) return;
  seen.add(a);
  event.respondWith(look(request).then(hit => hit || fetch(request)));
});
let turn = Promise.resolve();
self.addEventListener('message', event => {
  const { files, room } = event.data || {};
  if (ON && Array.isArray(files)) event.waitUntil(turn = turn.then(() => keep(files, room)).catch(() => {}));
});

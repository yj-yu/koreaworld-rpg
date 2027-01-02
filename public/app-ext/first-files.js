// The files of the first minute, asked for in the order the player notices them: the own body and the people, then
// the cars, then everything else that stands in the street (street-files.js). It begins on the start screen, where the line is free. The modules ask for the same addresses later and
// find them in the browser's cache, so nothing here is ever needed for the game to work.
// when(step, max) lets something else wait for its turn: 'body' and 'cars' mean those files are in, 'calm' that all of them and the
// city around the player are. max is the longest wait in ms, counted from the call: on a line that never gets quiet everything still comes.
const B = document.baseURI, at = f => new URL(f, B).href, low = { priority: 'low' };
const wait = ms => new Promise(ok => setTimeout(ok, ms));

let seoulStart = false;
export function warmGround(load) {
  // The ground waits for the airfields. Ask for their whole chain of modules in one step.
  for (const f of ['airports/runtime', 'airports/sites', 'airports/seats', 'airports/cabin', 'app-ext/interior-kit', 'metro/metro-clock']) load(f + '.js').catch(() => {});
}

// Optional prefetch. Use the streamer's coordinates and keys, including the
// terrain halo across a tile edge. On a regional start the local atlas lists
// the available 16 km packs. Nothing here changes terrain or admits travel.
export async function streetTiles(manifest, sx, sz, { prefix, suffix, ahead, firstAtlas, hd, n3, chunkKey, chunkTerrainOffsets, terrainTileKey }) {
  ahead('data/seoul-crossings.bin');
  ahead('data/sign-brands.json');
  // Four corners reach every pack of road markings for the first nine tiles.
  hd.then(h => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) h.hdChunk({ tx: sx + a, tz: sz + b });
  }).catch(() => {});

  seoulStart = !!manifest.chunks[chunkKey(sx, sz)];
  if (!seoulStart) {
    import(at('app-ext/korea-stream.js')).catch(() => {});
    import(at('app-ext/earcut.js')).catch(() => {});
    import(at('app-ext/campus-ground.js')).catch(() => {});
    ahead('data/korea-overview.bin');
    const atlas = await ahead('data/korea-atlas.json');
    if (!atlas) return;
    const catalog = firstAtlas ? firstAtlas(atlas) : JSON.parse(new TextDecoder().decode(atlas)), keys = new Set();
    for (const a of [-2, 2]) for (const b of [-2, 2]) keys.add([(sx + a) >> 5, (sz + b) >> 5].join());
    for (const n of ['r', 'xw', 'lc', 'sg', 'm']) {
      const pairs = catalog[n + 'Tiles'] || [];
      for (let i = 0; i < pairs.length; i += 2) {
        const x = pairs[i], z = pairs[i + 1];
        if (!keys.has([x, z].join())) continue;
        const version = n === 'sg' && document.documentElement?.dataset?.sg;
        if (version && /^[a-f0-9]{12}$/.test(version)) ahead(at(`korea/sp${version}_${x}_${z}.bin`));
        else ahead(`korea/${n}_${x}_${z}.bin`);
      }
    }
    return;
  }

  const { tiles = [], template = prefix + suffix } = manifest.terrain || {}, own = new Set(tiles);
  const tile = u => ahead(u, manifest.tileKey?.(u.slice(prefix.length)));
  // Request the nine visible tiles before their neighbours. Together
  // they cover 5 by 5, with no need to ask for the centre nine times.
  n3((a, b) => {
    const m = manifest.chunks[chunkKey(sx + a, sz + b)];
    if (!m) return;
    tile(prefix + m.file);
    if (m.sFile) tile(prefix + m.sFile);
    for (const [c, d] of chunkTerrainOffsets(m.tx, m.tz)) {
      const tx = Math.floor(m.tx / 2) + c, tz = Math.floor(m.tz / 2) + d;
      if (own.has(terrainTileKey(tx, tz))) tile(template.replace('{tx}', tx).replace('{tz}', tz));
    }
  });
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    if (Math.abs(a) < 2 && Math.abs(b) < 2) continue;
    const m = manifest.chunks[chunkKey(sx + a, sz + b)];
    if (m) tile(prefix + m.file);
  }
}

const read = async (f, as) => {
  const r = await fetch(at(f), low);
  if (!r.ok) throw Error(f + ' ' + r.status);
  return as === 'json' ? r.json() : void await r.arrayBuffer(); // read to the end, or the cache keeps nothing
};
// A module with everything it imports, as files only. Running it here could be too early: many need what the bundle hands over first.
// The build writes everything behind a module into chains. Without that list each level of imports costs another trip to the server.
const chains = {};
const seen = new Set();
async function code(url) {
  if (seen.has(url)) return;
  seen.add(url);
  const behind = (chains[url.slice(at('').length)] || []).map(f => code(at(f)));
  const text = await (await fetch(import.meta.resolve(url), low)).text();
  await Promise.allSettled([...behind, ...[...text.matchAll(/(?:from|import)\s*["'`](\.[^"'`]+)["'`]/g)].map(m => code(new URL(m[1], url).href))]);
}
const all = list => Promise.allSettled(list.map(f => /\.js$/.test(f) ? code(at(f)) : read(f)));

async function people() {
  const [{ wanted }, { createShelf }] = await Promise.all([import(at('people/switch.js')), import(at('people/pack.js'))]);
  if (!wanted()) return;
  const drawing = all(['people/player.js', 'people/stage.js']);
  const shelf = await createShelf('people-packs/').ready, f = (n, type, small) => 'people-packs/' + shelf.path(n, type, small);
  await all([...['hairline', 'marks', 'strand', 'close', 'eye', 'weave-pores'].map(n => f(n, 'webp', true)), f('faces', 'kpl')]);
  await Promise.all([drawing, all([f('body-f', 'kpl'), f('body-m', 'kpl')])]);
}

const busy = () => { const s = globalThis.__game?.streamer?.stats?.(); return !s || s.inFlight || s.queued; };
const done = {}, step = {}, has = {};
export const arrived = k => !!has[k]; // the files of a step are on the device
let quiet;
for (const k of ['body', 'cars']) step[k] = new Promise(ok => { done[k] = ok; });
async function calm() {
  await step.cars;
  for (let i = 0; i < 150 && busy(); i++) await wait(400); // one look at the city for all who wait, for a minute at most
}
export const when = (k, max) => Promise.race([k === 'calm' ? quiet ||= calm() : step[k], wait(max)]);

// The modules of the street ask for their tables one after the other, each a trip to the server. Here they come side by side,
// a few dozen at a time so that the tiles of the city keep their place in the line.
async function street() {
  const [{ files }, { wanted }] = await Promise.all([import(at('app-ext/street-files.js')), import(at('people/switch.js'))]);
  // The Seoul stop survey is requested on approach by traffic. Do not
  // spend the optional warmup on it before we even know the start tile.
  const left = files.filter(f => f === 'data/seoul-transit-points.bin'
    ? seoulStart : wanted() || !f.startsWith('people/')).values();
  await Promise.all(Array.from({ length: 32 }, async () => { for (const f of left) await all([f]); }));
}

const built = !!document.querySelector('script[type=importmap]'); // the start pack of the cars is made by the build
let begun;
export const start = () => begun ||= (async () => {
  globalThis.__koopWhen = when;
  // The module may arrive after a quick tap or a restored tab has
  // already started. The click handler disables the button immediately.
  if (navigator.connection?.saveData) {
    const button = document.getElementById('start');
    if (!button) return;
    if (!button.disabled) await new Promise(ok => button.addEventListener('click', ok, { once: true }));
  }
  // The citizen on the button, found by the home tile (npc/census-return.js).
  const bs = globalThis.__bootSpawn, home = /^census:/.test(bs?.u) && /^-?\d+_-?\d+$/.test(bs.cell) ? ['population-v1/index.bin', `population-v1/${bs.cell}.bin`] : [];
  const jobs = {
    // What npc-spawn.js run() goes through for the citizen on the button. The own body and the citizens wear the same packs.
    body: () => Promise.allSettled([all(['npc/npc-spawn.js', 'npc/npc-ui.js', 'npc/census-return.js', 'npc/npc-life.js', 'nav/nav.js', 'god/body.js', 'god/descend.js', 'data/npc/life.json', 'avatar/avatar.js', 'avatar/avatar-style.css', 'avatar-assets/manifest.json', 'npc/npc.js',
      'data/npc/seoul-citizens.json', 'data/npc/templates.json', 'data/npc/routines.json', 'models/citizens/manifest.json', 'data/citizens/capacity.bin', 'data/citizens/curves.json', 'avatar-assets/motion.bin', ...home]), people()]),
    cars: () => all([built ? 'models/traffic-core.fmb' : 'models/traffic-pack.fmb', 'data/traffic-meta.json', 'data/road-links.json', 'data/side-roads.json']),
    street,
  };
  for (const k in jobs) {
    // After a quick press or a lost tab, give the chosen street the line.
    // Leave the optional city-wide warmup to the ordinary on-demand loaders.
    if (k === 'street' && (globalThis.__koopLean || document.getElementById?.('start')?.disabled)) continue;
    try { await jobs[k](); } catch (e) { console.warn('[first files]', e); }
    has[k] = true;
    done[k]?.();
  }
})();

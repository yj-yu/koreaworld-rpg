// node scripts/clear-convenience-fronts.mjs [--check | --write] [--all | tx,tz ...]
// Supply the 500 m sign chunks that changed. With no keys, check the shop
// supplement. A full street bake calls the same test for the whole city.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import './lib/node-shim.mjs';
import './lib/world-static.mjs';
import { nearBuilder } from './lib/near-builder.mjs';
import { keepTileRows, storeIndex } from './lib/convenience-clearance.mjs';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';
import { chunkTerrainOffsets, n3, pointInPoly, sampleTri } from '../src/streamer.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { planChunkSigns, setSignBrands, setSignFaces } from '../src/signs.js';
import { SEOUL_ORIGIN as O, SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';

const path = file => new URL('../public/' + file, import.meta.url);
const read = f => fs.readFileSync(path(f)), json = f => JSON.parse(read(f)), buf = f => new Uint8Array(read(f)).buffer;
const catalog = json('data/rooftop-props-meta.json'), slot = catalog.files.indexOf('seoul-convenience-front');
if (slot < 0) throw Error('Wrong convenience store slot');

// Match streamer.sCtx, including the shop windows and modelled buildings.
// A board may move when its neighbours disappear at a lower sign limit.
export async function blockedStores(rows, keys, visit) {
  const map = json('chunks/manifest.json'), data = await loadWorkerData(p => p);
  if (!data.tables || !data.community || !data.bldgColors.length) throw Error('Incomplete shop inputs');
  const { brands, look } = json('data/sign-brands.json');
  setSignBrands(brands, look);
  const exclusions = SEOUL_HERO_LANDMARKS.map(l =>
    heroLandmarkExclusion(l, lo => (lo - O.lon) * O.kx, la => (O.lat - la) * O.kz));
  const build = await nearBuilder(map.grid, decodeTerrainOverview(buf(map.terrain.overview)), data);
  const mark = storeIndex(rows, slot), blocked = new Set();
  const own = new Set(map.terrain.tiles);
  for (const key of keys || Object.keys(map.chunks)) {
    const c = map.chunks[key];
    if (!c) throw Error('Unknown chunk ' + key);
    const shops = shopRows(data.commSigns.get(key), c.sFile && json('chunks/' + c.sFile));
    if (!shops?.length) continue;
    const { tx, tz } = c, nbBufs = [];
    n3((a, b) => {
      const n = map.chunks[[tx + a, tz + b]];
      if ((a || b) && n) nbBufs.push(buf('chunks/' + n.file));
    });
    const buffers = chunkTerrainOffsets(tx, tz).map(([a, b]) => {
      const x = (tx >> 1) + a, z = (tz >> 1) + b;
      return own.has(x + ',' + z) ? buf(map.terrain.template.replace('{tx}', x).replace('{tz}', z)) : null;
    });
    if (!buffers[0]) throw Error('Missing terrain at ' + key);
    const tiles = buffers.filter(Boolean).map(b => decodeTerrainTile(b, 1));
    const heightAt = (x, z) => {
      const m = tiles.find(t => t.tx === Math.floor(x / 1000) && t.tz === Math.floor(z / 1000)) || tiles[0];
      return sampleTri(m.heights, m.n, m.n, m.x0, m.z0, m.cell, x, z, m.cover);
    };
    const { shop, coll } = await build(key, buf('chunks/' + c.file), buffers[0], { nbBufs, extraDemBufs: buffers.slice(1).filter(Boolean) });
    const x = tx * 500, z = tz * 500;
    const near = exclusions.filter(l => l && l.x > x - 200 && l.x < x + 700 && l.z > z - 200 && l.z < z + 700);
    const models = look.models;
    for (let i = 0; i < models?.length; i += 3) if (Math.abs(models[i] - x - 250) < 400 && Math.abs(models[i + 1] - z - 250) < 400)
      near.push({ x: models[i], z: models[i + 1], r: models[i + 2] });
    const ctx = { shop, blds: coll, pip: pointInPoly, heightAt, signFaces: data.signFaces.get(key),
      signMountCm: map.signMountCm?.[key], rooms() {},
      plain: q => !near.some(l => inHeroLandmarkExclusion(l, (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2)) };
    for (const maxSigns of [400, 1200]) for (const faces of [false, true]) {
      setSignFaces(faces);
      const items = planChunkSigns(shops, { ...ctx, maxSigns });
      mark(items, blocked, shop?.uv);
      visit?.(key, maxSigns, faces, items, blocked);
    }
  }
  return blocked;
}

// Keep original ordering and all non-store rows, including the source-only
// part labels. Compare both copies before writing any touched tile.
export function applyStoreClearance(rows, blocked, write) {
  if ([...blocked].some(row => row[0] !== slot)) throw Error('Unexpected prop in convenience clearance');
  const tileOf = r => Math.floor(r[1] / 1000) + '_' + Math.floor(r[3] / 1000);
  const edited = new Map([...blocked].map(r => [tileOf(r), []]));
  for (const r of rows) edited.get(tileOf(r))?.push(r);
  const files = [];
  for (const [tile, source] of edited) {
    const file = 'chunks/bake_' + tile + '.json';
    const before = read(file).toString();
    const keep = keepTileRows(source, JSON.parse(before), blocked, file);
    if (!keep.length) throw Error('Empty tile, regenerate with bake-street-props.mjs');
    files.push([file, keep, before]);
  }
  console.log('Convenience fronts overlapping shops', blocked.size, 'tiles', edited.size);
  if (!write || !blocked.size) return;
  const kept = rows.filter(r => !blocked.has(r));
  if (rows.length - kept.length !== blocked.size) throw Error('Mismatched convenience clearance');
  files.push(['chunks/bake.json', kept, JSON.stringify(rows)]);
  // Share the short write lock used by bakeSlot. The scan can take many
  // minutes. Never overwrite slots written in the meantime.
  const lock = path('chunks/.bake.lock');
  fs.mkdirSync(lock);
  try {
    for (const [f, , before] of files) if (read(f).toString() !== before) throw Error('Bake changed, retry');
    for (const [f, data] of files) {
      fs.writeFileSync(path(f + '.tmp'), JSON.stringify(data));
      fs.renameSync(path(f + '.tmp'), path(f));
    }
  } finally {
    fs.rmdirSync(lock);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), write = args.includes('--write');
  const keys = args.filter(a => /^-?\d+,-?\d+$/.test(a));
  if (write && args.includes('--check') || keys.length && args.includes('--all') ||
      args.some(a => !keys.includes(a) && !['--check','--write','--all'].includes(a))) throw Error('Expected [--check | --write] [--all | tx,tz ...]');
  if (json('chunks/bake-meta.json').names[slot] !== catalog.files[slot]) throw Error('Wrong baked store slot');
  const rows = json('chunks/bake.json');
  const use = args.includes('--all') ? null : keys.length ? keys : Object.keys((await import('./add-street-shops.mjs')).additions);
  const blocked = await blockedStores(rows, use);
  applyStoreClearance(rows, blocked, write);
  if (blocked.size && args.includes('--check')) process.exitCode = 1;
}

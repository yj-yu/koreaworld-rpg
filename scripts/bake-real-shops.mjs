#!/usr/bin/env node
// Houses and industrial buildings that really hold a shop get shop fronts on the street. Other factories keep their plain wall,
// and other houses in Seoul open only on wide roads (elsewhere, with no list, the worker still guesses).
// Source: the shop list of each Seoul chunk (s_*.json). Houses count with food (0) and services such as hairdressers and estate agents (4),
// not with retail alone (1): many of those are mail-order sellers registered at home. Factories count with food and retail.
// Many shop points stand on the street face, just outside: those go to the nearest wall within 2 m, whatever kind of building it belongs to.
// Writes data/real-shops.json: { "tx,tz": [step, step, ...] }. The running sum of the steps, starting at -1, gives the index of each building.
// A chunk with shops but no such building keeps an empty row, so that nothing is guessed there. Rerun after a chunk rebuild: tests/real-shops.mjs checks it.
// Usage: node scripts/bake-real-shops.mjs [--check], then node scripts/gen-worker-tables.mjs
import fs from 'node:fs';
import path from 'node:path';
import { inside, retainedLobbies } from './lib/shop-lobbies.mjs';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHUNKS = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'data/real-shops.json');
const { chunks, origin, roofParts = {} } = JSON.parse(fs.readFileSync(path.join(CHUNKS, 'manifest.json'), 'utf8')), KINDS = { 1: [0, 4], 2: [0, 4], 3: [0, 1, 4], 4: [0, 4], 6: [0, 1] }, cache = new Map();
const shops = key => {
  if (!cache.has(key)) cache.set(key, chunks[key]?.sFile ? JSON.parse(fs.readFileSync(path.join(CHUNKS, chunks[key].sFile), 'utf8')).filter(s => [0, 1, 4].includes(s[3])) : []);
  return cache.get(key);
};
const tiles = new Map(), decode = key => {
  if (!tiles.has(key)) {
    const raw = fs.readFileSync(path.join(CHUNKS, chunks[key].file));
    tiles.set(key, decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)));
    if (tiles.size > 200) tiles.delete(tiles.keys().next().value);
  }
  return tiles.get(key);
};
const toWall = (x, z, p) => toLine(x, z, p, p.length - 2);
const toLine = (x, z, p, last = 0) => {
  let best = Infinity;
  for (let i = last ? 0 : 2, j = last; i < p.length; j = i, i += 2) {
    const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz));
  }
  return best;
};

// A point outside the expanded bounds cannot meet the distance test.
// Only narrow the candidates here. The original polygon and line tests
// below still decide, including on the boundaries of cells.
const bounds = pts => pts.reduce((b, v, i) => { const a = i & 1; b[a] = Math.min(b[a], v); b[a + 2] = Math.max(b[a + 2], v); return b; }, [Infinity, Infinity, -Infinity, -Infinity]);
function grid() {
  const cells = new Map(), cell = x => Math.floor(x / 32), empty = [];
  function add([x0, z0, x1, z1], pad, item) {
    for (let x = cell(x0 - pad); x <= cell(x1 + pad); x++) {
      for (let z = cell(z0 - pad); z <= cell(z1 + pad); z++) {
        const key = x + ',' + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(item);
      }
    }
  }
  return { add, at: (x, z) => cells.get(cell(x) + ',' + cell(z)) || empty };
}

// Private academies are registered as schools (4): a small footprint tells them from real ones. Flats (1) are often a registered address only,
// so just the mixed towers with several places to eat or services open.
const enough = { 1: ({ n }) => n > 3, 4: ({ box }) => (box[2] - box[0]) * (box[3] - box[1]) < 900,
  // Shops (3) open onto roads anyway. The list adds those that only a footpath reaches.
  3: ({ pts, roads }) => !walls(pts).some(([x, z]) => roads.at(x, z).some(r => toLine(x, z, r.pts) < r.w / 2 + 12)) };
const walls = p => { const out = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; if (Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) >= 3) out.push([(p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2]); } return out; };

// Buildings under a model of their own already have their entrances and shop fronts.
const data = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
const { meta } = data('landmarks-meta.json'), places = new Map([...data('world-static.json').heroLandmarks, ...meta].filter(m => m.lat).map(m => [m.id, m]));
const lobbies = retainedLobbies(roofParts, key => chunks[key]?.file && decode(key).buildings);
const landmarks = grid();
for (const model of meta) {
  if (!model.glb || !places.has(model.id)) continue;
  const { lon, lat } = places.get(model.id);
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  if (lobbies.covers(model, x, z)) continue;
  const r = Math.min(model.r || 20, 60);
  landmarks.add([x, z, x, z], r, [x, z, r]);
}
function modelled(key, i, [x0, z0, x1, z1]) {
  if (roofParts[key]?.[i]) return !lobbies.has(key, i);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return landmarks.at(cx, cz).some(([x, z, r]) => Math.hypot(cx - x, cz - z) < r);
}

const table = {};
const found = {}, total = {};
for (const [key, c] of Object.entries(chunks)) {
  if (!c.b || !c.sFile) continue;
  const { buildings } = decode(key);
  // A building may reach over the edge of its chunk.
  const near = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => shops(`${c.tx + i},${c.tz + j}`)));
  const boxes = buildings.map(({ pts }) => bounds(pts));
  // Shops in the eight neighbouring chunks are candidates too. Index
  // every footprint, even those that cannot host a shop: a closer wall
  // must still win. Insert in building order to preserve distance ties.
  const plots = grid();
  boxes.forEach((box, i) => plots.add(box, 2, i));
  const holds = new Map();
  for (const [x, z, , kind] of near) {
    let best = -1, reach = 2;
    for (const i of plots.at(x, z)) {
      const b = boxes[i];
      if (x < b[0] - 2 || x > b[2] + 2 || z < b[1] - 2 || z > b[3] + 2) continue;
      const d = inside(x, z, buildings[i].pts) ? 0 : toWall(x, z, buildings[i].pts);
      if (d < reach) { best = i; reach = d; }
    }
    if (best >= 0 && KINDS[buildings[best].k]?.includes(kind)) holds.set(best, (holds.get(best) || 0) + 1);
  }
  const roads = grid();
  for (let x = c.tx - 1; x <= c.tx + 1; x++) for (let z = c.tz - 1; z <= c.tz + 1; z++) {
    const neighbour = x + ',' + z;
    if (!chunks[neighbour]?.file) continue;
    for (const r of decode(neighbour).roads) if (r.c < 7) roads.add(bounds(r.pts), r.w / 2 + 12, r);
  }
  const row = [];
  let last = -1;
  buildings.forEach(({ k }, i) => {
    if (!KINDS[k]) return;
    total[k] = (total[k] || 0) + 1;
    if (!holds.has(i) || enough[k] && !enough[k]({ n: holds.get(i), box: boxes[i], pts: buildings[i].pts, roads })) return;
    if (modelled(key, i, boxes[i])) return;
    row.push(i - last); last = i; found[k] = (found[k] || 0) + 1;
  });
  table[key] = row;
}
const text = JSON.stringify(table) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('data/real-shops.json is out of date: run node scripts/bake-real-shops.mjs, then node scripts/gen-worker-tables.mjs'); process.exit(1); }
} else fs.writeFileSync(OUT, text);
console.log(`[real shops] In Seoul ${found[2]} of ${total[2]} houses hold a restaurant or a service, ${found[6]} of ${total[6]} industrial buildings a restaurant or a shop`);
console.log(`[real shops] Also opened: ${found[1]} mixed towers, ${found[4]} academies, ${found[3]} commercial buildings that only a footpath reaches`);

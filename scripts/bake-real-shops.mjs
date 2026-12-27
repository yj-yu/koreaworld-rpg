#!/usr/bin/env node
// Houses and industrial buildings that really hold a shop get shop fronts on the street. Other factories keep their plain wall,
// and other houses in Seoul open only on wide roads (elsewhere, with no list, the worker still guesses).
// Source: the shop list of each Seoul chunk (s_*.json). Houses count with food (0) and services such as hairdressers and estate agents (4),
// not with retail alone (1): many of those are mail-order sellers registered at home. Factories count with food and retail.
// Many shop points stand on the street face, just outside: those go to the nearest wall within 2 m, whatever kind of building it belongs to.
// Along the covered market streets (public/props-ext/market-lanes.js) the ground floors are shops wall to wall: every house, shop building and
// workshop with a wall on such a street opens there, with a shop point of its own or not (estimate).
// Writes data/real-shops.json: { "tx,tz": [step, step, ...] }. The running sum of the steps, starting at -1, gives the index of each building.
// Shop buildings on an open yard have no road close to any wall. A negative entry ~w after such a building names the wall that opens anyway:
// a long one with free ground before it, on the side of the nearest road. So does the main street side of a building whose other walls open onto alleys only. That these buildings have a shop on that wall is an estimate.
// A wall that looks onto trees or grass is never named: nobody could walk up to a shop there.
// A chunk with shops but no such building keeps an empty row, so that nothing is guessed there. Rerun after a chunk rebuild: tests/real-shops.mjs checks it.
// Walls listed in data/shop-street-walls.json open whatever the tests say: somebody saw the shops there on a photograph.
// Usage: node scripts/bake-real-shops.mjs [--check], then node scripts/gen-worker-tables.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inside, retainedLobbies } from './lib/shop-lobbies.mjs';
import { decodeChunk } from '../src/chunk-decode.js';
import { green } from './lib/green-walls.mjs';
import { ALLEYS, LANES, laneDistance } from '../public/props-ext/market-lanes.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHUNKS = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'data/real-shops.json');
const { chunks, origin, roofParts = {} } = JSON.parse(fs.readFileSync(path.join(CHUNKS, 'manifest.json'), 'utf8')), KINDS = { 1: [0, 2, 4], 2: [0, 4], 3: [0, 1, 2, 4], 4: [0, 4], 6: [0, 1] }, cache = new Map();
const shops = key => {
  if (!cache.has(key)) cache.set(key, chunks[key]?.sFile ? JSON.parse(fs.readFileSync(path.join(CHUNKS, chunks[key].sFile), 'utf8')).filter(s => [0, 1, 2, 4].includes(s[3])) : []);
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
// so just the mixed towers with several places to eat, services or clinics (2) open. A clinic is never a mere address.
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
  // An inline exterior that retains the shop fronts owns no surrounding
  // lots. Its streaming radius can reach across the street.
  if (model.inline && model.keepShopFronts === true) continue;
  if (lobbies.covers(model, x, z)) continue;
  const r = Math.min(model.r || 20, 60);
  landmarks.add([x, z, x, z], r, [x, z, r]);
}
function modelled(key, i, [x0, z0, x1, z1]) {
  if (roofParts[key]?.[i]) return !lobbies.has(key, i);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return landmarks.at(cx, cz).some(([x, z, r]) => Math.hypot(cx - x, cz - z) < r);
}

// The road test of src/chunk-worker.js: does any wall of a shop building open by itself? Roads of the next chunk count up to class 4.
const seen = (lanes, x, z, most) => lanes.at(x, z).some(([r, own]) => r.c <= (own ? most : 4) && toLine(x, z, r.pts) < r.w / 2 + 2);
function yardWall({ pts: p, h }, listed, lanes, built) {
  let area = 0, best = -1, top = -Infinity, side = -1, most = -Infinity, open = false;
  for (let i = 0, n = p.length; i < n; i += 2) area += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = Math.hypot(dx, dz);
    if (L < 3) continue;
    const s = area < 0 ? -1 : 1, at = (d, t = .5) => [p[i] + dx * t + s * dz / L * d, p[i + 1] + dz * t - s * dx / L * d];
    const wide = h < 20 && ![4, 9, 14].some(d => built(...at(d))), road = (c, far) => seen(lanes, ...at(4), far) || seen(lanes, ...at(10), far) || seen(lanes, ...at(15), c) || wide && seen(lanes, ...at(22), c);
    if (road(3, 3)) return -1;
    if (road(4, listed ? 7 : 6)) { open = true; continue; }
    if (L < 5 || [1, 2.5, 5, 8].some(d => built(...at(d))) || green(at)) continue;
    const reach = c => Math.min(40, ...lanes.at(...at(5)).filter(([r]) => r.c <= c).map(([r]) => toLine(...at(5), r.pts))), main = reach(3), length = Math.min(L, 14);
    if (length - reach(9) * .4 > top) { top = length - reach(9) * .4; best = i / 2; }
    // Set back behind the pavement of a main street: this side opens even if another one opens onto an alley.
    if (listed && main < 30 && length - main * .4 > most) { most = length - main * .4; side = i / 2; }
  }
  return side < 0 && !open ? best : side;
}
// The end wall of a full shopping block on a corner: it looks over a pavement or forecourt onto a main road that is just too far for the road
// test of the worker. With six shops or more inside, that side is let as well (estimate).
function cornerWalls({ pts: p }, lanes, built) {
  let area = 0;
  const out = [], n = p.length;
  for (let i = 0; i < n; i += 2) area += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = Math.hypot(dx, dz), s = area < 0 ? -1 : 1;
    if (L < 8) continue;
    const at = (d, t = .5) => [p[i] + dx * t + s * dz / L * d, p[i + 1] + dz * t - s * dx / L * d];
    if ([1, 2.5, 5, 8, 12, 16].some(d => built(...at(d))) || [4, 10].some(d => seen(lanes, ...at(d), 7)) || seen(lanes, ...at(15), 4) || green(at)) continue;
    if ([20, 25, 30, 35].some(d => seen(lanes, ...at(d), 3))) out.push(i / 2);
  }
  return out;
}
// A wall on a market street: its middle is at most 2 m behind the edge of the roof.
const onMarket = pts => walls(pts).some(([x, z]) => LANES.some(({ w, line }) => laneDistance(x, z, line) < w / 2 + 2));
// Walls on a covered alley without a stored road: at least 3 m long, both ends beside the alley.
const alleyWalls = p => {
  const out = [], by = (x, z) => ALLEYS.some(({ w, line }) => laneDistance(x, z, line) < w / 2 + 2.5);
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, at = t => [p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t];
    if (Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) >= 3 && [.1, .5, .9].filter(t => by(...at(t))).length > 1) out.push(i / 2);
  }
  return out;
};

const PHOTO = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/shop-street-walls.json'), 'utf8')).walls;
const table = {};
let yards = 0, corners = 0;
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
  const roads = grid(), lanes = grid(), lots = grid();
  for (let x = c.tx - 1; x <= c.tx + 1; x++) for (let z = c.tz - 1; z <= c.tz + 1; z++) {
    const neighbour = x + ',' + z;
    if (!chunks[neighbour]?.file) continue;
    const own = neighbour === key, around = decode(neighbour);
    for (const r of around.roads) {
      if (r.c < 7) roads.add(bounds(r.pts), r.w / 2 + 12, r);
      lanes.add(bounds(r.pts), 34, [r, own]);
    }
    for (const { pts } of around.buildings) lots.add(bounds(pts), 0, pts);
  }
  const row = [];
  let last = -1;
  const built = (x, z) => lots.at(x, z).some(pts => inside(x, z, pts));
  buildings.forEach((b, i) => {
    const { k } = b, photo = PHOTO[`${key}/${i}`];
    if (photo) { row.push(i - last, ...photo.map(w => ~w)); last = i; return; }
    if (!KINDS[k]) return;
    total[k] = (total[k] || 0) + 1;
    const alley = [2, 3, 6].includes(k) ? alleyWalls(b.pts) : [];
    const listed = [2, 3, 6].includes(k) && onMarket(b.pts) || alley.length > 0 || holds.has(i) && (!enough[k] || enough[k]({ n: holds.get(i), box: boxes[i], pts: b.pts, roads }));
    // The model of the covered alley holds its roof and stalls, not the houses beside it.
    if (!listed && k !== 3 || (alley.length ? roofParts[key]?.[i] && !lobbies.has(key, i) : modelled(key, i, boxes[i]))) return;
    const wall = listed || k === 3 ? yardWall(b, listed, lanes, built) : -1;
    // Buildings with a model have their signs measured on their own walls already.
    const corner = k === 3 && holds.get(i) > 5 && !roofParts[key]?.[i] ? cornerWalls(b, lanes, built) : [];
    if (!listed && wall < 0 && !corner.length) return;
    row.push(i - last); last = i;
    if (listed) found[k] = (found[k] || 0) + 1;
    for (const w of new Set([...alley, ...wall >= 0 ? [wall] : [], ...corner])) row.push(~w);
    if (wall >= 0) yards++;
    corners += corner.length;
  });
  table[key] = row;
}
const text = JSON.stringify(table) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('data/real-shops.json is out of date: run node scripts/bake-real-shops.mjs, then node scripts/gen-worker-tables.mjs'); process.exit(1); }
} else {
  fs.writeFileSync(OUT, text);
  // The side wings of schools and offices leave out every lot with a shop of its own.
  execFileSync(process.execPath, [fileURLToPath(new URL('./bake-annexes.mjs', import.meta.url))], { stdio: 'inherit' });
}
console.log(`[real shops] In Seoul ${found[2]} of ${total[2]} houses hold a restaurant or a service, ${found[6]} of ${total[6]} industrial buildings a restaurant or a shop`);
console.log(`[real shops] Also opened: ${found[1]} mixed towers, ${found[4]} academies, ${found[3]} commercial buildings that only a footpath reaches`);
console.log(`[real shops] ${yards} shop buildings on open yards get a front on the wall nearest the road`);
console.log(`[real shops] ${corners} end walls of shopping blocks on a corner open onto the main road`);

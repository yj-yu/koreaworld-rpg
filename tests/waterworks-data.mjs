// The figures of the dams, weirs and barrages, and their crest lines against the map of the game: water on the lake side, a crest as long as published, a mapped
// road or shore where one is, the hydro plants of public/data/energy at the same places, and the list and tree circles made from them.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { cellOf } from '../scripts/lib/korea-cells.mjs';
import { lonLatXZ, wakeOf } from '../scripts/lib/waterworks.mjs';
import { readLand } from '../public/nature/sea.js';
import { createAxis } from '../public/waterworks/axis.js';
import { facts, fill } from '../public/waterworks/board.js';
import { WATERWORKS } from '../public/waterworks/list.js';
import { CENTRES } from '../public/waterworks/stamps.js';

const read = f => JSON.parse(readFileSync(f, 'utf8'));
const groups = Object.fromEntries(['dams', 'weirs', 'barrages'].map(f => [f, read(`public/data/waterworks/${f}.json`)]));
const works = Object.values(groups).flatMap(g => g.works);
const { xz } = lonLatXZ;

// ---- figures that belong together ----
assert.equal(groups.dams.works.length, 32);
assert.equal(groups.weirs.works.length, 16, 'the sixteen weirs of the four rivers');
assert.equal(new Set(works.map(w => w.id)).size, works.length);
for (const [file, { works: list, sources }] of Object.entries(groups)) {
  for (const w of list) {
    assert(w.src.length && w.src.every(s => sources[s]), `${w.id}: every source is named in ${file}.json`);
    const levels = [w.low, w.limit, w.full, w.flood, w.crest].filter(v => v !== undefined);
    if (w.type !== 'weir') assert.deepEqual(levels, [...levels].sort((a, b) => a - b), `${w.id}: low, limit, full, flood, crest rise in this order`);
    if (w.crest && w.full) assert(w.crest - w.full >= 2 && w.crest - w.full <= 14, `${w.id}: freeboard ${w.crest - w.full}`);
    if (file === 'dams') {
      assert(w.high >= 15 && w.high < 130 && w.len >= 150, w.id);
      if (w.type === 'gravity' && w.gates?.[0].h) assert(w.gates[0].h < w.high, `${w.id}: gates lower than the dam`);
    }
    for (const g of w.gates || []) assert(g.n > 0 && g.n <= 24 && ['tainter', 'lift', 'flap', 'sector', 'radial'].includes(g.kind), w.id);
    const wide = (w.gates || []).reduce((sum, g) => sum + g.n * (g.w || 0), 0);
    assert(wide <= w.len * 1.02, `${w.id}: ${wide} m of gates in ${w.len} m`);
    assert(facts(w).length >= 3, `${w.id}: something to read on the board`);
    for (const [key, values] of facts(w)) assert(!/[{}]|undefined|NaN/.test(fill(key, values)), `${w.id}: ${fill(key, values)}`);
  }
}
const dam = id => works.find(w => w.id === id);
assert.deepEqual([dam('soyanggang').high, dam('chungju').high, dam('peace').high], [123, 97.5, 125]);
assert.equal(works.filter(w => w.type !== 'weir').reduce((a, b) => (b.vol > a.vol ? b : a), { vol: 0 }).id, 'soyanggang');

// ---- the crest on the map ----
const tiles = new Map();
/** true where the 40 m land cover has water */
function wet(x, z) {
  const [gx, gz] = [Math.floor(x / 16e3), Math.floor(z / 16e3)];
  const f = `public/korea/lc_${gx}_${gz}.bin`;
  if (!tiles.has(f)) tiles.set(f, existsSync(f) ? readLand(new Uint8Array(inflateRawSync(readFileSync(f)))) : null);
  const t = tiles.get(f);
  return !t || t[Math.floor((z - gz * 16e3) / 40) * 400 + Math.floor((x - gx * 16e3) / 40)] >= 0;
}
const share = (axis, d0, d1, from = .3, to = .7) => {
  let n = 0;
  let all = 0;
  for (let q = from; q <= to + 1e-9; q += .05) { all++; for (let d = d0; d <= d1; d += 10) if (wet(...axis.world(q * axis.L, d))) { n++; break; } }
  return n / all;
};
let roads = 0;
for (const w of works) {
  const axis = createAxis(w, xz);
  if (!w.line) assert(Math.abs(axis.L / w.len - 1) < (w.type === 'arch' ? .06 : .001), `${w.id}: ${axis.L} m`);
  const wide = w.open ? .1 : .75; // with its gates open for years a river has drawn back between gravel banks
  const span = w.open ? [.05, .95] : [.3, .7];
  if (w.use !== 'flood') assert(share(axis, -170, -10, ...span) >= wide, `${w.id}: water on the lake side`); // the Peace Dam holds none back
  if (w.type === 'weir' || w.type === 'barrage') {
    assert(share(axis, 10, 170, ...span) >= wide, `${w.id}: water on both sides`);
    for (const end of [0, axis.L]) assert([-90, -45, 0, 45, 90].some(o => !wet(...axis.world(end + (end ? 60 : -60), o))) || w.type === 'barrage' || w.id === 'juksan', `${w.id}: a bank within 60 m of its end`);
  } else if (['ecrd', 'cfrd'].includes(w.type) && !w.body) {
    // rockfill is broad: its downstream half is land on the map. A concrete dam is thinner than the 40 m cells
    assert(share(axis, 15, 45) <= .45, `${w.id}: dry ground right below the crest`);
  }
  // a mapped road along the crest: its middle third has to lie on it
  const [x, z] = axis.world(axis.L / 2);
  let near = 0;
  const lines = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) lines.push(...cellOf(Math.floor(x / 500) + a, Math.floor(z / 500) + b).r);
  for (const q of [.35, .5, .65]) {
    const p = axis.world(q * axis.L);
    if (lines.some(([, P]) => { for (let i = 0; i + 3 < P.length; i += 2) if (segment(p, P, i) < 9) return true; return false; })) near++;
  }
  if (near === 3) roads++;
}
function segment([x, z], P, i) {
  const [dx, dz] = [P[i + 2] - P[i], P[i + 3] - P[i + 1]];
  const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z);
}
assert(roads >= 18, `${roads} works lie under a mapped crest road or bridge`);

// ---- the same plants in public/data/energy ----
const energy = read('public/data/energy/power-plants.json');
const col = Object.fromEntries(energy.cols.map((c, i) => [c, i]));
const hydro = energy.plants.filter(p => energy.fuels[p[col.fuel]] === 'Hydro');
let same = 0;
for (const w of works.filter(q => q.mw >= 40 || q.kw >= 2000)) {
  const [x, z] = xz(...w.at);
  const p = hydro.map(q => ({ q, d: Math.hypot(xz(q[col.lat], q[col.lon])[0] - x, xz(q[col.lat], q[col.lon])[1] - z) })).sort((a, b) => a.d - b.d)[0];
  if (p.d > 1500 || w.id === 'cheongpyeong') continue; // there the table has the pumped storage plant on the hill, 400 MW
  same++;
  const mw = w.mw ?? w.kw / 1000;
  assert(Math.abs(p.q[col.mw] - mw) < Math.max(1.1, mw * .12), `${w.id}: ${mw} MW here, ${p.q[col.mw]} there`);
}
assert(same >= 22, `${same} plants found at their works`);

// ---- what is made from the data ----
execFileSync(process.execPath, ['scripts/waterworks-list.mjs', '--check'], { stdio: 'pipe' });
assert.equal(WATERWORKS.length, works.length + 4);
for (const [id, lat, lon, wake] of WATERWORKS) {
  const w = works.find(q => 'work-' + q.id === id);
  if (!w) { assert(id.startsWith('stamp-')); continue; }
  assert.deepEqual([lat, lon, wake], [...w.at, wakeOf(w)]);
}
for (const [id, name, route, lat] of CENTRES) {
  assert(name && route);
  assert(works.some(w => w.id === id) || lat, `${id}: a booth beside a work or a place of its own`);
}
const heroes = read('public/data/world-static.json').heroLandmarks;
for (const [, name, , lat, lon] of CENTRES.filter(c => c[3])) assert(heroes.some(h => /인증센터/.test(h.name) && Math.hypot(h.lat - lat, h.lon - lon) < 1e-6), `${name}: the model of its booth stands there`);
console.log(`waterworks data: ${works.length} works, ${roads} under a mapped road, ${same} hydro plants agree`);

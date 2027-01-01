// Overhead power lines of South Korea for public/props-ext/power-lines.js -> public/data/power/w_{gx}_{gz}.bin and the list public/data/power-grid.json
// In: 1. data/energy/power-metro.json (scripts/build-power-lines.mjs, Seoul and its surroundings, OpenStreetMap through Overture Maps, ODbL)
//     2. raw/power/all_clean_lines.geojson: the 154, 345 and 765 kV lines of the whole country, OpenStreetMap contributors (ODbL), as collected with
//        Overpass by PyPSA-KR (https://github.com/RogerKwak/PyPSA-KR, commit 5c20b27). Get it with
//        curl -Lo raw/power/all_clean_lines.geojson https://raw.githubusercontent.com/RogerKwak/PyPSA-KR/5c20b27552475a042b2e31856d12323d77a8615e/data/osm/clean/all_clean_lines.geojson
// Where both know a line, 1. counts: it is newer and has measured heights. Mappers place a corner of a line at every tower, so the corners of 2. are towers.
// Left out: cables, spans over 1.3 km (towers between were not mapped), corners closer than 40 m to the last tower (gantries of substations).
// A tower on a carriageway or in a building moves up to 15 m to free ground, else it goes with its spans. ESTIMATED: heights by voltage (154 kV 45 m, 345 kV 60 m, 765 kV 95 m)
// Usage: node scripts/bake-power-grid.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaTiles } from './lib/korea-tiles.mjs';
import { STEP, TILE, read, write } from '../public/props-ext/power-tiles.js';

const RAW = 'raw/power/all_clean_lines.geojson', OUT = 'public/data/power/', LIST = 'public/data/power-grid.json', check = process.argv.includes('--check');
if (!fs.existsSync(RAW)) { console.log(`[power] ${RAW} missing, see the head of this script (skipped)`); process.exit(0); }
const { hypot, floor, atan2, PI, cos, sin } = Math, K = createKoreaTiles(path.resolve(import.meta.dirname, '..'));
const metro = JSON.parse(fs.readFileSync('data/energy/power-metro.json', 'utf8')), BOX = [...K.xz(126.70, 37.75), ...K.xz(127.25, 37.38)]; // area the first source was asked for
const inBox = t => t.x > BOX[0] && t.x < BOX[2] && t.z > BOX[1] && t.z < BOX[3];

const T = [], S = [], seen = new Set(), grid = new Map(), G = 40, stat = { old: metro.t.length, joined: 0, long: 0, gantry: 0, moved: 0, blocked: 0 };
const put = t => { const k = floor(t.x / G) + ',' + floor(t.z / G); (grid.get(k) || grid.set(k, []).get(k)).push(T.push(t) - 1); return T.length - 1; };
const find = (x, z, r) => { let best = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of grid.get((floor(x / G) + i) + ',' + (floor(z / G) + j)) || []) { const d = hypot(T[n].x - x, T[n].z - z); if (d < r) { r = d; best = n; } } return best; };
const link = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (a === b || seen.has(k)) return; seen.add(k); S.push([a, b]); };
for (const [x, z, h, yaw] of metro.t) put({ x, z, h, yaw, old: true });
for (const [a, b] of metro.s) link(a, b);

const height = v => v >= 700e3 ? 95 : v >= 300e3 ? 60 : 45;
for (const { properties: p, geometry: g } of JSON.parse(fs.readFileSync(RAW, 'utf8')).features) {
  if (p.tag_type !== 'line' || p.underground || p.under_construction) continue;
  let last = -1;
  g.coordinates.forEach(([lo, la], i) => {
    const [x, z] = K.xz(lo, la), end = i === g.coordinates.length - 1; let n = find(x, z, 15);
    if (last >= 0 && n !== last && hypot(T[last].x - x, T[last].z - z) < 40) { stat.gantry++; if (!end || n < 0) return; }
    if (n < 0) n = put({ x, z, h: height(+p.voltage) }); else { stat.joined++; if (!T[n].old) T[n].h = Math.max(T[n].h, height(+p.voltage)); }
    if (last >= 0) {
      const a = T[last], b = T[n];
      if (hypot(a.x - b.x, a.z - b.z) > 1300) stat.long++;
      else if (!(a.old && b.old) && !(!a.old && inBox(a)) && !(!b.old && inBox(b))) link(last, n);
    }
    last = n;
  });
}

// Free ground for new towers: the legs of a 60 m tower stand 5 m from its middle
const bad = (x, z) => { if (K.inBld(x, z)) return true; for (const [ax, az, bx, bz, w] of K.segsNear(x, z, 30)) if (K.segP(x, z, ax, az, bx, bz)[0] < w + 3) return true; return false; };
const used = new Set(S.flat()), order = [...used].filter(n => !T[n].old).sort((a, b) => floor(T[a].x / TILE) - floor(T[b].x / TILE) || T[a].z - T[b].z);
for (const n of order) {
  const t = T[n]; K.around(t.x, t.z); if (!bad(t.x, t.z)) continue;
  let to = null; for (let r = 3; r <= 15 && !to; r += 3) for (let a = 0; a < 12 && !to; a++) { const x = t.x + cos(a * PI / 6) * r, z = t.z + sin(a * PI / 6) * r; if (!bad(x, z)) to = [x, z]; }
  if (to) { [t.x, t.z] = to; stat.moved++; } else { t.gone = true; stat.blocked++; }
}
for (const t of T) { t.x = Math.round(t.x / STEP) * STEP; t.z = Math.round(t.z / STEP) * STEP; } // one place in all tiles
const spans = S.filter(([a, b]) => !T[a].gone && !T[b].gone);

// Heading of new towers: the mean direction of their spans (local +z along the line)
const dirs = new Map();
for (const [a, b] of spans) { const L = hypot(T[b].x - T[a].x, T[b].z - T[a].z), u = [(T[b].x - T[a].x) / L, (T[b].z - T[a].z) / L]; for (const n of [a, b]) (dirs.get(n) || dirs.set(n, []).get(n)).push(u); }
for (const [n, D] of dirs) if (!T[n].old) { let x = 0, z = 0; for (const [a, b] of D) { const s = x * a + z * b < 0 ? -1 : 1; x += a * s; z += b * s; } T[n].yaw = atan2(x, z); }

const tileOf = t => floor(t.x / TILE) + '_' + floor(t.z / TILE), tiles = new Map(), cell = k => tiles.get(k) || tiles.set(k, { own: [], spans: [] }).get(k);
T.forEach((t, n) => { if (!t.gone && (t.old || dirs.has(n))) cell(tileOf(t)).own.push(n); });
for (const s of spans) cell(tileOf(T[s[0]])).spans.push(s);
const files = new Map(), list = []; let bytes = 0, towers = 0, km = 0, most = 0;
for (const [k, c] of [...tiles].sort(([a], [b]) => a < b ? -1 : 1)) {
  const [gx, gz] = k.split('_').map(Number), at = new Map(c.own.map((n, i) => [n, i])), all = [...c.own];
  for (const [, b] of c.spans) if (!at.has(b)) { at.set(b, all.length); all.push(b); }
  const buf = write(all.map(n => [T[n].x, T[n].z, T[n].h, T[n].yaw]), c.spans.map(s => s.map(n => at.get(n))), c.own.length, gx, gz), back = read(buf.buffer, gx, gz);
  if (back.own !== c.own.length || back.t.some(([x, z], i) => hypot(x - T[all[i]].x, z - T[all[i]].z) > .25)) throw Error(`tile ${k} does not read back`);
  files.set(`w_${k}.bin`, Buffer.from(buf)); list.push(gx, gz); bytes += buf.length; most = Math.max(most, buf.length); towers += c.own.length;
}
for (const [a, b] of spans) km += hypot(T[a].x - T[b].x, T[a].z - T[b].z) / 1000;
const index = Buffer.from(JSON.stringify({ source: 'OpenStreetMap contributors (ODbL), through Overture Maps and PyPSA-KR', note: 'gx, gz of public/data/power. Heights by voltage are estimates. scripts/bake-power-grid.mjs', tiles: list }) + '\n');
if (check) { const have = fs.readdirSync(OUT); if (have.length !== files.size || [...files].some(([f, b]) => !have.includes(f) || !fs.readFileSync(OUT + f).equals(b)) || !fs.readFileSync(LIST).equals(index)) { console.error('[STALE] node scripts/bake-power-grid.mjs'); process.exit(1); } }
else { fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); for (const [f, b] of files) fs.writeFileSync(OUT + f, b); fs.writeFileSync(LIST, index); }
console.log(`${check ? '[OK] ' : ''}${towers} towers, ${spans.length} spans, ${km.toFixed(0)} km in ${files.size} tiles, ${bytes} bytes, largest ${most}`, JSON.stringify(stat));

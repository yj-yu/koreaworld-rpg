#!/usr/bin/env node
// [BLDG-A] V78 more regional city bus depots with buses parked in rows at night (lead: regional city bus depots and garages at night).
//   V46 (scripts/bake-bus-depots.mjs, public/data/depot-veh) took only OSM areas named as bus depots from an Overpass download, at most
//   2 rows of 8 a depot. This set starts from the bus stops (data/bus/official/osm-stops.tsv.gz, OSM via Overture, ODbL) named after a depot
//   ('차고지' in the name, not freight, truck, taxi, logistics or plant): route termini sit at the depot gate. Stops within CL_R m are one
//   depot; none in Seoul chunks, none (sites and buses) within V46_R m of a V46 depot bus.
//   Lot: OSM API v0.6 map call over a BOX m box round the stop (--fetch, raw/osm/bus-depots-2.json; raw/ is not in git; Overpass not
//   used), closed ways LOT_MIN to LOT_MAX m2 whose edge is within STOP_R m of the stop, ranked: named as a depot, amenity=bus_depot or
//   landuse=depot, landuse=garages or surface amenity=parking, amenity=bus_station. Names are not stored (flags only, as V46).
//   Rows: the V46 row search (copied): 3.6 m bays at right angles to a lot edge, bodies (12.4 x 2.5 m) 0.5 m inside the lot, clear of
//   buildings, carriageways (half width + 2 m) and every parked vehicle (7 m), rows of 4 to 8 buses; rows repeat while there is room,
//   each 13.5 m or more from the buses already placed, up to MAX_BUS a depot. Estimated: no depot bay data.
// Output: public/data/depot-veh-2/p_{X}_{Z}.bin (6 km tiles, the parked format, 0.15 m, kind 14 'blueBus'), listed in
//   public/data/parked-tiles.json ('depot-veh-2'). src/traffic/index.js draws them at night only, like depot-veh, with up to
//   PK_N + PK_DEPOT slots where such a depot is in range.
// Usage: node scripts/bake-bus-depots-2.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { O, xz, inPoly, segD, near, seoulChunk } from './lib/korea-cells.mjs';
import { writeParkedTiles } from './lib/parked-tiles.mjs';
import { osmStops } from './lib/osm-stops.mjs';

export const CL_R = 150, V46_R = 250, BOX = 250, STOP_R = 60, LOT_MIN = 1500, LOT_MAX = 60000, MAX_BUS = 40;
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/data/depot-veh-2'), RAW = path.join(ROOT, 'raw/osm/bus-depots-2.json');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch'), st = {};
const inc = k => { st[k] = (st[k] || 0) + 1; };

// candidates: depot-named stops [x, z] (bs tiles: decimetres from the Seoul origin)
const DEPOT = /차고지/, NOT = /화물|트럭|택시|물류|건설/;
const stops = [];
for (const [x, z, name] of osmStops()) if (DEPOT.test(name) && !NOT.test(name)) stops.push([x, z]);
const readTiles = (D, T = 6000) => { const out = []; const dir = path.join(ROOT, 'public/data', D); if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) { const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join(dir, f)), q = T / 4e4;
    for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; out.push([+m[1] * T + b.readUInt16LE(o) * q, +m[2] * T + b.readUInt16LE(o + 2) * q]); } }
  return out; };
const V46 = readTiles('depot-veh');
const cands = [];
for (const [x, z] of stops) {
  const c = cands.find(c => Math.hypot(c.x - x, c.z - z) < CL_R);
  if (c) { c.n++; c.x += (x - c.x) / c.n; c.z += (z - c.z) / c.n; c.s.push([x, z]); } else cands.push({ x, z, n: 1, s: [[x, z]] });
}
const C = cands.filter(c => {
  if (seoulChunk(Math.floor(c.x / 500), Math.floor(c.z / 500))) { inc('seoul'); return false; }
  if (V46.some(([x, z]) => Math.hypot(x - c.x, z - c.z) < V46_R)) { inc('v46'); return false; }
  return true;
}).map(c => ({ ...c, x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10 })).sort((a, b) => a.x - b.x || a.z - b.z);
const ll = (x, z) => [O.lat - z / O.kz, x / O.kx + O.lon];
if (!CHECK) console.log(`[depot-veh-2] ${stops.length} depot-named stops, ${cands.length} sites, ${C.length} candidates (${st.seoul || 0} in Seoul, ${st.v46 || 0} at V46 depots)`);

if (FETCH) {
  const sleep = ms => new Promise(f => setTimeout(f, ms)), out = {};
  for (const c of C) {
    const [la, lo] = ll(c.x, c.z), dla = BOX / 111000, dlo = BOX / (111000 * Math.cos(la * Math.PI / 180));
    let r = null;
    for (let t = 0; t < 3 && !r?.ok; t++) { if (t) await sleep(10000); r = await fetch('https://api.openstreetmap.org/api/0.6/map?bbox=' + [lo - dlo, la - dla, lo + dlo, la + dla].map(v => v.toFixed(5)).join(','), { headers: { 'user-agent': 'seoulworld-rpg-bake' } }).catch(() => null); }
    if (!r?.ok) { console.log(`[depot-veh-2] ${c.x},${c.z}: osm api ${r?.status}`); out[c.x + ',' + c.z] = null; await sleep(2000); continue; }
    const x = await r.text(), N = new Map(), W = [];
    for (const m of x.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"/g)) N.set(m[1], [+m[2], +m[3]]);
    for (const m of x.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
      const tg = Object.fromEntries([...m[2].matchAll(/<tag k="([^"]+)" v="([^"]*)"/g)].map(a => [a[1], a[2]]));
      const nd = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map(a => a[1]); if (nd.length < 4 || nd[0] !== nd.at(-1)) continue;
      const nm = tg.name || '', o = {};
      if (DEPOT.test(nm) && !NOT.test(nm)) o.depotName = 1;
      for (const k of ['amenity', 'landuse', 'parking', 'building']) if (tg[k]) o[k] = tg[k];
      if (!o.depotName && !['bus_depot', 'bus_station', 'parking'].includes(o.amenity) && !['depot', 'garages'].includes(o.landuse)) continue;
      const g = nd.map(i => N.get(i)); if (g.some(p => !p)) continue;
      W.push({ id: +m[1], t: o, g: g.map(([a, b]) => [+a.toFixed(7), +b.toFixed(7)]) });
    }
    out[c.x + ',' + c.z] = W; console.log(`[depot-veh-2] ${c.x},${c.z} (${c.n} stops): ${W.length} lot ways`);
    await sleep(2000);
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ src: 'OpenStreetMap contributors (ODbL), OSM API ' + new Date().toISOString().slice(0, 10), c: out }));
}
if (!fs.existsSync(RAW)) { console.log('[depot-veh-2] raw/osm/bus-depots-2.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));

// every parked vehicle so far (V46 depot buses too)
const parkedAt = new Map();
for (const [D, T] of [['parking', 2000], ['parking-kr', 6000], ['rest-veh', 6000], ['tour-veh', 6000], ['share-veh', 6000], ['site-veh', 6000], ['site-big', 6000], ['depot-veh', 6000], ['term-veh', 6000]])
  for (const [x, z] of readTiles(D, T)) { const k = Math.floor(x / 50) + ',' + Math.floor(z / 50); (parkedAt.get(k) || parkedAt.set(k, []).get(k)).push(x, z); }
const nearParked = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const P = parkedAt.get((Math.floor(x / 50) + a) + ',' + (Math.floor(z / 50) + b)); if (P) for (let i = 0; i < P.length; i += 2) if (Math.hypot(P[i] - x, P[i + 1] - z) < r) return true; } return false; };
// V46 helpers (copied from scripts/bake-bus-depots.mjs)
const bad = pts => near(pts[0][0], pts[0][1], c =>
  c.b.some(B => pts.some(([x, z]) => inPoly(x, z, B))) ||
  c.r.some(R => { const [hw, P, rc] = R; if (rc > 5) return false; for (let i = 0; i + 3 < P.length; i += 2) if (pts.some(([x, z]) => segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < hw + 2)) return true; return false; }));
const q15 = v => Math.round(v / 0.15) * 0.15, qy = a => Math.round(((a / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255;
const busBody = (x, z, fx, fz) => { const p = [[x, z]]; for (const a of [6.2, 3.1, 0, -3.1, -6.2]) for (const s of [1.25, -1.25]) p.push([x + fx * a + fz * s, z + fz * a - fx * s]); return p; };
const inLot = (x, z, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
const edgeD = (x, z, L) => { let d = Infinity; for (let i = 0, j = L.length - 1; i < L.length; j = i++) d = Math.min(d, segD(x, z, L[j][0], L[j][1], L[i][0], L[i][1])); return d; };
const area = L => { let s = 0; for (let i = 0, j = L.length - 1; i < L.length; j = i++) s += L[j][0] * L[i][1] - L[i][0] * L[j][1]; return Math.abs(s / 2); };
// no bus within V46_R m of a V46 depot bus (each depot set stays apart in view)
const V46G = new Map(); for (const [x, z] of V46) { const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); (V46G.get(k) || V46G.set(k, []).get(k)).push([x, z]); }
const nearV46 = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz] of V46G.get((Math.floor(x / 500) + a) + ',' + (Math.floor(z / 500) + b)) || []) if (Math.hypot(px - x, pz - z) < V46_R) return true; return false; };
const rows = [];
const bestRow = (L, want, far) => {
  let best = null;
  const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), z0 = Math.min(...L.map(p => p[1])), z1 = Math.max(...L.map(p => p[1]));
  for (let e = 0; e < L.length && !(best?.length >= want); e++) {
    const A = L[e], B = L[(e + 1) % L.length], el = Math.hypot(B[0] - A[0], B[1] - A[1]); if (el < 12) continue;
    const ux = (B[0] - A[0]) / el, uz = (B[1] - A[1]) / el, y = qy(Math.atan2(-uz, ux)), fx = Math.sin(y * Math.PI / 128), fz = Math.cos(y * Math.PI / 128);
    for (let gx = x0; gx <= x1 && !(best?.length >= want); gx += 2) for (let gz = z0; gz <= z1 && !(best?.length >= want); gz += 2) {
      const got = [];
      for (let b = 0; b < want; b++) {
        const x = q15(gx + ux * 3.6 * b), z = q15(gz + uz * 3.6 * b), body = busBody(x, z, fx, fz);
        if (!far(x, z) || nearV46(x, z) || !body.every(([px, pz]) => inLot(px, pz, L) && edgeD(px, pz, L) >= 0.5) || nearParked(x, z, 7) || rows.some(r => Math.hypot(r[0] - x, r[1] - z) < 3.5) || bad(body)) break;
        got.push([x, z, y, 14]);
      }
      if (got.length >= 4 && got.length > (best?.length || 0)) best = got;
    }
  }
  return best;
};
const rank = t => t.depotName ? 0 : t.amenity === 'bus_depot' || t.landuse === 'depot' ? 1 : t.landuse === 'garages' || t.amenity === 'parking' && (!t.parking || t.parking === 'surface') ? 2 : t.amenity === 'bus_station' ? 3 : 9;
st.depots = 0; st.buses = 0; const used = new Set(), sizes = [];
for (const c of C) {
  const W = J.c[c.x + ',' + c.z]; if (!W) { inc('noFetch'); continue; }
  const lots = W.filter(w => !used.has(w.id) && rank(w.t) < 9 && !w.t.building).map(w => {
    const L = w.g.map(([la, lo]) => xz(lo, la)); L.pop();
    return { w, L, A: area(L), d: Math.min(...c.s.map(([x, z]) => inLot(x, z, L) ? 0 : edgeD(x, z, L))) };
  }).filter(o => o.A >= LOT_MIN && o.A <= LOT_MAX && o.d < STOP_R).sort((a, b) => rank(a.w.t) - rank(b.w.t) || a.d - b.d || a.w.id - b.w.id);
  if (!lots.length) { inc('noLot'); continue; }
  const { w, L } = lots[0]; used.add(w.id);
  const mine = [];
  for (let k = 0; mine.length < MAX_BUS && k < 12; k++) {
    const r = bestRow(L, Math.min(8, MAX_BUS - mine.length), (x, z) => mine.every(m => Math.hypot(m[0] - x, m[1] - z) >= 13.5)); if (!r) break;
    mine.push(...r); rows.push(...r);
  }
  if (!mine.length) { inc('noRoom'); continue; }
  st.depots++; st.buses += mine.length; sizes.push(mine.length); inc('rank' + rank(w.t));
}
// write (the parked tile format, as V46)
const tiles = new Map();
for (const [x, z, y, m] of rows) { const X = Math.floor(x / 6000), Z = Math.floor(z / 6000), k = X + ',' + Z; (tiles.get(k) || tiles.set(k, []).get(k)).push([Math.min(65535, Math.round((x - X * 6000) / 0.15)), Math.min(65535, Math.round((z - Z * 6000) / 0.15)), y, m]); }
const bufs = [...tiles].sort().map(([k, t]) => { const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4); t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); }); const [X, Z] = k.split(','); return [`p_${X}_${Z}.bin`, b]; });
if (CHECK) { const have = fs.existsSync(OUT) ? fs.readdirSync(OUT).sort() : [], diff = have.length !== bufs.length || bufs.some(([f, b]) => !have.includes(f) || !fs.readFileSync(path.join(OUT, f)).equals(b)); console.log(`[depot-veh-2] --check: ${rows.length} buses, ${bufs.length} tiles, ${diff ? 'MISMATCH' : 'same'}`); process.exit(diff ? 1 : 0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [f, b] of bufs) fs.writeFileSync(path.join(OUT, f), b);
writeParkedTiles();
console.log(`[depot-veh-2] ${stops.length} depot-named stops, ${cands.length} sites, ${C.length} candidates; ${rows.length} buses at ${st.depots} depots in ${bufs.length} tiles (sizes ${sizes.sort((a, b) => b - a).join(',')})`, JSON.stringify(st));

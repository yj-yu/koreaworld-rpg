#!/usr/bin/env node
// [BLDG-A] V92 Jeju harbour (Jeju port) for public/props/jeju-harbour.js. Estimated and generic; shapes and points only, no names.
//   OSM (ODbL, one API v0.6 map call over BBOX, raw/osm/jeju-harbour.json keeps only what this bake reads):
//     - the car ferry routes (route=ferry ways with motor_vehicle=yes): their ends at Jeju give the berth search centre;
//     - the passenger terminals (amenity=ferry_terminal ways and multipolygons with public_transport=station): outline centroids.
//   Water: the cover the browser draws, in both renders (as scripts/bake-ferries.mjs): online (scripts/lib/render-terrain.mjs,
//     src/korea-stream.js buildTerrain on the online sea polygons and DEM, cached in raw/terrain-cache and raw/terrain-cover) and
//     offline (the same buildTerrain on local files only, a browser that cannot reach the online map tiles). Offline draws the quay
//     faces as a sand band (cover 8) about 30 m wide, so a hull point is water online and water or sand offline (never land), and
//     land is land online and not water offline. 5 m samples within SEARCH_R of the routes' end.
//   Berths: a FERRY_L x FERRY_B hull alongside a quay face: every hull point (+ HULL_PAD) on water, and along the middle 80 % of the
//     hull the first land on the quay side is within 1 to GAP_MAX m of the hull side for at least 85 % of the samples, the quay edge
//     straight to 6 m. Up to MAX_BERTHS, best first (most alongside, edge nearest the hull, nearest the routes' end), hulls 12 m apart.
//     The bow points to the end with more open water ahead. e = the median quay edge distance from the centre line.
//   Truck lanes: LANES rows LANE_BACK m and more behind the quay edge, slots SLOT m apart from the stern to the bow (10 m in from
//     the ends), facing the stern; a slot is kept when its seven points are land. The runtime drops slots in a building or on a road.
//   Kept out of block-yards (its EX_POLYS): each berth's lane ground (jeju-harbour.js laneRing) and each forecourt outline, found by
//     running the module's own forecourt rule on the worker chunks round the terminal (src/korea-stream.js buildChunk, then
//     src/chunk-worker.js, as the runtime builds them).
// Output: public/props/jeju-harbour-data.js (JEJU_HARBOUR = { berths: [[cx, cz, yaw, side, e]], lanes: [[berth, x, z, yaw]],
//   terms: [[x, z]], ex: [[x, z, ...] rings] }).
// Usage: node scripts/bake-jeju-harbour.mjs [--check]   (--check: exit 1 when the committed file differs; needs the caches or network)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/jeju-harbour.json'), OUT = path.join(ROOT, 'public/props/jeju-harbour-data.js');
const CHECK = process.argv.includes('--check');
const BBOX = [126.528, 33.512, 126.556, 33.528], SEARCH_R = 450, GAP_MAX = 14, MAX_BERTHS = 3, KEEP = ['route', 'motor_vehicle', 'amenity', 'public_transport', 'type'];
// the module imports the data file: write an empty one first if it is missing (first bake)
if (!fs.existsSync(OUT)) fs.writeFileSync(OUT, 'export const JEJU_HARBOUR = { berths: [], lanes: [], terms: [], ex: [] };\n');
const { FERRY_L, FERRY_B, HULL_PAD, LANES, LANE_W, SLOT, LANE_BACK, hullPts, at } = await import('../public/props/jeju-harbour.js');

if (!fs.existsSync(RAW)) {
  if (CHECK) { console.log('[jeju-harbour] raw/osm/jeju-harbour.json missing (skipped)'); process.exit(0); }
  const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${BBOX.join(',')}`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
  if (!r.ok) throw new Error('[jeju-harbour] OSM map ' + r.status);
  const E = (await r.json()).elements, N = new Map(E.filter(e => e.type === 'node').map(e => [e.id, e])), W = new Map(E.filter(e => e.type === 'way').map(e => [e.id, e]));
  const tag = e => Object.fromEntries(Object.entries(e.tags || {}).filter(([k]) => KEEP.includes(k)));
  const isTerm = t => t?.amenity === 'ferry_terminal' && t.public_transport === 'station';
  const ways = new Map(), nodes = new Map(), rels = [];
  const addWay = (w, t) => { ways.set(w.id, { type: 'way', id: w.id, nodes: w.nodes.filter(n => N.has(n)), tags: t }); for (const n of w.nodes) if (N.has(n)) nodes.set(n, { type: 'node', id: n, lat: N.get(n).lat, lon: N.get(n).lon }); };
  for (const e of E) {
    if (e.type === 'way' && (e.tags?.route === 'ferry' || isTerm(e.tags) && e.tags.building)) addWay(e, tag(e));
    if (e.type === 'relation' && isTerm(e.tags) && e.tags.type === 'multipolygon') { rels.push({ type: 'relation', id: e.id, members: e.members.filter(m => m.type === 'way').map(m => ({ type: 'way', ref: m.ref, role: m.role })), tags: tag(e) }); for (const m of e.members) if (m.type === 'way' && W.has(m.ref)) addWay(W.get(m.ref), {}); }
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ source: 'OpenStreetMap contributors (ODbL), API v0.6 map ' + BBOX.join(','), elements: [...nodes.values(), ...ways.values(), ...rels] }));
}
const raw = JSON.parse(fs.readFileSync(RAW, 'utf8')).elements;
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const N = new Map(raw.filter(e => e.type === 'node').map(e => [e.id, toXZ(e.lat, e.lon)])), W = new Map(raw.filter(e => e.type === 'way').map(e => [e.id, e]));
const r1 = v => Math.round(v * 10) / 10;
// car ferry ends: the end of each car route nearest the port centre
const PORT = toXZ(33.5243, 126.5429), ends = [];
for (const w of W.values()) if (w.tags?.route === 'ferry' && w.tags.motor_vehicle === 'yes') { const p = w.nodes.map(n => N.get(n)).filter(Boolean); if (!p.length) continue; const [a, b] = [p[0], p[p.length - 1]]; ends.push(Math.hypot(a[0] - PORT[0], a[1] - PORT[1]) < Math.hypot(b[0] - PORT[0], b[1] - PORT[1]) ? a : b); }
if (!ends.length) throw new Error('[jeju-harbour] no car ferry route end');
const EC = [ends.reduce((s, p) => s + p[0], 0) / ends.length, ends.reduce((s, p) => s + p[1], 0) / ends.length];
// passenger terminals: outline centroids (ways with a building; multipolygons from their member ways)
const terms = [];
const cen = ids => { const p = ids.flatMap(id => (W.get(id)?.nodes || []).map(n => N.get(n)).filter(Boolean)); return p.length ? [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] : null; };
for (const w of W.values()) if (w.tags?.amenity === 'ferry_terminal') { const c = cen([w.id]); if (c) terms.push(c); }
for (const r of raw.filter(e => e.type === 'relation')) { const c = cen(r.members.map(m => m.ref)); if (c) terms.push(c); }
terms.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

// water: drawn water (cover 3) in both renders, land in both (as scripts/bake-ferries.mjs). Offline first: src/korea-stream.js
// buildTerrain with local files only (a browser that cannot reach the online map tiles), then the online render (render-terrain)
const TX0 = Math.floor((EC[0] - SEARCH_R - 400) / 1000), TX1 = Math.floor((EC[0] + SEARCH_R + 400) / 1000), TZ0 = Math.floor((EC[1] - SEARCH_R - 400) / 1000), TZ1 = Math.floor((EC[1] + SEARCH_R + 400) / 1000);
const OFF = new Map(), FC = [];
{
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), f0 = globalThis.fetch;
  globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
  const { createKoreaStreamer } = await import('../src/korea-stream.js'), { decodeTerrainTile } = await import('../src/chunk-decode.js');
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (let tx = TX0; tx <= TX1; tx++) for (let tz = TZ0; tz <= TZ1; tz++) OFF.set(tx + ',' + tz, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1));
  // forecourt outlines for block-yards: the worker chunks round each passenger terminal (as the runtime builds them) and the
  // module's own forecourt rule
  const raws = new Map();
  for (const [x, z] of terms) { const TX = Math.floor(x / 500), TZ = Math.floor(z / 500); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); if (!raws.has(k)) raws.set(k, (await kr.buildChunk(TX + dx, TZ + dz)).raw); } }
  globalThis.fetch = f0;
  const { WORKER_TABLES } = await import('../src/worker-tables.js'), { ROOF_PALETTE } = await import('../src/chunk-format.js'), { ChunkCollider } = await import('../src/streamer.js');
  let last, rr; const ready = new Promise(r => { rr = r; });
  globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
  globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
  const built = new Map();
  try {
    await import('../src/chunk-worker.js');
    self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
    for (const [k, buf] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: buf.slice(0) } }); if (last?.type !== 'built') throw new Error('[jeju-harbour] worker build ' + k); built.set(k, { coll: last.coll, roads: last.roadSegs }); }
  } finally { delete globalThis.self; globalThis.fetch = f0; }
  const sp = await import('../src/street-props.js'), THREE = await import('three'), cc = new ChunkCollider();
  for (const [k, c] of built) cc.setChunk(k, c.coll);
  const M = (await import('../public/props/jeju-harbour.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, isBldg: sp.isBldg });
  for (const [x, z] of terms) {
    const TX = Math.floor(x / 500), TZ = Math.floor(z / 500), nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
    const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
    M.harbour({ tx: TX, tz: TZ, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), H: () => 0, X: { berths: [], lanes: [], terms: [[x, z]] } });
    FC.push(...M.harbourSteps.fc);
  }
}
const covOff = (x, z) => { const t = OFF.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : -1; };
const { renderTerrain } = await import('./lib/render-terrain.mjs');
const RT = await renderTerrain({});
for (let tx = TX0; tx <= TX1; tx++) for (let tz = TZ0; tz <= TZ1; tz++) await RT.tileOf(tx, tz);
// the offline render draws the quay faces as a sand band (cover 8) some 30 m wide: a hull point is water online and water or sand
// offline (never land); land is land online and not water offline
const wet = (x, z) => RT.coverNow(x, z) === 3 && (covOff(x, z) === 3 || covOff(x, z) === 8), dry = (x, z) => { const a = RT.coverNow(x, z), b = covOff(x, z); return a >= 0 && a !== 3 && b >= 0 && b !== 3; };
// candidate centres: water cells whose nearest land (5 m steps, 16 directions) lies FERRY_B / 2 + 1 .. + GAP_MAX away
const Bh = FERRY_B / 2, Lh = FERRY_L / 2, cands = [];
for (let x = EC[0] - SEARCH_R; x <= EC[0] + SEARCH_R; x += 5) for (let z = EC[1] - SEARCH_R; z <= EC[1] + SEARCH_R; z += 5) {
  if (Math.hypot(x - EC[0], z - EC[1]) > SEARCH_R || !wet(x, z)) continue;
  let best = null;
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, dx = Math.sin(a), dz = Math.cos(a); for (let d = 5; d <= Bh + GAP_MAX + 2; d += 1) if (dry(x + dx * d, z + dz * d)) { if (!best || d < best.d) best = { d, a }; break; } }
  if (best && best.d >= Bh + 1 && best.d <= Bh + GAP_MAX) cands.push([x, z, best.a]);
}
// score a hull: [cx, cz, yaw] with the quay on side (+1 = local +x)
function fit(cx, cz, yaw, side) {
  const B = [cx, cz, yaw];
  if (!hullPts(B).every(([x, z]) => wet(x, z))) return null;
  const es = [];
  for (let a = -0.4 * FERRY_L; a <= 0.4 * FERRY_L + 1e-6; a += 5) { for (let d = Bh + 1; d <= Bh + GAP_MAX; d += 1) if (dry(...at(B, side * d, a))) { es.push(d); break; } }
  const n = Math.round(0.8 * FERRY_L / 5) + 1;
  if (es.length < 0.85 * n) return null;
  es.sort((p, q) => p - q);
  if (es[es.length - 1] - es[0] > 6) return null;
  const e = es[es.length >> 1];
  return { B, side, e, score: es.length / n * 100 - (e - Bh - 2) * 2 - Math.hypot(cx - EC[0], cz - EC[1]) / 50 };
}
const fits = [];
for (const [x, z, a] of cands) for (let dy = -8; dy <= 8; dy += 2) for (const flip of [0, Math.PI]) {
  // the quay lies at heading a from the centre; the hull axis is across it
  const yaw = a + Math.PI / 2 + dy * Math.PI / 180 + flip, side = Math.sign(Math.sin(a) * Math.cos(yaw) - Math.cos(a) * Math.sin(yaw)) || 1;
  const f = fit(x, z, yaw, side); if (f) fits.push(f);
}
fits.sort((p, q) => q.score - p.score);
// rectangles at least 12 m apart: no point of one inflated hull inside the other
const inRect = ([cx, cz, yaw], x, z, pad) => { const dx = x - cx, dz = z - cz, a = dx * Math.sin(yaw) + dz * Math.cos(yaw), b = dx * Math.cos(yaw) - dz * Math.sin(yaw); return Math.abs(a) <= Lh + pad && Math.abs(b) <= Bh + pad; };
const pick = [];
for (const f of fits) {
  if (pick.length >= MAX_BERTHS) break;
  if (pick.some(p => hullPts(f.B).some(([x, z]) => inRect(p.B, x, z, 12)) || hullPts(p.B).some(([x, z]) => inRect(f.B, x, z, 12)))) continue;
  pick.push(f);
}
if (!pick.length) throw new Error('[jeju-harbour] no berth fits');
// bow to the end with more open water ahead (300 m)
const open = (B, s) => { let n = 0; for (let a = Lh + 10; a <= Lh + 300; a += 10) if (wet(...at(B, 0, s * a))) n++; return n; };
const berths = pick.map(f => { let [cx, cz, yaw] = f.B, side = f.side; if (open(f.B, -1) > open(f.B, 1)) { yaw += Math.PI; side = -side; } yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); return [r1(cx), r1(cz), Math.round(yaw * 1e4) / 1e4, side, r1(f.e)]; });
berths.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
// the quay of the cruise ship (public/harbours/ports.js cjeju) takes the place of a car ferry berth
const { PORTS } = await import('../public/harbours/ports.js'), [qx, qz] = PORTS.cjeju.at;
for (let i = berths.length; i--;) if (Math.hypot(berths[i][0] - qx, berths[i][1] - qz) < 120) berths.splice(i, 1);
// truck lanes
const lanes = [];
berths.forEach((B, bi) => {
  const [, , yaw, side, e] = B, yw = Math.round(Math.atan2(Math.sin(yaw + Math.PI), Math.cos(yaw + Math.PI)) * 1e4) / 1e4;
  for (let k = 0; k < LANES; k++) for (let a = -Lh + 10; a <= Lh - 10 + 1e-6; a += SLOT) {
    const [x, z] = at(B, side * (e + LANE_BACK + k * LANE_W), a), ux = Math.sin(yw), uz = Math.cos(yw);
    const pts = [[0, 0], [0, 6], [0, -6], [1.3, 6], [-1.3, 6], [1.3, -6], [-1.3, -6]].map(([b, c]) => [x + ux * c + uz * b, z + uz * c - ux * b]);
    if (pts.every(([px, pz]) => dry(px, pz))) lanes.push([bi, r1(x), r1(z), yw]);
  }
});
// rings block-yards keeps out (EX_POLYS): each berth's lane ground and each forecourt outline
const { laneRing } = await import('../public/props/jeju-harbour.js');
const ex = [...berths.map(laneRing), ...FC.map(r => r.map(r1))];
const data = { berths, lanes, terms: terms.map(([x, z]) => [r1(x), r1(z)]), ex };
const text = `// [BLDG-A] V92 written by scripts/bake-jeju-harbour.mjs (OSM, ODbL; berths and lanes estimated). Do not edit.\nexport const JEJU_HARBOUR = ${JSON.stringify(data)};\n`;
const ll = ([x, z]) => (O.lat - z / O.kz).toFixed(5) + ',' + (O.lon + x / O.kx).toFixed(5);
console.log(`[jeju-harbour] car route ends ${ends.length} at ${ll(EC)}; ${cands.length} candidate centres, ${fits.length} fits; berths ${berths.map(b => ll(b) + ' e ' + b[4]).join('; ')}; lanes ${lanes.length}; terminals ${terms.map(ll).join('; ')}`);
if (CHECK) { const cur = fs.readFileSync(OUT, 'utf8'); if (cur !== text) { console.error('[jeju-harbour] check failed: public/props/jeju-harbour-data.js is stale'); process.exit(1); } console.log('[jeju-harbour] check ok'); }
else { fs.writeFileSync(OUT, text); console.log(`[jeju-harbour] wrote ${path.relative(ROOT, OUT)} (${text.length} bytes)`); }

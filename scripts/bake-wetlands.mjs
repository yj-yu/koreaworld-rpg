// [BLDG-A] V84 coastal wetlands (gpu-a shots-1214-z Suncheonman 34.8870,127.5090: no reeds, mud flat, boardwalk or entrance plaza).
// Reads raw/osm/wetlands.json (--fetch: one OSM API v0.6 map call per site, User-Agent seoulworld-rpg-bake; Overpass not used) and writes
// public/props/wetlands-data.js. Shapes are OSM (ODbL); everything drawn on them is generic and estimated:
//   marsh: natural=wetland rings (reedbed or untyped); tidal flats: wetland=tidalflat rings; water: natural=water rings touching them;
//     ways: mapped highway lines within PATH_NEAR m of them. public/props/reed-beds.js stands the reeds in the marsh
//   channels: waterway=tidal_channel lines (not drawn: the creeks are those of public/nature/tidal-flats.js)
//   boardwalks: highway path, footway or cycleway ways with surface=wood or bridge=yes that touch a wetland or tidal flat (within
//     BOARD_NEAR m)
//   entrance (estimated): the point of the largest amenity=parking ring closest to the site's leisure=park ring, BOOTH_IN m out of the
//     car park towards the park: a ticket booth facing the car park and plaza paving on a PAVE_STEP m grid within PLAZA_R m, clear of
//     buildings, car parks, water and wetland
//   car parks: the amenity=parking rings (for clearance)
// Run: node scripts/bake-wetlands.mjs [--fetch] [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/wetlands.json'), OUT = path.join(ROOT, 'public/props/wetlands-data.js');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, [south, west, north, east], park way]
export const SITES = [['suncheonman', [34.865, 127.500, 34.895, 127.530], 481373134]];
export const BOARD_NEAR = 30, PATH_NEAR = 20, BOOTH_IN = 8, PLAZA_R = 16, PAVE_STEP = 4;

if (FETCH) {
  const out = {};
  for (const [id, [s, w, n, e]] of SITES) {
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`, { headers: { 'User-Agent': 'seoulworld-rpg-bake' } });
    if (!r.ok) throw new Error(`[wetlands] ${id}: OSM API ${r.status}`);
    out[id] = (await r.json()).elements;
    await new Promise(f => setTimeout(f, 1100));
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ fetched: new Date().toISOString(), sites: out }));
}
if (!fs.existsSync(RAW)) { console.log('[wetlands] raw/osm/wetlands.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const r1 = v => Math.round(v * 10) / 10;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const ringD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; m = Math.min(m, segD(x, z, P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1])); } return m; };
const lineD = (x, z, L) => { let m = Infinity; for (let i = 0; i + 3 < L.length; i += 2) m = Math.min(m, segD(x, z, L[i], L[i + 1], L[i + 2], L[i + 3])); return m; };
const area = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return Math.abs(a / 2); };
const bbox = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
const inAny = (x, z, L) => L.some(P => P.b[0] <= x && x <= P.b[2] && P.b[1] <= z && z <= P.b[3] && pip(x, z, P.f));

const rows = [], stats = [];
for (const [id, , parkWay] of SITES) {
  const E = J.sites[id]; if (!E) throw new Error(`[wetlands] ${id}: not in the raw file (--fetch)`);
  const N = new Map(), W = new Map();
  for (const e of E) if (e.type === 'node') N.set(e.id, toXZ(e.lat, e.lon)); else if (e.type === 'way') W.set(e.id, e);
  const flat = w => w.nodes.map(i => N.get(i)).filter(Boolean).flat();
  const ring = w => { const f = flat(w); if (w.nodes[0] === w.nodes.at(-1)) f.length -= 2; return { f, b: bbox(f), t: w.tags || {} }; };
  const closed = w => w.nodes.length > 3 && w.nodes[0] === w.nodes.at(-1);
  const ways = [...W.values()], tg = w => w.tags || {};
  const wet = ways.filter(w => closed(w) && tg(w).natural === 'wetland').map(ring);
  const flats = wet.filter(P => P.t.wetland === 'tidalflat'), marsh = wet.filter(P => P.t.wetland !== 'tidalflat');
  const water = ways.filter(w => closed(w) && tg(w).natural === 'water').map(ring);
  for (const e of E) if (e.type === 'relation' && e.tags?.natural === 'water') for (const m of e.members) if (m.type === 'way' && m.role === 'outer' && W.has(m.ref) && closed(W.get(m.ref))) water.push(ring(W.get(m.ref)));
  const blds = ways.filter(w => closed(w) && tg(w).building).map(ring);
  const parks = ways.filter(w => closed(w) && tg(w).amenity === 'parking').map(ring);
  const paths = ways.filter(w => tg(w).highway).map(w => ({ f: flat(w), t: tg(w) })).map(p => ({ ...p, b: bbox(p.f) }));
  const nearPath = (x, z, r) => paths.some(p => x > p.b[0] - r && x < p.b[2] + r && z > p.b[1] - r && z < p.b[3] + r && lineD(x, z, p.f) < r);
  // channels and boardwalks
  const chans = ways.filter(w => tg(w).waterway === 'tidal_channel').map(w => flat(w).map(r1));
  const wetAll = [...wet];
  const boards = paths.filter(p => /^(path|footway|cycleway)$/.test(p.t.highway) && (p.t.surface === 'wood' || p.t.bridge === 'yes'))
    .filter(p => { for (let i = 0; i < p.f.length; i += 2) if (wetAll.some(P => pip(p.f[i], p.f[i + 1], P.f) || ringD(p.f[i], p.f[i + 1], P.f) < BOARD_NEAR)) return true; return false; })
    .map(p => p.f.map(r1));
  // entrance (estimated)
  const pw = W.get(parkWay); if (!pw) throw new Error(`[wetlands] ${id}: park way ${parkWay} missing`);
  const park = ring(pw), lot = parks.slice().sort((a, b) => area(b.f) - area(a.f))[0];
  if (!lot) throw new Error(`[wetlands] ${id}: no car park`);
  let best = null; const PF = park.f, LF = lot.f;
  for (let i = 0, n = LF.length / 2; i < n; i++) { const j = (i + 1) % n; for (let t = 0; t <= 1; t += 0.05) { const x = LF[2 * i] + (LF[2 * j] - LF[2 * i]) * t, z = LF[2 * i + 1] + (LF[2 * j + 1] - LF[2 * i + 1]) * t, d = pip(x, z, PF) ? 0 : ringD(x, z, PF); if (!best || d < best.d) best = { d, x, z }; } }
  let lx = 0, lz = 0; for (let i = 0; i < LF.length; i += 2) { lx += LF[i]; lz += LF[i + 1]; } lx /= LF.length / 2; lz /= LF.length / 2;
  let ux = best.x - lx, uz = best.z - lz; const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul;
  let bx = best.x + ux * BOOTH_IN, bz = best.z + uz * BOOTH_IN;
  for (let k = 0; k < 20 && (inAny(bx, bz, blds) || inAny(bx, bz, parks) || nearPath(bx, bz, 1.5)); k++) { bx += ux; bz += uz; }
  const yaw = Math.round(Math.atan2(-ux, -uz) * 180 / Math.PI); // the booth window faces the car park (-u)
  const pave = [];
  for (let gx = Math.floor((bx - PLAZA_R) / PAVE_STEP); gx <= Math.ceil((bx + PLAZA_R) / PAVE_STEP); gx++) for (let gz = Math.floor((bz - PLAZA_R) / PAVE_STEP); gz <= Math.ceil((bz + PLAZA_R) / PAVE_STEP); gz++) {
    const x = (gx + 0.5) * PAVE_STEP, z = (gz + 0.5) * PAVE_STEP;
    if (Math.hypot(x - bx, z - bz) > PLAZA_R || inAny(x, z, blds) || inAny(x, z, parks) || inAny(x, z, water) || inAny(x, z, wet)) continue;
    pave.push([r1(x), r1(z)]);
  }
  const near = (P, r) => [...marsh, ...flats].some(Q => P.b[0] < Q.b[2] + r && P.b[2] > Q.b[0] - r && P.b[1] < Q.b[3] + r && P.b[3] > Q.b[1] - r);
  const wtr = water.filter(P => near(P, 0)), wl = paths.filter(p => near(p, PATH_NEAR)).map(p => p.f.map(r1));
  const row = [id, marsh.map(P => P.f.map(r1)), flats.map(P => P.f.map(r1)), wtr.map(P => P.f.map(r1)), wl, chans, boards, [r1(bx), r1(bz), yaw], pave.flat(), parks.map(P => P.f.map(r1))];
  rows.push(row);
  const len = L => { let s = 0; for (let i = 2; i < L.length; i += 2) s += Math.hypot(L[i] - L[i - 2], L[i + 1] - L[i - 1]); return s; };
  stats.push(`${id}: marsh ${Math.round(marsh.reduce((s, P) => s + area(P.f), 0))} m2, tidal flat ${Math.round(flats.reduce((s, P) => s + area(P.f), 0))} m2, ${chans.length} channels, ${boards.length} boardwalks ${Math.round(boards.reduce((s, L) => s + len(L), 0))} m, booth ${Math.hypot(bx - best.x, bz - best.z).toFixed(0)} m out of the car park (park ${best.d.toFixed(0)} m away), ${pave.length} plaza tiles, ${parks.length} car parks`);
}
const body = `// scripts/bake-wetlands.mjs output (do not edit by hand). OSM (ODbL) wetland, tidal flat, water, way, channel, path, park and car park\n`
  + `// shapes; reeds, mud, the ticket booth place and the plaza are generic and estimated. WETLANDS [id, marsh rings, tidal flat rings,\n`
  + `// water rings, way lines, channels, boardwalks (each [[x, z, ...], ...]), booth [x, z, yaw deg], plaza flat [x, z, ...], car park rings]\n`
  + `// (0.1 m)\n`
  + `export const WETLANDS = ${JSON.stringify(rows)};\n`;
if (CHECK) { const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; if (cur !== body) { console.error('[wetlands] --check: public/props/wetlands-data.js differs from the bake'); process.exit(1); } console.log('[wetlands] --check ok'); }
else fs.writeFileSync(OUT, body);
console.log(`[wetlands] ${stats.join('; ')} -> ${(body.length / 1024).toFixed(1)} KB`);

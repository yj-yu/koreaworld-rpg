#!/usr/bin/env node
// [BLDG-A] V75 regional KTX station halls (gpu-a shots-1214-p and -q: Daejeon station and its east plaza 36.33178,127.43411 and Gangneung
// 37.76406,128.89916 read as ordinary blocks, the Gangneung station sign on a shop corner and no station building there). Writes
// public/props-ext/station-halls.json for public/props-ext/station-halls.js (out of the bundle):
//   stations: every station of the KTX and SRT lines in research/nationsim/data/regional_rail.json (kind ktx) outside the Seoul chunks
//   hall: the largest OpenStreetMap (ODbL) building=train_station footprint (closed way, 300 m2 or more) within 250 m of the station
//     point; stations without one are skipped (listed by the bake)
//   front: the footprint edge (10 m or longer) whose outward normal looks most away from the nearest drawn regional track
//     (public/korea/rw_ tiles), weighted by its length: the side the forecourt is on. For a hall over the tracks (the nearest track
//     is inside) the edge with the deepest open forecourt (mean depth x length) instead
//     (V80: of the edges whose 3 m probes mostly meet a road or a building before a drawn track within YARD_PROBE m, when any;
//     open ground between station tracks is not a forecourt: 익산 east side, 목포 west side)
//   over: the hall stands over the tracks (a track point inside the footprint): the station-halls.js block starts at OVER_Y m
//   cov: share of the footprint (3 m grid) inside a building of the national chunk tiles: under COV_MK the module draws the concourse
//     block itself, otherwise only the dressing (glass front, canopy, roof band, forecourt)
//   depth: forecourt depth every 3 m along the front edge: 1 m steps outward until a road (class 6 or less, half width + 1 m), another
//     building or a drawn track (3 m), at most 35 m
//   h: OSM height, else building:levels x 4.5 m, else 12 m (estimated, flagged est 1); ch: height of the chunk building covering most of
//     the footprint (the dressing's top on halls the chunks already draw); cols: column spots [x, z, ...] of a hall over the tracks that
//     the module draws (every 15 m along the edges, 1 m inside, none within 4 m of a drawn track)
// [BLDG-A] V77 (gpu-a shots-1214-s: Cheonan-Asan has no station building under its elevated tracks 36.7940,127.1040, Pyeongtaek
//   station forecourt reads as a parking lot 36.9910,127.0850):
//   station point: snapped to the OSM station of that name (Nominatim, railway=station first, else a bus stop named after the station)
//     within SNAP_R m of the regional_rail point (many are approximate or bus-stop points, 평택지제 lies on Pyeongtaek station); the
//     footprint search is around the snapped point
//   EXTRA: major regional stations off the KTX and SRT lines (평택, Gyeongbu line)
//   landmark: a hall whose footprint a regional hero landmark (public/data/world-static.json heroLandmarks kr, exclusion circle + 5 m)
//     reaches keeps its row with that landmark's id (r[14]); station-halls.js leaves it out while the game has that landmark (부산역 KTX
//     역사, 대전역 KTX 역사, 동대구역 and 광주송정역 KTX 역사 draw those stations)
//   elev: the tracks over the footprint are on a viaduct (half or more of the drawn track points inside are bridge points): the least
//     bridge clearance c there (m; railways.js keeps the rails at ground + c or higher); 0 otherwise. Such a hall is not 'over' (no raised
//     concourse): station-halls.js draws its concourse under the viaduct (top = ground + elev - UNDER_GAP)
// Row: [name, cx, cz, footprint [x, z, ...], front edge index, h, est, over, cov, depth [...], ch, cols, OSM way id, elev, landmark id or 0]
// Input raw/osm/station-halls.json (OSM API v0.6 map call per station, 600 m box, and the Nominatim snap, --fetch; raw/ is not in git;
// Overpass not used).
// Usage: node scripts/bake-station-halls.mjs [--fetch | --landmarks-only] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/station-halls.json'), OUT = path.join(ROOT, 'public/props-ext/station-halls.json');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
export const HALL_R = 250, MIN_A = 300, COV_MK = 0.5, DEPTH_MAX = 35, FRONT_MIN = 10, SNAP_R = 6000, LM_PAD = 5, YARD_PROBE = 80;
// [name, lat, lon, line]: OSM railway=station node positions (ODbL)
// [BLDG-A] V80 + 익산 (node 4090325933; the regional point snapped to a bus stop of that name, away from the station building, way
//   407012634, layer 1 over the tracks). An EXTRA point replaces a regional point of the same name and is not snapped
// [BLDG-A] V86 + 청주 (gpu-a shots-1215-d: no Cheongju station; node 12324407145 by the station, Chungbuk line). Its hall, way
//   445322244, is tagged building=yes, not train_station: a fifth field names the OSM way taken as the hall whatever its building tag
export const EXTRA = [['평택', 36.99082, 127.08532, 'Gyeongbu line'], ['익산', 35.94068, 126.945205, 'Honam line'], ['청주', 36.647102, 127.392339, 'Chungbuk line', 445322244]];
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8'));
const ST = new Map();
for (const l of R.lines) if (l.kind === 'ktx') for (const i of l.stations) {
  const s = R.stations[i], [x, z] = toXZ(s.lat, s.lon);
  if (manifest.chunks[Math.floor(x / CHUNK_SIZE) + ',' + Math.floor(z / CHUNK_SIZE)]) continue;
  ST.set(s.name, { name: s.name, lat: s.lat, lon: s.lon, x, z });
}
for (const [name, lat, lon, , way] of EXTRA) { const [x, z] = toXZ(lat, lon); ST.set(name, { name, lat, lon, x, z, extra: 1, way }); }
const stations = [...ST.values()].sort((a, b) => a.name < b.name ? -1 : 1);

// Match regional landmarks against the same rounded footprints stored in the game.
const LM = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks || []).filter(l => l.kr).map(l => [...toXZ(l.lat, l.lon), l.exclusionRadius || 52, l.id]);
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) { const xi = P[2 * i], zi = P[2 * i + 1], xj = P[2 * j], zj = P[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const segAny = (P, x, z) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; m = Math.min(m, segD(x, z, P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1])); } return m; };
// The landmark standing on the hall comes before a neighbour that only reaches it.
const landmarkAt = P => LM.find(([lx, lz]) => pip(lx, lz, P)) || LM.find(([lx, lz, lr]) => pip(lx, lz, P) || segAny(P, lx, lz) < lr + LM_PAD);

// Regional landmark additions do not require another OSM download.
if (process.argv.includes('--landmarks-only')) {
  if (FETCH) throw Error('Choose either --fetch or --landmarks-only');
  const data = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  let changed = 0;
  for (const row of data.s) {
    const id = landmarkAt(row[3])?.[3] || 0;
    if (row[14] === id) continue;
    console.log('[station-halls]', row[0], row[14], '->', id);
    row[14] = id;
    changed++;
  }
  if (!CHECK && changed) fs.writeFileSync(OUT, JSON.stringify(data) + '\n');
  console.log('[station-halls] landmark changes:', changed, 'of', data.s.length);
  process.exit(CHECK && changed ? 1 : 0);
}

if (FETCH) {
  const sleep = ms => new Promise(f => setTimeout(f, ms)), out = {};
  const getMap = async (b, depth = 0) => {
    let r = null;
    for (let t = 0; t < 3 && !r?.ok; t++) {
      if (t) await sleep(10000);
      r = await fetch('https://api.openstreetmap.org/api/0.6/map?bbox=' + b.map(v => v.toFixed(5)).join(','), { headers: { 'user-agent': 'seoulworld-rpg-bake' } }).catch(() => null);
      if (r?.status === 400 && depth < 2) { const [w, so, e, n] = b, mx = (w + e) / 2, my = (so + n) / 2; const parts = []; for (const q of [[w, so, mx, my], [mx, so, e, my], [w, my, mx, n], [mx, my, e, n]]) parts.push(await getMap(q, depth + 1)); return parts.join('\n'); }
    }
    if (!r?.ok) throw new Error('osm api ' + r?.status);
    await sleep(2000); return r.text();
  };
  const snap = {}, M = 111320;
  for (const s of stations) {
    // Nominatim (OSM data) by name, at most one request a second
    const q = s.name.endsWith('역') ? s.name : s.name + '역';
    const res = s.extra ? [] : await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&limit=20&q=' + encodeURIComponent(q), { headers: { 'user-agent': 'seoulworld-rpg-bake' } }).then(r => r.ok ? r.json() : []).catch(() => []);
    if (!s.extra) await sleep(1100);
    const near = res.map(r => ({ ...r, d: Math.hypot((+r.lat - s.lat) * M, (+r.lon - s.lon) * M * Math.cos(s.lat * Math.PI / 180)) })).filter(r => r.d < SNAP_R && r.name === q);
    const rank = r => r.category === 'railway' && r.type === 'station' ? 0 : r.type === 'train_station' || r.category === 'public_transport' && r.type === 'station' ? 1 : r.type === 'bus_stop' ? 2 : 9;
    const best = near.filter(r => rank(r) < 9).sort((a, b) => rank(a) - rank(b) || a.d - b.d)[0];
    snap[s.name] = best ? [+(+best.lat).toFixed(6), +(+best.lon).toFixed(6), best.category + '=' + best.type, best.osm_type + ' ' + best.osm_id] : null;
    const la = best ? +best.lat : s.lat, lo = best ? +best.lon : s.lon;
    const dla = 300 / 111000, dlo = 300 / (111000 * Math.cos(la * Math.PI / 180)), x = await getMap([lo - dlo, la - dla, lo + dlo, la + dla]), N = new Map(), W = [];
    for (const m of x.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"/g)) N.set(m[1], [+m[2], +m[3]]);
    for (const m of x.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
      const tg = Object.fromEntries([...m[2].matchAll(/<tag k="([^"]+)" v="([^"]*)"/g)].map(a => [a[1], a[2]]));
      if (tg.building !== 'train_station' && +m[1] !== s.way || W.some(w => w.id === +m[1])) continue;
      const g = [...m[2].matchAll(/<nd ref="(\d+)"/g)].map(a => N.get(a[1]));
      if (g.every(Boolean)) W.push({ id: +m[1], layer: +(tg.layer || 0), h: +(tg.height || 0) || 0, lv: +(tg['building:levels'] || 0) || 0, g });
    }
    out[s.name] = W; console.log(`[station-halls] ${s.name}: snapped ${snap[s.name] ? Math.round(near.find(r => +r.lat === +best.lat)?.d ?? 0) + ' m (' + snap[s.name][2] + ')' : 'no'}; ${W.length} train_station footprints`);
  }
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ src: 'OpenStreetMap contributors (ODbL), OSM API and Nominatim ' + new Date().toISOString().slice(0, 10), st: out, snap }));
}
if (!fs.existsSync(RAW)) { console.log('[station-halls] raw/osm/station-halls.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
for (const s of stations) { const q = J.snap?.[s.name]; if (q) { s.lat = q[0]; s.lon = q[1]; [s.x, s.z] = toXZ(q[0], q[1]); } }

// national chunk tiles and rail tiles, as the runtime sees them
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync(path.join(ROOT, 'public/data/korea-overview.bin')); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join(ROOT, 'public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return { ok: false, status: 404 }; };
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const CH = new Map();
const chunk = async (tx, tz) => { const k = tx + ',' + tz; if (!CH.has(k)) CH.set(k, decodeChunk((await kr.buildChunk(tx, tz)).raw)); return CH.get(k); };
const RW = new Map();
const tracksNear = (x, z, r) => {
  const out = [];
  for (let gx = Math.floor((x - r) / 16000); gx <= Math.floor((x + r) / 16000); gx++) for (let gz = Math.floor((z - r) / 16000); gz <= Math.floor((z + r) / 16000); gz++) {
    const k = gx + '_' + gz; if (!RW.has(k)) { const f = path.join(ROOT, 'public/korea/rw_' + k + '.json'); RW.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null); }
    for (const [, a] of RW.get(k)?.t || []) { let px = 0, pz = 0, ps = 0; for (let i = 0; i < a.length; i += 3) { px += a[i]; pz += a[i + 1]; ps += a[i + 2]; const qx = px / 10, qz = pz / 10; if ((qx - x) ** 2 + (qz - z) ** 2 < r * r) out.push([qx, qz, ps & 3, (ps >> 2) / 10]); } }
  }
  return out;
};
const areaOf = P => { let a = 0; for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) a += P[2 * j] * P[2 * i + 1] - P[2 * i] * P[2 * j + 1]; return a / 2; };
const r1 = v => Math.round(v * 10) / 10;
const rows = [], skipped = [], lmOf = [];
for (const s of stations) {
  const W = (J.st[s.name] || []).map(w => {
    let g = w.g; if (g.length > 3 && g[0][0] === g[g.length - 1][0] && g[0][1] === g[g.length - 1][1]) g = g.slice(0, -1);
    let P = g.flatMap(([la, lo]) => toXZ(la, lo)); const a = areaOf(P);
    if (a < 0) { const Q = []; for (let i = P.length / 2 - 1; i >= 0; i--) Q.push(P[2 * i], P[2 * i + 1]); P = Q; }
    let cx = 0, cz = 0; for (let i = 0; i < P.length; i += 2) { cx += P[i]; cz += P[i + 1]; } cx /= P.length / 2; cz /= P.length / 2;
    return { ...w, P, A: Math.abs(a), cx, cz };
  }).filter(w => w.P.length >= 6 && w.A >= MIN_A && Math.hypot(w.cx - s.x, w.cz - s.z) < HALL_R).sort((a, b) => b.A - a.A || a.id - b.id);
  if (!W.length) { skipped.push(s.name); continue; }
  const w = W[0], P = w.P, n = P.length / 2;
  const lm = landmarkAt(P.map(r1));
  if (lm) lmOf.push(s.name + ' (' + lm[3] + ')');
  // tracks: nearest drawn track point to the centroid (300 m), any inside the footprint
  const T = tracksNear(w.cx, w.cz, 300); let tx = null, td = Infinity;
  for (const [x, z] of T) { const d = Math.hypot(x - w.cx, z - w.cz); if (d < td) { td = d; tx = [x, z]; } }
  // elev: half or more of the drawn track points inside are bridge points (state 1): their least clearance; such a hall is not 'over'
  const TI = T.filter(([x, z]) => pip(x, z, P)), TB = TI.filter(t => t[2] === 1);
  const elev = TI.length && TB.length * 2 >= TI.length ? Math.min(...TB.map(t => t[3])) : 0;
  const inside = TI.length > 0 ? 1 : 0, over = !elev && (inside || w.layer >= 1) ? 1 : 0;
  // chunk tiles around the footprint
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); }
  const B = [], RD = [];
  for (let cx = Math.floor((x0 - 40) / CHUNK_SIZE); cx <= Math.floor((x1 + 40) / CHUNK_SIZE); cx++) for (let cz = Math.floor((z0 - 40) / CHUNK_SIZE); cz <= Math.floor((z1 + 40) / CHUNK_SIZE); cz++) {
    const d = await chunk(cx, cz); for (const b of d.buildings) { const q = Array.from(b.pts); q.h = b.h; B.push(q); } for (const r of d.roads) if (r.c <= 6) RD.push([Array.from(r.pts), r.w]);
  }
  // forecourt depth outward from edge i, every 3 m: 1 m steps until a road, another building or a drawn track (3 m), at most DEPTH_MAX
  const TG = new Map(); for (const [x, z] of T) { const k = Math.floor(x / 10) + ',' + Math.floor(z / 10); (TG.get(k) || TG.set(k, []).get(k)).push([x, z]); }
  const onTrack = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of TG.get((Math.floor(x / 10) + i) + ',' + (Math.floor(z / 10) + j)) || []) if ((a - x) ** 2 + (b - z) ** 2 < 9) return true; return false; };
  const edgeOut = i => { const ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * ((i + 1) % n)], bz = P[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az); let nx = (bz - az) / L, nz = -(bx - ax) / L; if (pip((ax + bx) / 2 + nx * .5, (az + bz) / 2 + nz * .5, P)) { nx = -nx; nz = -nz; } return [ax, az, bx, bz, L, nx, nz]; };
  const depthOf = i => {
    const [ax, az, bx, bz, FL, nx, nz] = edgeOut(i), depth = [];
    for (let t = 1.5; t < FL - 1; t += 3) {
      const sx = ax + (bx - ax) * t / FL, sz = az + (bz - az) * t / FL; let d = 1;
      for (; d <= DEPTH_MAX; d++) { const x = sx + nx * d, z = sz + nz * d; if (onTrack(x, z) || RD.some(([p, rw]) => { for (let k = 0; k + 3 < p.length; k += 2) if (segD(x, z, p[k], p[k + 1], p[k + 2], p[k + 3]) < rw / 2 + 1) return true; return false; }) || B.some(b => pip(x, z, b) && !pip(x - nx * 2, z - nz * 2, P))) break; }
      depth.push(d - 1);
    }
    return depth;
  };
  // yard side (V80, bldg-d probe at 익산): the share of 3 m probes from edge i that meet a drawn track before a road or another
  // building within YARD_PROBE m; open ground between station tracks reads as a deep forecourt otherwise
  const yardOf = i => {
    const [ax, az, bx, bz, FL, nx, nz] = edgeOut(i); let k = 0, m = 0;
    for (let t = 1.5; t < FL - 1; t += 3, m++) {
      const sx = ax + (bx - ax) * t / FL, sz = az + (bz - az) * t / FL;
      for (let d = 1; d <= YARD_PROBE; d++) { const x = sx + nx * d, z = sz + nz * d; if (onTrack(x, z)) { k++; break; } if (RD.some(([p, rw]) => { for (let q = 0; q + 3 < p.length; q += 2) if (segD(x, z, p[q], p[q + 1], p[q + 2], p[q + 3]) < rw / 2 + 1) return true; return false; }) || B.some(b => pip(x, z, b) && !pip(x - nx * 2, z - nz * 2, P))) break; }
    }
    return m ? k / m : 0;
  };
  // front: outward normal (counter-clockwise in x, z with z south: outward = (dz, -dx) / L) most away from the track, times length
  let fi = -1, fs0 = -Infinity;
  // over the tracks: edges facing the yard (half or more of the probes meet a track first) only when no other edge of FRONT_MIN is left
  const town = (over || elev) ? Array.from({ length: n }, (_, i) => Math.hypot(P[2 * ((i + 1) % n)] - P[2 * i], P[2 * ((i + 1) % n) + 1] - P[2 * i + 1]) >= FRONT_MIN && yardOf(i) < 0.5) : [];
  const anyTown = town.some(Boolean);
  const away = tx ? [w.cx - tx[0], w.cz - tx[1]] : [0, 0], aL = Math.hypot(...away) || 1;
  for (let i = 0; i < n; i++) {
    const ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * ((i + 1) % n)], bz = P[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az); if (L < FRONT_MIN) continue;
    const nx = (bz - az) / L, nz = -(bx - ax) / L, mx = (ax + bx) / 2 + nx * 0.5, mz = (az + bz) / 2 + nz * 0.5;
    // over the tracks the nearest track is inside: the edge with the deepest open forecourt (mean depth x length) instead
    if (anyTown && !town[i]) continue;
    const o = pip(mx, mz, P) ? -1 : 1, sc = over || elev ? L * (depthOf(i).reduce((a, v) => a + v, 0) / Math.max(1, Math.floor((L - 2.5) / 3) + 1)) : tx ? L * ((nx * away[0] + nz * away[1]) * o / aL) : L;
    if (sc > fs0) { fs0 = sc; fi = i; }
  }
  if (fi < 0) { skipped.push(s.name + ' (no edge of 10 m)'); continue; }
  const [ax, az, bx, bz, FL, nx, nz] = edgeOut(fi);
  // coverage by chunk buildings (3 m grid inside the footprint)
  let inn = 0, cov = 0; const HC = new Map();
  for (let x = x0 + 1.5; x < x1; x += 3) for (let z = z0 + 1.5; z < z1; z += 3) if (pip(x, z, P)) { inn++; const b = B.find(b => pip(x, z, b)); if (b) { cov++; HC.set(b.h, (HC.get(b.h) || 0) + 1); } }
  // ch: height of the chunk building covering most of the footprint (0: none)
  const ch = [...HC].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] || 0;
  // cols: columns of a hall over the tracks that the module draws itself: every 15 m along each edge, 1 m inside, none within 4 m of a track
  const cols = [];
  if (over && (inn ? cov / inn : 0) < COV_MK) for (let i = 0; i < n; i++) {
    const ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * ((i + 1) % n)], bz = P[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az);
    for (let t = 0; t < L; t += 15) { let x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; const [, , , , , ox, oz] = edgeOut(i); x -= ox; z -= oz; if (!T.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 16)) cols.push(r1(x), r1(z)); }
  }
  const depth = depthOf(fi);
  const est = w.h ? 0 : 1, h = w.h || (w.lv ? w.lv * 4.5 : 12);
  rows.push([s.name, r1(w.cx), r1(w.cz), P.map(r1), fi, r1(h), est, over, Math.round(inn ? cov / inn * 100 : 0) / 100, depth, r1(ch), cols, w.id, r1(elev), lm ? lm[3] : 0]);
}
const out = JSON.stringify({ src: J.src, note: 'OSM building=train_station footprints of the regional KTX and SRT stations (and EXTRA), station points snapped to OSM by name; front, forecourt depth, viaduct clearance and estimated heights derived (estimated)', s: rows }) + '\n';
if (CHECK) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(ok ? `[station-halls] check ok (${rows.length} halls)` : '[station-halls] check: public/props-ext/station-halls.json is stale'); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log(`[station-halls] ${rows.length} halls of ${stations.length} stations (${rows.filter(r => r[8] < COV_MK).length} drawn as blocks, ${rows.filter(r => r[7]).length} over the tracks) -> ${path.relative(ROOT, OUT)} (${out.length} B); skipped: ${skipped.join(', ')}; on landmarks (left to them at runtime): ${lmOf.join(', ') || 'none'}`);
for (const r of rows) console.log(`  ${r[0]}: area ${Math.round(Math.abs(areaOf(r[3])))} m2, h ${r[5]}${r[6] ? ' est' : ''}, over ${r[7]}, cov ${r[8]}, forecourt ${Math.min(...r[9])} to ${Math.max(...r[9])} m`);
process.exit(0);

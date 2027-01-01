#!/usr/bin/env node
// Regional car ferry crossings (estimated): one small double-ended car ferry per port, from the port's coastal ferry berth to an island
// pier, for public/traffic-ext/ferries.js. Generic: no operator, timetable or vessel data; island ends are not named.
//   Port berths: the coastal ferry berths that scripts/bake-port-boats.mjs found from ferry terminal stop names (OSM via Overture,
//     ODbL) in Mokpo and Yeosu (public/data/port-boats.bin ferries, kind 1); in Tongyeong the inner city harbour (estimated). The
//     crossing berth is a free stretch of quay within 600 m of that point, away from the moored boats.
//   Water: the cover the runtime draws (scripts/lib/render-terrain.mjs runs src/korea-stream.js buildTerrain on the same keyless online
//     sea and water polygons and DEM as the browser, cached in raw/terrain-cache and raw/terrain-cover), on a 10 m grid 8 km round the
//     berth. A browser that cannot reach the online map tiles builds the same tiles without the sea polygons (WorldCover water stands in,
//     and low land by the sea turns to beach, cover 8), so a cell is water only when it is water in both renders: the bake runs itself
//     once more with render-terrain offline (a child process, as render-terrain keeps one mode per process) to dump that grid to
//     raw/ferry-offline/<port>.bin. Moored port boats count as land.
//   Island end: the nearest island (a land mass inside the grid that does not reach its edge, 0.15 to 25 km2) whose quay is 1.5 to 12 km
//     by water from the port, preferring quays within 150 m of a road (regional roads, public/korea r_ tiles via scripts/lib/korea-cells.mjs).
//   Route: a straight 60 to 160 m run out from each berth (the ferry docks face on), then the cheapest water path between them on cells at
//     least 10 m from land (cost rises within 80 m of land, so it keeps to mid channel), pulled straight where it stays 14 m clear,
//     resampled and smoothed. Every 5 m of the route the hull (9 points, 21 x 5.8 m half sizes, at the runtime heading) is checked on water.
//   Car queue: up to 10 slots 6.5 m apart along a regional road that comes within ROAD_R (60 m) of the quay point, on land in both renders
//     and off buildings; ferries.js lays a concrete slipway from the quay to the road. Both ends must have one; a quay without a road is
//     not used (the island end used to queue straight inland on grass).
// Output: public/traffic-ext/ferries-data.js, an out-of-bundle module exporting FERRIES (format at the end), read by ferries.js.
// Usage: node scripts/bake-ferries.mjs [--check]   (--check: exit 1 when the committed file differs; needs the terrain cache or network)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { cellOf, segD } from './lib/korea-cells.mjs';
import { renderTerrain } from './lib/render-terrain.mjs';
import { HULL, headingAt, routeTable } from '../public/traffic-ext/ferries.js';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/traffic-ext/ferries-data.js'), CHECK = process.argv.includes('--check');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const X = lo => (lo - O.lon) * O.kx, Z = la => (O.lat - la) * O.kz;
const PORTS = [
  { id: 'mokpo', city: '목포', en: 'Mokpo', lat: 34.78191, lon: 126.38534 },
  { id: 'yeosu', city: '여수', en: 'Yeosu', lat: 34.73645, lon: 127.73382 },
  // Tongyeong: the inner city harbour (Gangguan) quay, estimated from the rendered coast; the port-boats ferry berth here is the
  //   Saryangdo terminal in a western inlet, over 10 km by water from any island the rendered coast has
  { id: 'tongyeong', city: '통영', en: 'Tongyeong', lat: 34.83800, lon: 128.41600 },
];
const C = 10, R = 8000, N = 2 * R / C + 1, [HL, HW] = HULL, ROAD_R = 60;
const OFFDIR = path.join(ROOT, 'raw/ferry-offline'), DUMP = process.env.FERRY_DUMP_OFFLINE === '1';
const gridOrigin = P => { const ax = X(P.lon), az = Z(P.lat); return [Math.round(ax / C) * C - R, Math.round(az / C) * C - R]; };
const loadTiles = async (RT, gx0, gz0) => { for (let tx = Math.floor(gx0 / 1000); tx <= Math.floor((gx0 + 2 * R) / 1000); tx++) for (let tz = Math.floor(gz0 / 1000); tz <= Math.floor((gz0 + 2 * R) / 1000); tz++) await RT.tileOf(tx, tz); };
if (DUMP) {
  // child: the offline render's cover round each port, one byte per 10 m cell (255 = no tile)
  const RT = await renderTerrain({ offline: true });
  fs.mkdirSync(OFFDIR, { recursive: true });
  for (const P of PORTS) {
    const [gx0, gz0] = gridOrigin(P); await loadTiles(RT, gx0, gz0);
    const g = Buffer.alloc(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = RT.coverNow(gx0 + i * C, gz0 + j * C); g[j * N + i] = v < 0 ? 255 : v; }
    fs.writeFileSync(path.join(OFFDIR, P.id + '.bin'), g);
  }
  process.exit(0);
}
execFileSync(process.execPath, [import.meta.filename], { env: { ...process.env, FERRY_DUMP_OFFLINE: '1' }, stdio: 'inherit' });
const RT = await renderTerrain({});

// moored port boats (port-boats.bin): obstacles
const PB = fs.readFileSync(path.join(ROOT, 'public/data/port-boats.bin')), boats = [];
for (let i = 0, n = PB.readUInt32LE(8); i < n; i++) { const o = 12 + i * 10; boats.push([PB.readInt32LE(o) / 10, PB.readInt32LE(o + 4) / 10, PB[o + 9] ? 23 : 5.75]); }

const r1 = v => Math.round(v * 10) / 10;
const out = [], stats = {};
for (const P of PORTS) {
  const ax = X(P.lon), az = Z(P.lat), [gx0, gz0] = gridOrigin(P);
  await loadTiles(RT, gx0, gz0);
  const idx = (i, j) => j * N + i, wx = i => gx0 + i * C, wz = j => gz0 + j * C;
  const ci = x => Math.round((x - gx0) / C), cj = z => Math.round((z - gz0) / C);
  const OFF = fs.readFileSync(path.join(OFFDIR, P.id + '.bin'));
  // cover in both renders at a point: [online, offline] (offline -1 outside the grid)
  const covOff = (x, z) => { const i = ci(x), j = cj(z); if (i < 0 || j < 0 || i >= N || j >= N) return -1; const v = OFF[idx(i, j)]; return v === 255 ? -1 : v; };
  const water2 = (x, z) => RT.coverNow(x, z) === 3 && covOff(x, z) === 3, dry2 = (x, z) => { const a = RT.coverNow(x, z), b = covOff(x, z); return a >= 0 && a !== 3 && b >= 0 && b !== 3; };
  const land = new Uint8Array(N * N), block = new Uint8Array(N * N);
  let offDiff = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const on = RT.coverNow(wx(i), wz(j)) === 3, off = OFF[idx(i, j)] === 3; land[idx(i, j)] = on && off ? 0 : 1; if (on !== off) offDiff++; }
  for (const [bx, bz, hl] of boats) {
    if (Math.abs(bx - ax) > R + 50 || Math.abs(bz - az) > R + 50) continue;
    const rr = Math.ceil((hl + 8) / C);
    for (let a = -rr; a <= rr; a++) for (let b = -rr; b <= rr; b++) { const i = ci(bx) + a, j = cj(bz) + b; if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(a, b) * C <= hl + 8) block[idx(i, j)] = 1; }
  }
  // distance to land or boats (chamfer, metres)
  const dL = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) dL[k] = land[k] || block[k] ? 0 : 1e9;
  const D1 = C, D2 = C * Math.SQRT2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = idx(i, j); let v = dL[k]; if (!v) continue; if (i) v = Math.min(v, dL[k - 1] + D1); if (j) { v = Math.min(v, dL[k - N] + D1); if (i) v = Math.min(v, dL[k - N - 1] + D2); if (i < N - 1) v = Math.min(v, dL[k - N + 1] + D2); } dL[k] = v; }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = idx(i, j); let v = dL[k]; if (!v) continue; if (i < N - 1) v = Math.min(v, dL[k + 1] + D1); if (j < N - 1) { v = Math.min(v, dL[k + N] + D1); if (i < N - 1) v = Math.min(v, dL[k + N + 1] + D2); if (i) v = Math.min(v, dL[k + N - 1] + D2); } dL[k] = v; }
  const dAt = (x, z) => { const i = ci(x), j = cj(z); return i < 0 || j < 0 || i >= N || j >= N ? 0 : dL[idx(i, j)]; };
  const wet = (x, z) => water2(x, z) && !boats.some(([bx, bz, hl]) => Math.hypot(bx - x, bz - z) < hl + 6);
  const hullOK = (x, z, yaw, m = 0) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const a of [0, HL + m, -HL - m]) for (const s of [0, HW + m, -HW - m]) if (!wet(x + fx * a + fz * s, z + fz * a - fx * s)) return false; return true; };
  // land masses (4-neighbour)
  const comp = new Int32Array(N * N).fill(-1), comps = [];
  for (let k0 = 0; k0 < N * N; k0++) {
    if (!land[k0] || comp[k0] >= 0) continue;
    const id = comps.length, st = [k0]; comp[k0] = id; let n = 0, edge = false;
    while (st.length) { const k = st.pop(), i = k % N, j = (k - i) / N; n++; if (!i || !j || i === N - 1 || j === N - 1) edge = true; for (const q of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, j ? k - N : -1, j < N - 1 ? k + N : -1]) if (q >= 0 && land[q] && comp[q] < 0) { comp[q] = id; st.push(q); } }
    comps.push({ n, edge, km2: n * C * C / 1e6 });
  }
  // roads and buildings round a point
  const near = (x, z, r) => { const roads = [], blds = []; for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) { const c = cellOf(tx, tz); for (const rd of c.r) roads.push(rd[1]); for (const b of c.b) blds.push(b); } return { roads, blds }; };
  const inBld = (blds, x, z) => blds.some(B => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); } return x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 1; });
  // queue slots from a quay point L (n = outward normal, towards the water): along the nearest road within 150 m, else straight inland
  const queue = (Lx, Lz, nx, nz) => {
    const { roads, blds } = near(Lx, Lz, 300), okP = (x, z) => dry2(x, z) && !inBld(blds, x, z);
    let best = null;
    for (const p of roads) for (let i = 0; i + 3 < p.length; i += 2) { const d = segD(Lx, Lz, p[i], p[i + 1], p[i + 2], p[i + 3]); if (d < ROAD_R && (!best || d < best.d)) best = { d, p, i }; }
    const q = [];
    if (best) {
      // nearest point on that segment, then walk the polyline away from the quay
      const { p, i } = best, ux = p[i + 2] - p[i], uz = p[i + 3] - p[i + 1], l2 = ux * ux + uz * uz || 1, t = Math.max(0, Math.min(1, ((Lx - p[i]) * ux + (Lz - p[i + 1]) * uz) / l2));
      let cx = p[i] + ux * t, cz = p[i + 1] + uz * t;
      const fwd = Math.hypot(p[i + 2] - Lx, p[i + 3] - Lz) > Math.hypot(p[i] - Lx, p[i + 1] - Lz);
      const pts = [[cx, cz]]; if (fwd) for (let k = i + 2; k < p.length; k += 2) pts.push([p[k], p[k + 1]]); else for (let k = i; k >= 0; k -= 2) pts.push([p[k], p[k + 1]]);
      // the rebuilt regional roads break streets into short pieces: go on along a piece that starts or ends where this one ends (up to 4)
      for (let hop = 0, used = new Set([p]); hop < 4; hop++) {
        const [ex, ez] = pts[pts.length - 1]; let nxt = null;
        for (const o of roads) { if (used.has(o) || o.length < 4) continue; if (Math.hypot(o[0] - ex, o[1] - ez) < 1.5) { nxt = []; for (let k = 2; k < o.length; k += 2) nxt.push([o[k], o[k + 1]]); } else if (Math.hypot(o[o.length - 2] - ex, o[o.length - 1] - ez) < 1.5) { nxt = []; for (let k = o.length - 4; k >= 0; k -= 2) nxt.push([o[k], o[k + 1]]); } if (nxt) { used.add(o); break; } }
        if (!nxt) break; pts.push(...nxt);
      }
      let s = 0, want = 0, seg = 0;
      while (q.length < 10 && seg < pts.length - 1) {
        const [x0, z0] = pts[seg], [x1, z1] = pts[seg + 1], L = Math.hypot(x1 - x0, z1 - z0);
        if (want <= s + L) { const f = (want - s) / (L || 1), x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; if (!okP(x, z)) break; q.push([r1(x), r1(z), Math.atan2(x0 - x1, z0 - z1)]); want += 6.5; }
        else { s += L; seg++; }
      }
    }
    return { q, road: !!best && q.length >= 4, rd: best ? best.d : 999 };
  };
  // berths on the quay of land mass `id` (coast cells within maxR of x, z): C = centre at the berth (HL + 9 m off the quay cell centre, so the
  // ramp end is past the 10 m quay cell the runtime looks up), Pt = end of the straight run out
  const berths = (id, x, z, maxR) => {
    const res = [];
    for (let j = cj(z - maxR); j <= cj(z + maxR); j += 2) for (let i = ci(x - maxR); i <= ci(x + maxR); i += 2) {
      if (i < 4 || j < 4 || i >= N - 4 || j >= N - 4) continue;
      const k = idx(i, j); if (comp[k] !== id) continue;
      if (land[k - 1] && land[k + 1] && land[k - N] && land[k + N]) continue; // not on the coast
      let gx = 0, gz = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (!land[idx(i + a, j + b)]) { gx += a; gz += b; }
      const gl = Math.hypot(gx, gz); if (gl < 4) continue;
      const nx = gx / gl, nz = gz / gl, Lx = wx(i), Lz = wz(j), Cx = Lx + nx * (HL + 9), Cz = Lz + nz * (HL + 9), yaw = Math.atan2(-nx, -nz);
      if (!hullOK(Cx, Cz, yaw, 1)) continue;
      let run = 0; for (let r = 60; r <= 160; r += 10) { if (dAt(Cx + nx * r, Cz + nz * r) >= 25) { run = r; break; } }
      if (!run) continue;
      let ok = true; for (let s = 0; s <= run && ok; s += 5) ok = hullOK(Cx + nx * s, Cz + nz * s, yaw, 0.5);
      if (ok) res.push({ Lx, Lz, nx, nz, Cx, Cz, yaw, Px: Cx + nx * run, Pz: Cz + nz * run, d: Math.hypot(Lx - x, Lz - z) });
    }
    return res;
  };
  const why = { berths: 0, roadNear: 0, short: 0 };
  const withQueue = (list, score) => { let best = null; why.berths += list.length; for (const b of list.sort((p, q) => score(p) - score(q)).slice(0, 200)) { const Q = queue(b.Lx, b.Lz, b.nx, b.nz); if (Q.rd < ROAD_R) why.roadNear++; if (!Q.road) { if (Q.rd < ROAD_R) why.short++; continue; } const sc = score(b) + Q.rd * 2; const o = { ...b, ...Q, sc }; withQueue.all.push(o); if (!best || sc < best.sc) best = o; } return best; };
  // port end: the land mass round the moored ferry berth
  let mainId = -1; { let bd = 1e9; for (let b = -40; b <= 40; b++) for (let a = -40; a <= 40; a++) { const i = ci(ax) + a, j = cj(az) + b, k = idx(i, j); if (land[k] && Math.hypot(a, b) < bd) { bd = Math.hypot(a, b); mainId = comp[k]; } } }
  withQueue.all = []; const A0 = withQueue(berths(mainId, ax, az, 600), b => b.d);
  if (!A0) { console.error(`[ferries] ${P.id}: no port berth (${JSON.stringify(why)}: hull on water in both renders, a road within ${ROAD_R} m, 4 dry queue slots)`); process.exit(1); }
  // try the best port berths in turn: a berth whose run-out meets the channel at a tight turn can leave the hull over land
  const Alist = withQueue.all.sort((p, q) => p.sc - q.sc).filter((b, k, L) => L.slice(0, k).every(o => Math.hypot(o.Lx - b.Lx, o.Lz - b.Lz) > 40)).slice(0, 6);
  let got = null, A = A0, B = null;
  for (const Ac of (A0 ? Alist : [])) { A = Ac;
  // cheapest water path from A's run-out point (Dijkstra, 8 neighbours)
  const dist = new Float64Array(N * N).fill(Infinity), prev = new Int32Array(N * N).fill(-1), heap = [];
  const push = (k, d) => { heap.push([d, k]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  const s0 = idx(ci(A.Px), cj(A.Pz)); dist[s0] = 0; push(s0, 0);
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (heap.length) {
    const [d, k] = pop(); if (d > dist[k]) continue;
    const i = k % N, j = (k - i) / N;
    for (const [a, b, l] of NB) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const q = idx(ii, jj); if (dL[q] < 10) continue; const nd = d + l * C * (1 + 3 * Math.max(0, (80 - dL[q]) / 80)); if (nd < dist[q]) { dist[q] = nd; prev[q] = k; push(q, nd); } }
  }
  // island end
  B = null;
  comps.forEach((c, id) => {
    if (c.edge || id === mainId || c.km2 < 0.15 || c.km2 > 25) return;
    // any coast cell of this island: search round its cells' centre is not enough for long islands, so scan the grid once per island
    let sx = 0, sz = 0, n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < N * N; k++) if (comp[k] === id) { const i = k % N, j = (k - i) / N; sx += wx(i); sz += wz(j); n++; x0 = Math.min(x0, wx(i)); x1 = Math.max(x1, wx(i)); z0 = Math.min(z0, wz(j)); z1 = Math.max(z1, wz(j)); }
    const list = berths(id, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 20).map(b => ({ ...b, w: dist[idx(ci(b.Px), cj(b.Pz))] })).filter(b => b.w >= 1500 && b.w <= 12000);
    if (!list.length) return;
    const b = withQueue(list, q => q.w); if (b && (!B || b.sc < B.sc)) B = { ...b, km2: c.km2 };
  });
  if (!B) continue;
  // path: back from B's run-out to A's, then pull straight and smooth
  let cells = []; for (let k = idx(ci(B.Px), cj(B.Pz)); k >= 0; k = prev[k]) cells.push([wx(k % N), wz(Math.floor(k / N))]); cells.reverse();
  const clear = (x0, z0, x1, z1, m) => { const L = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s <= L; s += 5) if (dAt(x0 + (x1 - x0) * s / L, z0 + (z1 - z0) * s / L) < m) return false; return true; };
  // resample every 20 m, keep the two straight runs, Chaikin smooth the middle three times
  const resample = (Q, step) => { const o = [Q[0]]; let carry = 0; for (let k = 1; k < Q.length; k++) { const [x0, z0] = Q[k - 1], [x1, z1] = Q[k], L = Math.hypot(x1 - x0, z1 - z0); let s = step - carry; while (s < L) { o.push([x0 + (x1 - x0) * s / L, z0 + (z1 - z0) * s / L]); s += step; } carry = L - (s - step); } o.push(Q[Q.length - 1]); return o; };
  // pull straight where the line keeps m metres clear (wider first: the hull swings at a turn), smooth, then check the hull every 5 m
  const build = m => {
    const pulled = [cells[0]];
    for (let a = 0; a < cells.length - 1;) { let b = cells.length - 1; while (b > a + 1 && !clear(cells[a][0], cells[a][1], cells[b][0], cells[b][1], m)) b--; pulled.push(cells[b]); a = b; }
    let pts = [[A.Cx, A.Cz], [A.Px, A.Pz], ...pulled.slice(1, -1), [B.Px, B.Pz], [B.Cx, B.Cz]];
    let mid = resample(pts.slice(1, -1), 20);
    for (let it = 0; it < 3; it++) { const o = [mid[0]]; for (let k = 0; k < mid.length - 1; k++) { const [a, b] = [mid[k], mid[k + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(mid[mid.length - 1]); mid = o; }
    pts = resample([pts[0], ...mid, pts[pts.length - 1]], 15);
    const flat = pts.flatMap(([x, z]) => [r1(x), r1(z)]), T = routeTable(flat);
    let bad = 0, firstBad = null;
    for (let s = 0; s <= T.L; s += 5) { const [x, z] = T.at(s), yaw = headingAt(T, s); if (!hullOK(x, z, yaw)) { bad++; firstBad ||= [r1(x), r1(z), r1(s)]; } }
    return { pts, flat, T, bad, firstBad, m };
  };
  for (const m of [26, 22, 18, 14]) { got = build(m); if (!got.bad) break; }
  // the turn off the run-out can swing the stern over the quay: run straight out further before turning (only while the straight hull stays on water)
  if (got.bad && got.firstBad[2] < Math.hypot(A.Px - A.Cx, A.Pz - A.Cz) + 80) {
    const run0 = Math.hypot(A.Px - A.Cx, A.Pz - A.Cz), P0 = [A.Px, A.Pz];
    for (let extra = 20; extra <= 100 && got.bad; extra += 20) {
      let ok = true; for (let s = run0; s <= run0 + extra && ok; s += 5) ok = hullOK(A.Cx + A.nx * s, A.Cz + A.nz * s, A.yaw, 0.5);
      if (!ok) break;
      A.Px = A.Cx + A.nx * (run0 + extra); A.Pz = A.Cz + A.nz * (run0 + extra);
      // keep the water path: drop the cells up to the one nearest the new run-out point
      let near = 0, nd = 1e9; cells.forEach(([x, z], k) => { const d = Math.hypot(x - A.Px, z - A.Pz); if (d < nd && k < cells.length / 2) { nd = d; near = k; } });
      const keep = cells; cells = cells.slice(near);
      for (const m of [26, 22, 18, 14]) { got = build(m); if (!got.bad) break; }
      if (got.bad) cells = keep;
    }
    if (got.bad) { A.Px = P0[0]; A.Pz = P0[1]; }
  }
  if (!got.bad) break;
  }
  if (!B) { console.error(`[ferries] ${P.id}: no island end (${JSON.stringify(why)})`); process.exit(1); }
  const { pts, flat, T, bad, firstBad } = got;
  stats[P.id] = { len: Math.round(T.L), points: pts.length, clear: got.m, island_km2: +B.km2.toFixed(2), portQueue: A.q.length, portRoad: A.road, islandQueue: B.q.length, islandRoad: B.road, portRoadM: Math.round(A.rd), islandRoadM: Math.round(B.rd), offlineDiffCells: offDiff, hullOff: bad };
  if (bad) { console.error(`[ferries] ${P.id}: hull off water at ${bad} of ${Math.floor(T.L / 5) + 1} checks, first at ${firstBad}`); process.exit(1); }
  const end = e => ({ c: [r1(e.Cx), r1(e.Cz)], land: [r1(e.Lx), r1(e.Lz)], yaw: +e.yaw.toFixed(4), q: e.q.map(([x, z, y]) => [x, z, +y.toFixed(3)]) });
  out.push({ id: P.id, city: P.city, en: P.en, a: end(A), b: end(B), path: flat });
}
// public/traffic-ext/ferries-data.js: export const FERRIES = { estimated, note, routes: [{ id, city, en, a: end, b: end, path: [x, z, ...] }] }
//   end: c = ferry centre at the berth (world x, z), land = quay point, yaw = heading of the ferry's +z end towards the quay at a (towards b's
//   quay the -z end leads), q = car queue slots [x, z, yaw (cars face the ferry)]. path starts at a.c and ends at b.c.
const doc = { estimated: true, note: 'Estimated car ferry crossings (scripts/bake-ferries.mjs): port berths from ferry terminal stop names (OSM via Overture, ODbL), island ends picked from the rendered coast, generic vessel, no real timetable.', routes: out };
const text = '// Generated by node scripts/bake-ferries.mjs; do not edit by hand. Estimated regional car ferry crossings for ferries.js:\n' +
  '//   routes [{ id, city, en, a, b, path }]; a, b = { c: ferry centre at the berth [x, z], land: quay point, yaw: +z end heading at a,\n' +
  '//   q: car queue slots [x, z, yaw] }; path [x, z, ...] from a.c to b.c, world metres (0.1 m).\n' +
  'export const FERRIES = ' + JSON.stringify(doc) + ';\n';
if (CHECK) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; console.log(`[ferries] --check: ${out.length} routes, ${same ? 'same' : 'MISMATCH'}`, JSON.stringify(stats)); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT, text);
console.log(`[ferries] ${out.length} routes, ${text.length} B`, JSON.stringify(stats), 'terrain', JSON.stringify(RT.stats));
process.exit(0);

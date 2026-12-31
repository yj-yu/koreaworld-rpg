// Stair columns of large plain blocks near the camera. The wall shader repeats one window in every bay and storey, so a slab of 13 bays had
//   no stairwell anywhere. Each building with a wall of at least 18 m and six storeys gets one: a bay without rooms, a hand's breadth in front of
//   the wall, with a small window on every landing, half a storey off the rows beside it, between two joints, and its head above the roof edge.
//   Estimates (추정): which bay has the stairs, its colour and the size of the windows. No public data lists them.
//   It stands on the longest wall, one that faces a road if there is one. Left out: glass towers, new apartment towers (they have drawn
//   cores), modelled facades and places with a sign.
//   Drawing: the shared street box pool, +0 draw calls, two boxes a storey and four more for each building within FAR metres.
import { boxPool } from './box-pool.js';
import { hash } from './alley-life.js';
import { bayLines, wallTone } from './civic-fronts.js';
import { FACE, wallClass } from './facade-relief.js';
import { wallSigns } from './wall-signs.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const FAR = 230, FAR_LOW = 110, MAX = 1600, GLASS = .0627; // depth of window glass in box-surface.js
export const LEAST = [18, 6]; // metres of wall, storeys
// Low blocks of flats and small shop buildings: the street wall from 8 m and three storeys, drawn within NEAR metres.
export const LOW = [8, 3], NEAR = 90, MOST = 48; // the nearest ones only: a column is about 12 boxes
const PALE = [[.42, .41, .385], [.46, .43, .37]]; // granite or render beside brick

// Boxes [x along from the middle of the bay, y, z out, sx, sy, sz, colour] of a column over y0 to y1. rows: [sill, lintel] of each storey.
export function columnBoxes(rows, y0, y1, bay, colour, seed) {
  const B = [], H = rows.length > 1 ? rows[1][0] - rows[0][0] : 3, tone = hash(seed, 3) < .5 ? .7 : 1.18, wall = colour.map(v => Math.min(.95, v * tone)), dark = colour.map(v => v * .4);
  const put = (x, a, b, z0, z1, w, c) => B.push([x, (a + b) / 2, (z0 + z1) / 2, w, b - a, z1 - z0, c]);
  const head = .5 + hash(seed, 4) * .9, half = bay / 2 + .04, tall = hash(seed, 5) < .4 ? 1.35 : .85, wide = Math.min(1.5, bay * .5), frame = hash(seed, 6) < .6 ? [.55, .56, .56] : [.09, .092, .098];
  put(0, y0, y1 + head, -.25, .13, half * 2, wall);
  for (const s of [-1, 1]) put(s * (half - .03), y0, y1 + head, .1, .145, .06, dark);
  put(0, y1 + head, y1 + head + .08, -.3, .19, half * 2 + .12, dark);
  for (const [a, b] of rows) {
    const y = (a + b) / 2 + H / 2;
    if (y - tall / 2 < y0 + .3 || y + tall / 2 > y1 - .1) continue;
    put(0, y - tall / 2 - .08, y + tall / 2 + .08, .1, .16, wide + .16, frame);
    put(0, y - tall / 2, y + tall / 2, .115, .115 + GLASS, wide, [.055, .07, .08]);
  }
  return B;
}
// The walls that can carry one: { o, L, seed }, the best of each building. road(x, z, nx, nz): does the wall look at a road?
export function* columnWalls(F, road) {
  const best = new Map();
  for (let o = 0, n = 0; o < F.length; o += FACE) {
    if (!(++n & 1023)) yield;
    const L = Math.hypot(F[o + 2] - F[o], F[o + 3] - F[o + 1]), storeys = F[o + 9] - F[o + 8], h = F[o + 5] - F[o + 4];
    const small = L < LEAST[0] || storeys < LEAST[1] - .2;
    if (L < LOW[0] || storeys < LOW[1] - 1.2 || storeys > 5.4 && small || h / storeys < 2.5 || h / storeys > 4.6 || F[o + 10] >= 5000) continue;
    // On a low house the wall starts below grade. Its buried foot can
    // make two floors look like three and cover the front gate. Odd window
    // blocks use the residential grid, with row 16 at ground level.
    const v = F[o + 9];
    if (small && (v >> 9 & 1) && F[o + 10] < 0 && F[o + 11] < 0 && v % 512 - 16 < LOW[1] - .2) continue;
    const c = wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], F[o], F[o + 1], F[o + 4] - F[o + 10])[0], bay = L / Math.abs(F[o + 7] - F[o + 6]);
    if (c === 0 || c === 3 || c === 8 || small && c === 2 || !(bay > 1.8 && bay < 4.8)) continue;
    yield;
    const x = (F[o] + F[o + 2]) / 2, z = (F[o + 1] + F[o + 3]) / 2, street = road(x, z, F[o + 12], F[o + 13]), score = L + (street ? 25 : 0);
    if (small && !street) continue;
    // walls of one building share its number and its roof edge
    const k = F[o + 20] + ',' + Math.round(F[o + 21] * 4), old = best.get(k);
    if (!old || score > old.score) best.set(k, { o, L, score, small });
  }
  return [...best.values()];
}

export function createStairColumns({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3(), stats = scene.userData.stairColumns = { columns: 0, boxes: 0, ms: 0 };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, key = '';

  function* compute(F) {
    const st = G().streamer, signs = wallSigns(st), out = [];
    const road = (x, z, nx, nz) => { const r = st.nearestRoad?.(x + nx * 4, z + nz * 4, 45); return !!r && (r.x - x) * nx + (r.z - z) * nz > Math.hypot(r.x - x, r.z - z) * .6; };
    for (const { o, L, small } of yield* columnWalls(F, road)) {
      yield;
      const ux = (F[o + 2] - F[o]) / L, uz = (F[o + 3] - F[o + 1]) / L, nx = F[o + 12], nz = F[o + 13], B = bayLines(F, o, F[o], F[o + 1], ux, uz, L), n = B.lines.length - 1, y0 = F[o + 4], y1 = F[o + 21] || F[o + 5];
      if (n < (small ? 3 : 5)) continue;
      const seed = Math.round(F[o] * 4) * 7919 + Math.round(F[o + 1] * 4), first = small ? n >> 1 : Math.round((n - 1) * [.5, .3, .7][Math.floor(hash(seed, 2) * 3) % 3]);
      for (const i of [first, first + 1, first - 1, first + 2, first - 2]) {
        if (i < 1 || i > n - 2) continue;
        const s = (B.lines[i] + B.lines[i + 1]) / 2, x = F[o] + ux * s, z = F[o + 1] + uz * s;
        if (signs.hit(x, z, nx, nz, y0, y1, B.bay / 2 + .3)) continue;
        out.push({ x, z, small, yaw: Math.atan2(nx, nz), B: columnBoxes(B.rows, y0, y1, B.bay, small && B.brick ? PALE[seed & 1] : wallTone(F, o), seed) });
        break;
      }
    }
    return out;
  }

  function draw(px, pz) {
    const R = low || G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [];
    for (const t of tiles.values()) for (const q of t.list) { const d = Math.hypot(q.x - px, q.z - pz); if (d < (q.small ? Math.min(R, NEAR) : R)) near.push([d, q]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0, villas = 0;
    for (const [, q] of near) if (!q.small || villas++ < MOST) for (const [x, y, z, sx, sy, sz, c] of q.B) {
      if (n >= MAX) break;
      // upside down: smooth paint without rust (box-surface.js)
      M.makeRotationZ(Math.PI).setPosition(x, y, z).premultiply(T.makeRotationY(q.yaw).setPosition(q.x, 0, q.z)).scale(S.set(sx, sy, sz)).toArray(PM, n * 16); PC.set(c, n * 3); n++;
    }
    stats.columns = near.length; stats.boxes = n;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('stair-columns', PM, PC, n);
  }

  // At most 1 ms at a time: a tile has thousands of walls
  function pump() {
    again = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (!P || !st) return;
    const t0 = performance.now(), at = v => Math.floor(v / 500);
    let changed = false;
    for (const [k, t] of tiles) if (relief.faces(k) !== t.F || Math.abs(at(P.x) - t.tx) > 1 || Math.abs(at(P.z) - t.tz) > 1) { tiles.delete(k); changed = true; }
    for (let tx = at(P.x - FAR); tx <= at(P.x + FAR); tx++) for (let tz = at(P.z - FAR); tz <= at(P.z + FAR); tz++) {
      const k = tx + ',' + tz, F = relief.faces(k);
      if (F && !tiles.has(k) && !(g.manifest?.chunks && !g.manifest.chunks[k])) tiles.set(k, { tx, tz, F, job: compute(F), list: [] });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 1) { if (t.job) again = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 25) + ',' + Math.round(P.z / 25);
    if (changed || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  let again = 0;
  const timer = setInterval(() => { if (!again) pump(); }, 700);
  return { dispose() { clearInterval(timer); dropTurn(again); tiles.clear(); if (pool) { pool.clear('stair-columns'); pool.release(); pool = null; } delete scene.userData.stairColumns; } };
}

// [BLDG-A] V85 Expo sites (gpu-a shots-1215-b Yeosu Expo 34.7530,127.7460: the Expo park drawn as empty grass blocks, no plaza, no ring
//   by the sea). Data public/props/expo-site-data.js (scripts/bake-expo-site.mjs: OSM ODbL park, square, garden, building, car park, pitch,
//   water, way and coastline shapes). Everything drawn on them is generic and estimated: no names, no real marks.
//   boxes (mesh expo-boxes, DC +1): granite paving tiles (PAVE m, alternate tiles a shade darker) on the OSM squares, tree trunks, and a
//     large ring standing by the shore (estimated place, the real one is not mapped): RING_R m to the tube's middle, a RING_T m square
//     tube of RING_N straight pieces, its foot RING_FOOT m up on two legs and a low plinth, its face turned to the main square
//   domes (mesh expo-domes, DC +1): rounded shrubs on a SHRUB m grid in the OSM gardens, and tree crowns on a TREE m grid in the gardens
//     and an OPEN_TREE m grid on the park's open ground; none in squares, buildings, car parks, pitches or water, or within WAY_CLR m of
//     a mapped way
//   Ground tiles span their corners (top 3 cm over the highest, foot 10 cm under the lowest). Items go to the chunk they stand in; those
//   inside a chunk building or on a road (class 6 or less) are left out. Regional chunks only. No collider, no light
// Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it by URL and calls make(L).create(o)
import { EXPO_SITES } from './expo-site-data.js';
export const PAVE = 4, SHRUB = 4, TREE = 12, OPEN_TREE = 18, WAY_CLR = 3, RING_R = 20, RING_T = 2.4, RING_N = 48, RING_FOOT = 1.5, SINK = 0.3;

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(ax + dx * t - x, az + dz * t - z); };
const bb = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
const prep = new WeakMap();
const shapes = row => {
  if (!prep.has(row)) { const R = L => L.map(f => ({ f, b: bb(f) })); prep.set(row, { park: R([row[1]]), squares: R(row[2]), gardens: R(row[3]), keep: R(row[4]), ways: R(row[5]) }); }
  return prep.get(row);
};
const inAny = (x, z, L) => L.some(P => P.b[0] <= x && x <= P.b[2] && P.b[1] <= z && z <= P.b[3] && pipF(x, z, P.f));
const nearWay = (x, z, L, r) => L.some(P => x > P.b[0] - r && x < P.b[2] + r && z > P.b[1] - r && z < P.b[3] + r && (() => { for (let i = 0; i + 3 < P.f.length; i += 2) if (segD(x, z, P.f[i], P.f[i + 1], P.f[i + 2], P.f[i + 3]) < r) return true; return false; })());
// paving, shrubs and trees of one site in [x0, x1) x [z0, z1): [x, z, k (0..1), kind 0 pave | 1 shrub | 2 tree] (the bake counts with it)
export function* expoGrid(row, x0, z0, x1, z1) {
  const S = shapes(row);
  const grid = function* (P, step, jit) {
    const gx0 = Math.floor(Math.max(P.b[0], x0) / step), gx1 = Math.floor(Math.min(P.b[2], x1) / step), gz0 = Math.floor(Math.max(P.b[1], z0) / step), gz1 = Math.floor(Math.min(P.b[3], z1) / step);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const x = (gx + 0.5 + jit * (hash(gx, gz) - 0.5)) * step, z = (gz + 0.5 + jit * (hash(gz + 7, gx + 3) - 0.5)) * step;
      if (x >= x0 && x < x1 && z >= z0 && z < z1 && pipF(x, z, P.f)) yield [x, z, hash(gx * 5 + 1, gz * 3 + 2)];
    }
  };
  for (const P of S.squares) for (const [x, z, k] of grid(P, PAVE, 0)) if (!inAny(x, z, S.keep)) yield [x, z, k, 0];
  const free = (x, z) => !inAny(x, z, S.squares) && !inAny(x, z, S.keep) && !nearWay(x, z, S.ways, WAY_CLR);
  for (const P of S.gardens) {
    for (const [x, z, k] of grid(P, SHRUB, 0.6)) if (k < 0.55 && free(x, z)) yield [x, z, k, 1];
    for (const [x, z, k] of grid(P, TREE, 0.6)) if (free(x, z)) yield [x, z, k, 2];
  }
  for (const [x, z, k] of grid(S.park[0], OPEN_TREE, 0.6)) if (!inAny(x, z, S.gardens) && free(x, z)) yield [x, z, k, 2];
}

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRANITE = lin([0.72, 0.7, 0.66]), GRANITE2 = lin([0.64, 0.62, 0.59]), SHRUB_C = lin([0.2, 0.36, 0.18]), CROWN = lin([0.26, 0.42, 0.22]), CROWN2 = lin([0.22, 0.34, 0.2]),
    TRUNK = lin([0.36, 0.27, 0.2]), RING_C = lin([0.86, 0.87, 0.88]), PLINTH = lin([0.6, 0.6, 0.58]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const D2R = PI / 180, inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { boxes: [{ x, y, z, yaw, roll?, s, col }], domes: [...] }, record expoSteps.last
  function* expoSteps({ tx, tz, bAt, rd, H, X = EXPO_SITES }) {
    const boxes = [], domes = [], st = { pave: 0, shrubs: 0, trees: 0, ring: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const free = (x, z) => !inB(x, z) && !rd(x, z, 0.3, 6);
    const x0 = tx * 500, z0 = tz * 500;
    for (const row of X) {
      yield;
      for (const [x, z, k, kind] of expoGrid(row, x0, z0, x0 + 500, z0 + 500)) {
        if (!free(x, z)) { st.skipped++; continue; }
        if (kind === 0) {
          const r = PAVE / 2; let lo = H(x, z), hi = lo; for (const [u, v] of [[r, r], [r, -r], [-r, r], [-r, -r]]) { const g = H(x + u, z + v); lo = Mmin(lo, g); hi = Mmax(hi, g); }
          boxes.push({ x, y: (hi + 0.03 + lo - 0.1) / 2, z, yaw: 0, s: [PAVE + 0.02, hi - lo + 0.13, PAVE + 0.02], col: (Mfloor(x / PAVE) + Mfloor(z / PAVE)) & 1 ? GRANITE : GRANITE2 }); st.pave++;
        } else if (kind === 1) {
          const s = 0.9 + 0.8 * k; domes.push({ x, y: H(x, z) - SINK, z, yaw: k * 9, s: [1.3 * s, 1.1 * s + SINK, 1.3 * s], col: SHRUB_C }); st.shrubs++;
        } else {
          const s = 0.8 + 0.5 * k, g = H(x, z), th = 2.6 * s;
          boxes.push({ x, y: g + th / 2 - SINK / 2, z, yaw: k * 9, s: [0.3 * s, th + SINK, 0.3 * s], col: TRUNK });
          domes.push({ x, y: g + th - 0.6 * s, z, yaw: k * 9, s: [2.6 * s, 3.4 * s, 2.6 * s], col: k < 0.5 ? CROWN : CROWN2 }); st.trees++;
        }
      }
      // the ring: local x across the face, local z = the face normal (yaw turns local z to the main square)
      const [rx, rz, ryaw] = row[6];
      if (inC(rx, rz, tx, tz)) {
        const yaw = ryaw * D2R, ex = Mcos(yaw), ez = -Msin(yaw), g = H(rx, rz), cy = g + RING_FOOT + RING_R + RING_T / 2, seg = 2 * PI * RING_R / RING_N;
        for (let i = 0; i < RING_N; i++) {
          const a = (i + 0.5) / RING_N * 2 * PI, lx = Msin(a) * RING_R, ly = Mcos(a) * RING_R;
          boxes.push({ x: rx + ex * lx, y: cy + ly, z: rz + ez * lx, yaw, roll: -a, s: [seg + 0.12, RING_T, RING_T * 0.85], col: RING_C });
        }
        for (const s of [-1, 1]) { const lx = s * 6; boxes.push({ x: rx + ex * lx, y: (g - SINK + cy - RING_R * Mcos(Math.asin(6 / RING_R))) / 2, z: rz + ez * lx, yaw, s: [1.2, cy - RING_R * Mcos(Math.asin(6 / RING_R)) - g + SINK, 1.6], col: RING_C }); }
        boxes.push({ x: rx, y: g + 0.3 - SINK / 2, z: rz, yaw, s: [18, 0.6 + SINK, 6], col: PLINTH });
        st.ring++;
      }
    }
    expoSteps.last = st;
    return { boxes, domes };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  // unit dome (radius 1, height 1), as royal-tombs.js
  const dome = () => {
    const g = new THREE.SphereGeometry(1, 14, 6, 0, 2 * PI, 0, PI / 2), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r2 = Mmin(1, x * x + z * z); a.setY(i, (1 - r2) ** 0.6); }
    g.computeVertexNormals();
    return g;
  };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.roll) Q.multiply(Q2.setFromAxisAngle(FZ, it.roll)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { boxes: [], domes: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* expoSteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    const near = ctx => EXPO_SITES.some(row => { const [x0, z0, x1, z1] = bb(row[1]), cx = (ctx.tx + 0.5) * 500, cz = (ctx.tz + 0.5) * 500; return Mhypot(Mmax(x0 - cx, 0, cx - x1), Mmax(z0 - cz, 0, cz - z1)) < 900; });
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 3000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'expo-boxes';
    const domes = createStreetProps({
      ...o, geometry: mergeParts([[dome(), [1, 1, 1]]]), maxCount: 3000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).domes : []; }, write,
    });
    domes.mesh.name = 'expo-domes';
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get boxes() { return boxes; }, get domes() { return domes; },
      get busy() { return boxes.busy || domes.busy; },
      update(t, p) { boxes.update(t, p); domes.update(t, p); },
      dispose() { boxes.dispose(); domes.dispose(); cache.clear(); },
    };
  };
  return { expoSteps, expo: o => run(expoSteps(o)), create };
}

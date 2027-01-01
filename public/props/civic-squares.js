// [BLDG-A] V88 civic squares (gpu-a shots-1215-g Gwangju: the 5.18 square in front of the Asia Culture Center, an open stone square with
// no fountain, the old provincial hall a plain block). Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js
// loads it by URL on first use, make(L).create(o). Data public/props/civic-squares-data.js (scripts/bake-civic-squares.mjs): OSM (ODbL)
// shapes only. Everything drawn is generic and estimated (no names, no marks, sizes not measured). The square's stone ground is the
// terrain's (cover 6); this module adds:
//   fountain (the OSM fountain ring): a granite rim RIM_W wide and RIM_H high along every ring edge (level = the highest ground on the
//     ring, down to the lowest - SINK), water tiles WATER m inside it, a central jet JET_H m high and JETS small jets of SMALL_H m on a
//     circle at JET_R of the mean radius around the middle (app-ext/fountains.js moves the water: one more draw near the square)
//   hall front (the hall ring's front edge, facing the square): a pale stone base band along all of it; over its middle PORTICO share
//     a portico: columns every COL_STEP m, COL_OUT m out from the wall, COL_H m high, a canopy over them, and three steps in front
// Two instanced layers (draw calls +2): civic-boxes (unit box), civic-round (unit tapered cylinder), regional chunks only, the items in
// the chunk of the square's middle. No collider, no light. Left out: a water tile in a chunk building; a column or step on a road
export const RIM_W = 0.6, RIM_H = 0.55, WATER = 2, JET_H = 3.2, JETS = 12, SMALL_H = 1.4, JET_R = 0.55, PORTICO = 0.6, COL_STEP = 3.2, COL_OUT = 2.4, COL_H = 7.2, SINK = 0.3;
import { CIVIC_SQUARES } from './civic-squares-data.js';
// Squares whose hall is a landmark with its own model (gwangju-old-provincial-office): only the fountain is drawn here.
export const HALL_OWN = new Set(['gwangju-518']);

export const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
const pipR = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const edgeD = (x, z, P) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
// the hall front edge: [ax, az, bx, bz, length, ux, uz (along), nx, nz (outward)]
export function frontOf(row) {
  const H = row[3], n = H.length / 2, i = row[4], j = (i + 1) % n, ax = H[2 * i], az = H[2 * i + 1], bx = H[2 * j], bz = H[2 * j + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  let a = 0; for (let k = 0; k < n; k++) { const q = (k + 1) % n; a += H[2 * k] * H[2 * q + 1] - H[2 * q] * H[2 * k + 1]; }
  const sg = a > 0 ? 1 : -1;
  return [ax, az, bx, bz, L, ux, uz, sg * uz, -sg * ux];
}

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, atan2: Matan2, sin: Msin, cos: Mcos, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRANITE = lin([0.62, 0.6, 0.56]), WATER_C = lin([0.2, 0.36, 0.42]), STONE = lin([0.8, 0.78, 0.72]), COLUMN = lin([0.86, 0.85, 0.8]), STEP_C = lin([0.56, 0.55, 0.52]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { boxes: [{ x, y, z, yaw, s, col }], round: [...], pool of the fountain }, record civicSteps.last
  function* civicSteps({ tx, tz, bAt, rd, H, X = CIVIC_SQUARES, hallOwn = HALL_OWN }) {
    const boxes = [], round = [], st = { rim: 0, water: 0, jets: 0, columns: 0, steps: 0, skipped: 0 };
    let pool = null; // [x, water level, z, mean radius]
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (const row of X) {
      yield;
      const [, SQ, F] = row, [cx, cz] = mid(SQ);
      if (!inC(cx, cz, tx, tz)) continue;
      // fountain
      const [fx, fz] = mid(F); let lo = Infinity, hi = -Infinity, rs = 0;
      for (let i = 0; i < F.length; i += 2) { const g = H(F[i], F[i + 1]); lo = Mmin(lo, g); hi = Mmax(hi, g); rs += Mhypot(F[i] - fx, F[i + 1] - fz); }
      const fr = rs / (F.length / 2), top = hi + RIM_H;
      for (let i = 0, n = F.length / 2; i < n; i++) {
        const j = (i + 1) % n, ax = F[2 * i], az = F[2 * i + 1], bx = F[2 * j], bz = F[2 * j + 1], el = Mhypot(bx - ax, bz - az); if (el < 0.1) continue;
        boxes.push({ x: (ax + bx) / 2, y: (top + lo - SINK) / 2, z: (az + bz) / 2, yaw: Matan2(bx - ax, bz - az), s: [RIM_W, top - lo + SINK, el + RIM_W * 0.6], col: GRANITE }); st.rim++;
      }
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (let i = 0; i < F.length; i += 2) { a0 = Mmin(a0, F[i]); a1 = Mmax(a1, F[i]); b0 = Mmin(b0, F[i + 1]); b1 = Mmax(b1, F[i + 1]); }
      for (let x = Mfloor(a0 / WATER) * WATER + WATER / 2; x < a1; x += WATER) for (let z = Mfloor(b0 / WATER) * WATER + WATER / 2; z < b1; z += WATER) {
        if (!pipR(x, z, F) || edgeD(x, z, F) < WATER / 2 + RIM_W / 2 - 0.05) continue;
        if (inB(x, z)) { st.skipped++; continue; }
        boxes.push({ x, y: top - 0.2, z, yaw: 0, s: [WATER + 0.02, 0.1, WATER + 0.02], col: WATER_C }); st.water++;
      }
      pool = [fx, top - 0.15, fz, fr]; st.jets += 1 + JETS;
      // hall front
      if (hallOwn.has(row[0])) continue;
      const [ax, az, , , FL, ux, uz, nx, nz] = frontOf(row), yaw = Matan2(ux, uz), g = H(ax + ux * FL / 2 + nx, az + uz * FL / 2 + nz);
      boxes.push({ x: ax + ux * FL / 2 + nx * 0.2, y: g + 0.3 - SINK / 2, z: az + uz * FL / 2 + nz * 0.2, yaw, s: [0.4, 0.6 + SINK, FL], col: STONE });
      const t0 = FL * (1 - PORTICO) / 2, t1 = FL - t0, span = t1 - t0, tm = (t0 + t1) / 2;
      const n = Math.max(2, Math.round(span / COL_STEP) + 1);
      for (let k = 0; k < n; k++) {
        const t = t0 + span * k / (n - 1), x = ax + ux * t + nx * COL_OUT, z = az + uz * t + nz * COL_OUT;
        if (rd(x, z, 0.4, 6)) { st.skipped++; continue; }
        const gc = H(x, z);
        round.push({ x, y: (gc - SINK + g + COL_H) / 2, z, yaw: 0, s: [0.38, g + COL_H - gc + SINK, 0.38], col: COLUMN }); st.columns++;
      }
      const px = ax + ux * tm, pz = az + uz * tm;
      boxes.push({ x: px + nx * (COL_OUT + 0.3) / 2, y: g + COL_H + 0.3, z: pz + nz * (COL_OUT + 0.3) / 2, yaw, s: [COL_OUT + 0.6, 0.6, span + 1], col: STONE });
      for (let k = 0; k < 3; k++) {
        const d = COL_OUT + 0.6 + k * 0.4, x = px + nx * d, z = pz + nz * d;
        if (rd(x, z, 0.2, 6)) { st.skipped++; continue; }
        boxes.push({ x, y: g + (0.45 - k * 0.15) / 2 - SINK / 2, z, yaw, s: [0.42, 0.45 - k * 0.15 + SINK, span + 1 - k * 0.2], col: STEP_C }); st.steps++;
      }
    }
    civicSteps.last = st;
    return { boxes, round, pool };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { boxes: [], round: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* civicSteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    const near = ctx => CIVIC_SQUARES.some(r => { const [x, z] = mid(r[1]); return inC(x, z, ctx.tx, ctx.tz); });
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 600, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'civic-boxes';
    const round = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.CylinderGeometry(0.85, 1, 1, 12), [1, 1, 1]]]), maxCount: 64, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).round : []; }, write,
    });
    round.mesh.name = 'civic-round';
    // Moving jets, once the square around the player has been worked out.
    let jets = null, gone = false;
    const spray = p => {
      if (jets) return jets.show?.(p);
      const pool = [...cache.values()].find(c => c.pool)?.pool;
      if (!pool) return;
      jets = {};
      import(new URL('../app-ext/fountains.js', import.meta.url).href).then(F => {
        // The layer's own THREE holds only the few classes boxes need.
        if (!gone) jets = F.jetField(globalThis.__game?.THREE || THREE, o.scene, F.basinJets(...pool, JET_H, JETS, SMALL_H, JET_R));
      }).catch(e => console.warn('[civic squares] fountain', e.message));
    };
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get boxes() { return boxes; }, get round() { return round; },
      get busy() { return boxes.busy || round.busy; },
      update(t, p) { boxes.update(t, p); round.update(t, p); if (p) spray(p); },
      dispose() { boxes.dispose(); round.dispose(); gone = true; jets?.dispose?.(); cache.clear(); },
    };
  };
  return { civicSteps, civic: o => run(civicSteps(o)), create };
}

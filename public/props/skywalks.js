// [BLDG-A] V87 river skywalks (gpu-a shots-1215-e Chuncheon Soyang riverside: no glass-floor walkway over the river, no statue).
// Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it by URL on first use, make(L).create(o).
// Data public/props/skywalks-data.js (scripts/bake-skywalks.mjs): OSM (ODbL) shapes and points only. Everything drawn is generic and
// estimated (the real deck height, panel sizes, rail and pier spacing are not measured; no names, no marks, no likeness):
//   deck: the OSM bridge-area outline at level Y = max(highest ground at the bank end and APPROACH m behind it + BANK_UP, highest
//     ground under the deck + CLEAR) m:
//     TILE m glass panels (pale teal) over a steel frame tile (darker, its edges show between panels), on a grid along the deck axis (bank
//     end to viewpoint), tile centres inside the outline and TILE / 2 m from its edges; a steel fascia beam along every edge
//   rails: every outline edge except those within LAND_CLR m of the bank end: pieces of at most RAIL_SEG m, each a post at its start, a
//     glass panel and a top rail, RAIL_H m high, inset 0.1 m
//   piers: every PIER_STEP m along the axis from the bank end (the first at PIER_STEP), the deck's cross-section there (inside run of a
//     line across the axis, 0.25 m steps): two piers at the middle +- min(1.4, half width - 0.5) (one when narrower than 2 m), from the
//     ground (SINK m down) to the deck frame, and a cross beam under the deck
//   statue: at the OSM statue point a granite plinth (two steps) and an abstract bronze figure (a tapered body and a head), turned to the
//     deck's bank end. A generic figure, not the real statue
// Two instanced layers (draw calls +2): skywalk-boxes (unit box) and skywalk-round (unit tapered cylinder), regional chunks only, the
// items in the chunk of the bank end (deck) and of the statue point. No collider, no light. Left out: a panel or pier inside a chunk
// building; the statue inside a chunk building or on a road
export const TILE = 1.5, RAIL_H = 1.1, RAIL_SEG = 3, LAND_CLR = 7, BANK_UP = 0.15, CLEAR = 0.6, PIER_STEP = 12, SINK = 0.3, APPROACH = 20;
import { SKYWALKS } from './skywalks-data.js';

// the deck's tile grid: [x, z] centres, and the axis frame
export function deckGrid(row) {
  const [, P, [lx, lz], [vx, vz]] = row, L = Math.hypot(vx - lx, vz - lz), ux = (vx - lx) / L, uz = (vz - lz) / L;
  const pip = (x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
  const edgeD = (x, z) => { let m = Infinity; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) { const a = (P[i] - lx) * ux + (P[i + 1] - lz) * uz, b = -(P[i] - lx) * uz + (P[i + 1] - lz) * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const tiles = [];
  for (let a = Math.floor(a0 / TILE) * TILE + TILE / 2; a < a1; a += TILE) for (let b = Math.floor(b0 / TILE) * TILE + TILE / 2; b < b1; b += TILE) {
    const x = lx + ux * a - uz * b, z = lz + uz * a + ux * b;
    if (pip(x, z) && edgeD(x, z) >= TILE / 2 - 0.01) tiles.push([x, z]);
  }
  return { tiles, ux, uz, L, pip, lx, lz };
}

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, atan2: Matan2, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GLASS = lin([0.62, 0.78, 0.8]), FRAME = lin([0.3, 0.32, 0.34]), STEEL = lin([0.46, 0.48, 0.5]), PANEL = lin([0.7, 0.84, 0.86]), PIER = lin([0.66, 0.66, 0.64]),
    GRANITE = lin([0.6, 0.59, 0.56]), GRANITE2 = lin([0.5, 0.49, 0.47]), BRONZE = lin([0.36, 0.3, 0.22]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { boxes: [{ x, y, z, yaw, s, col }], round: [...] }, record skySteps.last
  function* skySteps({ tx, tz, bAt, rd, H, X = SKYWALKS }) {
    const boxes = [], round = [], st = { tiles: 0, rails: 0, piers: 0, statue: 0, skipped: 0, y: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (const row of X) {
      yield;
      const [, P, [lx, lz], , [sx, sz]] = row;
      if (inC(lx, lz, tx, tz)) {
        const G = deckGrid(row), yawA = Matan2(G.ux, G.uz);
        let hi = -Infinity; for (const [x, z] of G.tiles) hi = Mmax(hi, H(x, z)); for (let i = 0; i < P.length; i += 2) hi = Mmax(hi, H(P[i], P[i + 1]));
        // the approach: the bank path behind the land end (APPROACH m back along the axis), so the deck starts at the path level,
        // not at the water's edge (shots-1215-k: at Soyang the land end is at the waterline and the deck lay on the water)
        let bank = H(lx, lz); for (let d = 2; d <= APPROACH; d += 2) bank = Mmax(bank, H(lx - G.ux * d, lz - G.uz * d));
        const Y = Mmax(bank + BANK_UP, hi + CLEAR); st.y = Y; st.bank = bank;
        for (const [x, z] of G.tiles) {
          if (inB(x, z)) { st.skipped++; continue; }
          boxes.push({ x, y: Y - 0.025, z, yaw: yawA, s: [TILE - 0.08, 0.05, TILE - 0.08], col: GLASS });
          boxes.push({ x, y: Y - 0.2, z, yaw: yawA, s: [TILE + 0.02, 0.3, TILE + 0.02], col: FRAME }); st.tiles++;
        }
        // edges: inward normal from the outline's turn
        let ar = 0; const n = P.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; }
        const sg = ar > 0 ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * j], bz = P[2 * j + 1], el = Mhypot(bx - ax, bz - az); if (el < 0.2) continue;
          const ex = (bx - ax) / el, ez = (bz - az) / el, nx = -ez * sg, nz = ex * sg, yaw = Matan2(ex, ez);
          const land = Mhypot(ax - lx, az - lz) < LAND_CLR && Mhypot(bx - lx, bz - lz) < LAND_CLR;
          const k = Math.ceil(el / RAIL_SEG), pl = el / k;
          for (let q = 0; q < k; q++) {
            const t0 = q * pl, cx = ax + ex * (t0 + pl / 2), cz = az + ez * (t0 + pl / 2);
            boxes.push({ x: cx + nx * 0.17, y: Y - 0.2, z: cz + nz * 0.17, yaw, s: [0.35, 0.4, pl + 0.05], col: STEEL });
            if (land) continue;
            const px = ax + ex * t0 + nx * 0.1, pz = az + ez * t0 + nz * 0.1;
            boxes.push({ x: px, y: Y + RAIL_H / 2, z: pz, yaw, s: [0.08, RAIL_H, 0.08], col: STEEL });
            boxes.push({ x: cx + nx * 0.1, y: Y + 0.55, z: cz + nz * 0.1, yaw, s: [0.03, 0.9, pl - 0.12], col: PANEL });
            boxes.push({ x: cx + nx * 0.1, y: Y + RAIL_H, z: cz + nz * 0.1, yaw, s: [0.1, 0.06, pl + 0.02], col: STEEL });
            st.rails++;
          }
        }
        // piers along the axis
        for (let a = PIER_STEP; a < G.L; a += PIER_STEP) {
          let b0 = null, b1 = null;
          for (let b = -40; b <= 40; b += 0.25) { const x = lx + G.ux * a - G.uz * b, z = lz + G.uz * a + G.ux * b; if (G.pip(x, z)) { if (b0 === null) b0 = b; b1 = b; } }
          if (b0 === null) continue;
          const bm = (b0 + b1) / 2, w = b1 - b0, off = w < 2 ? [0] : [-1, 1].map(s => s * Mmin(1.4, w / 2 - 0.5));
          const mx = lx + G.ux * a - G.uz * bm, mz = lz + G.uz * a + G.ux * bm;
          boxes.push({ x: mx, y: Y - 0.55, z: mz, yaw: yawA, s: [w, 0.4, 0.45], col: STEEL });
          for (const o of off) {
            const x = mx - G.uz * o, z = mz + G.ux * o, g = H(x, z) - SINK, top = Y - 0.75;
            if (inB(x, z) || top - g < 0.2) { st.skipped++; continue; }
            round.push({ x, y: (g + top) / 2, z, yaw: 0, s: [0.38, top - g, 0.38], col: PIER }); st.piers++;
          }
        }
      }
      if (inC(sx, sz, tx, tz)) {
        if (inB(sx, sz) || rd(sx, sz, 0.3, 6)) st.skipped++;
        else {
          const g = H(sx, sz), yaw = Matan2(lx - sx, lz - sz);
          boxes.push({ x: sx, y: g + 0.25 - SINK / 2, z: sz, yaw, s: [3.2, 0.5 + SINK, 3.2], col: GRANITE2 });
          boxes.push({ x: sx, y: g + 0.5 + 0.7, z: sz, yaw, s: [2, 1.4, 2], col: GRANITE });
          round.push({ x: sx, y: g + 1.9 + 0.78, z: sz, yaw, s: [0.42, 1.56, 0.42], col: BRONZE });
          round.push({ x: sx, y: g + 1.9 + 1.56 + 0.17, z: sz, yaw, s: [0.17, 0.34, 0.17], col: BRONZE });
          st.statue++;
        }
      }
    }
    skySteps.last = st;
    return { boxes, round };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { boxes: [], round: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* skySteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    const near = ctx => SKYWALKS.some(([, , [lx, lz], , [sx, sz]]) => inC(lx, lz, ctx.tx, ctx.tz) || inC(sx, sz, ctx.tx, ctx.tz));
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 2400, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'skywalk-boxes';
    const round = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.CylinderGeometry(0.75, 1, 1, 12), [1, 1, 1]]]), maxCount: 96, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).round : []; }, write,
    });
    round.mesh.name = 'skywalk-round';
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get boxes() { return boxes; }, get round() { return round; },
      get busy() { return boxes.busy || round.busy; },
      update(t, p) { boxes.update(t, p); round.update(t, p); },
      dispose() { boxes.dispose(); round.dispose(); cache.clear(); },
    };
  };
  return { skySteps, sky: o => run(skySteps(o)), create };
}

// [BLDG-A] V82 royal tomb precincts (gpu-a shots-1214-w Gimhae, the Suro royal tomb 35.2330,128.8770: no mound, spirit gate, walls or grove;
//   the chunks drew the OSM mound way as an 18 m box). Data public/props/royal-tombs-data.js (scripts/bake-royal-tombs.mjs, OSM ODbL
//   shapes; heights, the gate place and the grove estimated). Generic shapes and colours, no names, no real marks. Procedural, estimated.
//   The chunk box on the mound is removed by the world-static heroLandmarks entry 'gimhae-suro-tomb' (kr, est, exclusionPoly = the OSM
//   mound ring), as heritage-sites.js does for Yeongildae.
//   domes (mesh royal-tomb-domes, DC +1): the grass mound (unit dome x [r, h + SINK, r], base = lowest ground on its rim - SINK) and the
//     dark pine crowns of the grove (dome x [2.6 s, 4.2 s, 2.6 s] on a 2.6 s trunk)
//   boxes (mesh royal-tomb-boxes, DC +1): precinct walls along the OSM lines (2.2 m plaster on a 0.4 m stone footing, a 0.9 m dark tile
//     cap), the spirit gate (two red posts 8.4 m, 7 m apart, two beams, a row of red slats over the top beam, a red centre board), in front
//     of the mound a stone table, two stone posts and two stone figures, and the grove trunks
//   Items go to the chunk they stand in; items inside a chunk building or on a road (class 6 or less) are left out (walls by their middle).
//   No collider, no night light (the grounds are dark at night)
// Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it by URL and calls make(L).create(o)
import { ROYAL_TOMBS } from './royal-tombs-data.js';
export const DOME = 0.75, SINK = 0.3, WALL_H = 2.2, GATE_H = 8.4, GATE_W = 7;
export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRASS = lin([0.42, 0.52, 0.26]), PINE = lin([0.2, 0.32, 0.18]), TRUNK = lin([0.38, 0.27, 0.2]), STONE = lin([0.68, 0.66, 0.62]),
    PLASTER = lin([0.84, 0.8, 0.72]), GIWA = lin([0.2, 0.21, 0.23]), RED = lin([0.62, 0.14, 0.11]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const D2R = PI / 180, inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk of one precinct -> { boxes: [{ x, y, z, yaw, s, col }], domes: [...] }, record tombSteps.last
  function* tombSteps({ tx, tz, bAt, rd, H, T = ROYAL_TOMBS }) {
    const boxes = [], domes = [], st = { mounds: 0, walls: 0, gates: 0, stones: 0, trees: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const free = (x, z) => !inB(x, z) && !rd(x, z, 0.3, 6);
    for (const [, [mx, mz, mr, mh], , walls, [gx, gz, gyaw], trees] of T) {
      yield;
      // mound and the stones in front of it (front = towards the gate)
      const fl = Mhypot(gx - mx, gz - mz) || 1, ux = (gx - mx) / fl, uz = (gz - mz) / fl, nx = -uz, nz = ux, fyaw = Matan2(-uz, ux);
      if (inC(mx, mz, tx, tz)) {
        let lo = H(mx, mz); for (let i = 0; i < 12; i++) lo = Mmin(lo, H(mx + Mcos(i * PI / 6) * mr, mz + Msin(i * PI / 6) * mr));
        const y = lo - SINK; domes.push({ x: mx, y, z: mz, yaw: 0, s: [mr, H(mx, mz) + mh - y, mr], col: GRASS }); st.mounds++;
        const at = (f, s) => [mx + ux * (mr + f) + nx * s, mz + uz * (mr + f) + nz * s];
        const put = (f, s, w, h, d, col) => { const [x, z] = at(f, s), g = H(x, z); if (!free(x, z)) { st.skipped++; return; } boxes.push({ x, y: g + h / 2 - SINK / 2, z, yaw: fyaw, s: [d, h + SINK, w], col }); st.stones++; };
        put(2.2, 0, 1.7, 0.5, 0.9, STONE);
        for (const s of [-1, 1]) { put(3.2, s * 4, 0.38, 2.3, 0.38, STONE); put(6.5, s * 3.6, 0.7, 2, 0.55, STONE); }
      }
      // walls: one box per OSM segment, in the chunk of its middle
      for (const W of walls) for (let i = 0; i + 3 < W.length; i += 2) {
        const ax = W[i], az = W[i + 1], bx = W[i + 2], bz = W[i + 3], cx = (ax + bx) / 2, cz = (az + bz) / 2, l = Mhypot(bx - ax, bz - az);
        if (!inC(cx, cz, tx, tz) || l < 0.3) continue;
        if (!free(cx, cz)) { st.skipped++; continue; }
        const yaw = Matan2(-(bz - az), bx - ax), g = Mmin(H(ax, az), H(bx, bz), H(cx, cz));
        boxes.push({ x: cx, y: g + 0.2 - SINK / 2, z: cz, yaw, s: [l + 0.1, 0.4 + SINK, 0.7], col: STONE });
        boxes.push({ x: cx, y: g + 0.4 + WALL_H / 2, z: cz, yaw, s: [l + 0.05, WALL_H, 0.5], col: PLASTER });
        boxes.push({ x: cx, y: g + 0.4 + WALL_H + 0.17, z: cz, yaw, s: [l + 0.3, 0.35, 0.9], col: GIWA });
        st.walls++;
      }
      // spirit gate (hongsalmun) across the axis
      if (inC(gx, gz, tx, tz)) {
        // the span runs across the axis: (px, pz) = the axis normal; a box turned by yaw + 90 has its x along it
        const yaw = gyaw * D2R, g = H(gx, gz), px = nx, pz = nz;
        const sp = (s, y, w, h, d, col) => boxes.push({ x: gx + px * s, y: g + y, z: gz + pz * s, yaw: yaw + PI / 2, s: [w, h, d], col });
        for (const s of [-1, 1]) { sp(s * GATE_W / 2, GATE_H / 2 - SINK / 2, 0.36, GATE_H + SINK, 0.36, RED); sp(s * GATE_W / 2, 0.15, 0.7, 0.3 + SINK, 0.7, STONE); }
        sp(0, GATE_H - 2.3, GATE_W + 0.8, 0.28, 0.3, RED); sp(0, GATE_H - 0.9, GATE_W + 0.8, 0.28, 0.3, RED);
        for (let s = -GATE_W / 2 + 0.45; s <= GATE_W / 2 - 0.45 + 1e-6; s += 0.45) sp(s, GATE_H - 0.9 + 0.75, 0.07, 1.5, 0.07, RED);
        sp(0, GATE_H - 0.15, 1, 1, 0.12, RED);
        st.gates++;
      }
      // grove
      for (let i = 0; i < trees.length; i += 3) {
        const x = trees[i], z = trees[i + 1], k = trees[i + 2];
        if (!inC(x, z, tx, tz)) continue;
        if (!free(x, z)) { st.skipped++; continue; }
        const g = H(x, z), th = 2.6 * k;
        boxes.push({ x, y: g + th / 2 - SINK / 2, z, yaw: 0, s: [0.32 * k, th + SINK, 0.32 * k], col: TRUNK });
        domes.push({ x, y: g + th - 0.6 * k, z, yaw: (x * 7 + z * 3) % 6, s: [2.6 * k, 4.2 * k, 2.6 * k], col: PINE });
        st.trees++;
      }
    }
    tombSteps.last = st;
    return { boxes, domes };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  // unit dome (radius 1, height 1): height (1 - r^2)^DOME at radius r; the bundle's L.THREE has SphereGeometry only
  const dome = () => {
    const g = new THREE.SphereGeometry(1, 20, 8, 0, 2 * PI, 0, PI / 2), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r2 = Mmin(1, x * x + z * z); a.setY(i, (1 - r2) ** DOME); }
    g.computeVertexNormals();
    return g;
  };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    // one compute per chunk feeds both layers (the dome layer reads what the box layer computed)
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { boxes: [], domes: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* tombSteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    const near = ctx => ROYAL_TOMBS.some(([, [mx, mz]]) => Mhypot((ctx.tx + 0.5) * 500 - mx, (ctx.tz + 0.5) * 500 - mz) < 900);
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 1200, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'royal-tomb-boxes';
    const domes = createStreetProps({
      ...o, geometry: mergeParts([[dome(), [1, 1, 1]]]), maxCount: 600, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).domes : []; }, write,
    });
    domes.mesh.name = 'royal-tomb-domes';
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get boxes() { return boxes; }, get domes() { return domes; },
      get busy() { return boxes.busy || domes.busy; },
      update(t, p) { boxes.update(t, p); domes.update(t, p); },
      dispose() { boxes.dispose(); domes.dispose(); cache.clear(); },
    };
  };
  return { tombSteps, tomb: o => run(tombSteps(o)), create };
}

// [BLDG-A] V90 mountain sites (gpu-a shots-1215-j with terrain on: Busan Hwangnyeongsan had a glass office-like box by the summit masts,
// Mokpo Yudalsan bare slopes with no rocks, no Nojeokbong outcrop, no pavilion, no stairs). Out-of-bundle module (public/props, outside
// totalJS): src/street-props-bundle.js loads it by URL on first use, make(L).create(o). Data public/props/mountain-sites-data.js
// (scripts/bake-mountain-sites.mjs): OSM (ODbL) points and lines only. Everything drawn is generic and estimated (no names, no marks,
// heights and sizes not measured):
//   masts (OSM man_made=mast / communication tower): a square steel lattice MAST_H m high, legs from LEG0 to LEG1 m off the middle in
//     SEGS segments with ring and X braces, a work platform, panel antennas and a top pole; concrete pads under the legs. The tall box
//     the chunks held there is made a low equipment house by src/korea-stream.js (public/props/mountain-sites-drop.js)
//   pavilions (OSM gazebo shelters; their chunk boxes are left out): a stone base from the lowest ground to PAV_BASE m over the highest,
//     a timber deck, posts at the corners (and mid sides over 5 m), lintels, a square four-sided pyramid roof with a ridge cap
//   stairs (OSM highway=steps): stone treads TREAD m apart, each top at the higher ground of its ends
//   rocks: summit rocks round a peak (kind 1), an outcrop of big rounded rocks on a peak (kind 2, Nojeokbong), boulders beside the
//     site's hill paths (every BOULDER_STEP m, by a hash, not within BLD_CLEAR m of a chunk building)
// Three instanced layers (draw calls +3, regional chunks only, items in the chunk of their anchor): mountain-boxes (unit box),
// mountain-rocks (unit low sphere), mountain-roofs (unit four-sided cone). No collider, no light. Left out: anything in a chunk
// building or on a road.
export const MAST_H = 55, LEG0 = 4, LEG1 = 0.9, SEGS = 10, PAV_BASE = 0.45, PAV_POST = 2.8, TREAD = 0.5, BOULDER_STEP = 18, BLD_CLEAR = 15, ROCK_R = 450;
import { MOUNTAIN_SITES } from './mountain-sites-data.js';

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
// anchors of a site row: [x, z] of everything it draws (the chunk that draws it)
export const anchors = row => [...row[1], ...row[2].map(p => [p[0], p[1]]), ...row[3].map(P => [P[0], P[1]]), ...row[4].map(P => [P[0], P[1]]), ...row[5].map(P => [P[0], P[1]])];

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, atan2: Matan2, sin: Msin, cos: Mcos, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const STEEL = lin([0.72, 0.74, 0.76]), PANEL = lin([0.9, 0.9, 0.88]), CONC = lin([0.62, 0.61, 0.58]), STONE = lin([0.58, 0.56, 0.52]), DECK = lin([0.45, 0.33, 0.22]), POST = lin([0.42, 0.2, 0.14]), TILE = lin([0.24, 0.25, 0.27]), STEP = lin([0.6, 0.59, 0.55]);
  const ROCKS = [lin([0.56, 0.54, 0.5]), lin([0.5, 0.49, 0.46]), lin([0.62, 0.6, 0.56])];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { boxes, rocks, roofs: [{ x, y, z, yaw, roll?, s, col }] }, record mountainSteps.last
  function* mountainSteps({ tx, tz, bAt, rd, H, X = MOUNTAIN_SITES }) {
    const boxes = [], rocks = [], roofs = [], st = { masts: 0, pavilions: 0, treads: 0, rocks: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const nearB = (x, z, r) => { for (let a = -r; a <= r; a += r / 2) for (let b = -r; b <= r; b += r / 2) if (inB(x + a, z + b)) return true; return false; };
    const blocked = (x, z) => inB(x, z) || !!rd(x, z, 0.3, 6);
    for (const [, masts, peaks, pavs, steps, paths] of X) {
      yield;
      // masts
      for (const [mx, mz] of masts) {
        if (!inC(mx, mz, tx, tz)) continue;
        if (blocked(mx, mz)) { st.skipped++; continue; }
        const g = Mmin(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => H(mx + a * LEG0, mz + b * LEG0))), hs = MAST_H / SEGS;
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = mx + a * LEG0, z = mz + b * LEG0; boxes.push({ x, y: H(x, z) + 0.15, z, yaw: 0, s: [1.4, 0.9, 1.4], col: CONC }); }
        for (let k = 0; k < SEGS; k++) {
          const y0 = g + 0.6 + k * hs, y1 = y0 + hs, w0 = LEG0 + (LEG1 - LEG0) * k / SEGS, w1 = LEG0 + (LEG1 - LEG0) * (k + 1) / SEGS, wa = (w0 + w1) / 2;
          for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) boxes.push({ x: mx + a * wa, y: (y0 + y1) / 2, z: mz + b * wa, yaw: 0, s: [0.22, hs + 0.1, 0.22], col: STEEL });
          // faces: outward normal (nx, nz), along-face t = (-nz, nx); yaw so local x = t
          for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const yaw = Matan2(nz, -nx) + PI / 2, fx = mx + nx * w1, fz = mz + nz * w1;
            boxes.push({ x: fx, y: y1, z: fz, yaw, s: [2 * w1, 0.12, 0.12], col: STEEL });
            const L0 = Mhypot(w0 + w1, hs), ang = Matan2(hs, w0 + w1), cx = mx + nx * wa, cz = mz + nz * wa;
            for (const sg of [1, -1]) boxes.push({ x: cx + (-nz) * sg * (w1 - w0) / 2, y: (y0 + y1) / 2, z: cz + nx * sg * (w1 - w0) / 2, yaw, roll: sg * ang, s: [L0, 0.09, 0.09], col: STEEL });
          }
        }
        const top = g + 0.6 + MAST_H, wp = LEG0 + (LEG1 - LEG0) * 0.7;
        boxes.push({ x: mx, y: g + 0.6 + MAST_H * 0.7, z: mz, yaw: 0, s: [2 * wp + 1.2, 0.25, 2 * wp + 1.2], col: STEEL });
        for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) boxes.push({ x: mx + nx * (LEG1 + 0.35), y: top - 3, z: mz + nz * (LEG1 + 0.35), yaw: Matan2(nx, nz), s: [0.9, 3.2, 0.25], col: PANEL });
        boxes.push({ x: mx, y: top + 4, z: mz, yaw: 0, s: [0.35, 8, 0.35], col: STEEL });
        st.masts++;
      }
      // pavilions
      for (const P of pavs) {
        if (!inC(P[0], P[1], tx, tz)) continue;
        const n = P.length / 2; let bl = 0, ux = 1, uz = 0, cx = 0, cz = 0;
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Mhypot(P[2 * j] - P[2 * i], P[2 * j + 1] - P[2 * i + 1]); cx += P[2 * i]; cz += P[2 * i + 1]; if (l > bl) { bl = l; ux = (P[2 * j] - P[2 * i]) / l; uz = (P[2 * j + 1] - P[2 * i + 1]) / l; } }
        cx /= n; cz /= n;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz, a = dx * ux + dz * uz, b = -dx * uz + dz * ux; a0 = Mmin(a0, a); a1 = Mmax(a1, a); b0 = Mmin(b0, b); b1 = Mmax(b1, b); }
        const W = Mmax(3, a1 - a0), D = Mmax(3, b1 - b0), ox = cx + ux * (a0 + a1) / 2 - uz * (b0 + b1) / 2, oz = cz + uz * (a0 + a1) / 2 + ux * (b0 + b1) / 2, yaw = Matan2(ux, uz);
        if (rd(ox, oz, 0.3, 6)) { st.skipped++; continue; }
        const W2 = (u, v) => [ox + ux * u - uz * v, oz + uz * u + ux * v];
        const gs = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => H(...W2(a * W / 2, b * D / 2))), lo = Mmin(...gs), hi = Mmax(...gs), fl = hi + PAV_BASE;
        // box local z = u (yaw = atan2(ux, uz)): s = [v size, height, u size]
        boxes.push({ x: ox, y: (fl + lo - 0.4) / 2, z: oz, yaw, s: [D + 0.6, fl - lo + 0.4, W + 0.6], col: STONE });
        boxes.push({ x: ox, y: fl + 0.06, z: oz, yaw, s: [D - 0.2, 0.12, W - 0.2], col: DECK });
        const nu = W > 5 ? 3 : 2, nv = D > 5 ? 3 : 2;
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          if (i > 0 && i < nu - 1 && j > 0 && j < nv - 1) continue;
          const [x, z] = W2(-W / 2 + 0.3 + (W - 0.6) * i / (nu - 1), -D / 2 + 0.3 + (D - 0.6) * j / (nv - 1));
          boxes.push({ x, y: fl + PAV_POST / 2, z, yaw, s: [0.28, PAV_POST, 0.28], col: POST });
        }
        for (const [u, v, su, sv] of [[0, D / 2 - 0.3, W, 0.25], [0, -D / 2 + 0.3, W, 0.25], [W / 2 - 0.3, 0, 0.25, D], [-W / 2 + 0.3, 0, 0.25, D]]) { const [x, z] = W2(u, v); boxes.push({ x, y: fl + PAV_POST + 0.15, z, yaw, s: [sv, 0.3, su], col: POST }); }
        // pyramid roof (square, over the longer side + 1 m eaves): the four-sided cone's corners on the local axes, turned PI / 4 so its
        //   edges run along u and v
        const rh = 0.45 * Mmax(W, D) + 0.6, ry = fl + PAV_POST + 0.3;
        const R = (Mmax(W, D) / 2 + 1) * Math.SQRT2;
        roofs.push({ x: ox, y: ry + rh / 2, z: oz, yaw: yaw + PI / 4, s: [R, rh, R], col: TILE });
        boxes.push({ x: ox, y: ry + rh + 0.1, z: oz, yaw, s: [0.5, 0.35, 0.5], col: TILE });
        st.pavilions++;
      }
      // stairs
      for (const P of steps) {
        if (!inC(P[0], P[1], tx, tz)) continue;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, l = Mhypot(dx, dz); if (l < 0.3) continue;
          const yaw = Matan2(dx, dz);
          for (let t = TREAD / 2; t < l; t += TREAD) {
            const x = ax + dx * t / l, z = az + dz * t / l;
            if (blocked(x, z)) { st.skipped++; continue; }
            const g0 = H(x - dx / l * TREAD / 2, z - dz / l * TREAD / 2), g1 = H(x + dx / l * TREAD / 2, z + dz / l * TREAD / 2), top = Mmax(g0, g1) + 0.05;
            boxes.push({ x, y: top - 0.2, z, yaw, s: [1.5, 0.4, TREAD - 0.04], col: STEP }); st.treads++;
          }
        }
      }
      // rocks
      const rock = (x, z, r, h, k) => {
        if (blocked(x, z)) { st.skipped++; return; }
        rocks.push({ x, y: H(x, z) + h * 0.3, z, yaw: hash(x, z) * 2 * PI, s: [r, h, r * (0.7 + hash(z, x) * 0.5)], col: ROCKS[k % 3] }); st.rocks++;
      };
      for (const [px, pz, kind] of peaks) {
        if (!inC(px, pz, tx, tz)) continue;
        if (kind === 2) {
          rock(px, pz, 9, 13, 0);
          for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + hash(px + k, pz) , d = 8 + hash(pz, px + k) * 5; rock(px + Msin(a) * d, pz + Mcos(a) * d, 3 + hash(k, px) * 3, 4 + hash(px, k) * 5, k); }
        } else for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI + hash(px, pz + k), d = 3 + hash(px + k, pz) * 12; rock(px + Msin(a) * d, pz + Mcos(a) * d, 2 + hash(k, pz) * 3, 2.5 + hash(pz, k) * 5, k); }
      }
      const rp = peaks.find(p => p[2] === 1);
      if (rp) for (const P of paths) {
        if (!inC(P[0], P[1], tx, tz)) continue;
        let acc = 0;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, l = Mhypot(dx, dz); if (l < 0.1) continue;
          for (let t = (BOULDER_STEP - acc % BOULDER_STEP) % BOULDER_STEP; t < l; t += BOULDER_STEP) {
            const x0 = ax + dx * t / l, z0 = az + dz * t / l, hv = hash(x0, z0);
            if (hv > 0.55 || Mhypot(x0 - rp[0], z0 - rp[1]) > ROCK_R) continue;
            const sd = hv < 0.27 ? 1 : -1, off = 2.5 + hash(z0, x0) * 3.5, x = x0 - dz / l * sd * off, z = z0 + dx / l * sd * off;
            if (nearB(x, z, BLD_CLEAR)) { st.skipped++; continue; }
            const n = 1 + Mfloor(hash(x, z) * 3);
            for (let k = 0; k < n; k++) rock(x + (k ? (hash(k, x) - 0.5) * 3 : 0), z + (k ? (hash(z, k) - 0.5) * 3 : 0), 0.6 + hash(x + k, z) * 1.2, 0.5 + hash(z + k, x) * 1.3, k);
          }
          acc += l;
        }
      }
    }
    mountainSteps.last = st;
    return { boxes, rocks, roofs };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.roll) Q.multiply(QR.setFromAxisAngle(FZ, it.roll)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const near = ctx => MOUNTAIN_SITES.some(r => anchors(r).some(([x, z]) => inC(x, z, ctx.tx, ctx.tz)));
    const steps = function* (ctx) { const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* mountainSteps(ctx)); if (cache.size > 32) cache.delete(cache.keys().next().value); } return cache.get(k); };
    const layer = (name, geometry, maxCount, key) => {
      const l = createStreetProps({ ...o, geometry, maxCount, radius: [1500, 900], move: 60, target: 'coll', col: true, compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) && near(ctx) ? (yield* steps(ctx))[key] : []; }, write });
      l.mesh.name = name; return l;
    };
    const boxes = layer('mountain-boxes', mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), 4000, 'boxes');
    const rocks = layer('mountain-rocks', mergeParts([[new THREE.SphereGeometry(1, 7, 5), [1, 1, 1]]]), 600, 'rocks');
    const roofs = layer('mountain-roofs', mergeParts([[new THREE.CylinderGeometry(0, 1, 1, 4), [1, 1, 1]]]), 32, 'roofs');
    const all = [boxes, rocks, roofs];
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get rocks() { return rocks; }, get roofs() { return roofs; },
      get busy() { return all.some(l => l.busy); },
      update(t, p) { for (const l of all) l.update(t, p); },
      dispose() { for (const l of all) l.dispose(); cache.clear(); },
    };
  };
  return { mountainSteps, mountain: o => run(mountainSteps(o)), create };
}

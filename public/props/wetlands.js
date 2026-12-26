// [BLDG-A] V84 coastal wetlands (gpu-a shots-1214-z Suncheonman 34.8870,127.5090: open grass where the reed beds, the tidal flat, the
//   boardwalks and the entrance are). Data public/props/wetlands-data.js (scripts/bake-wetlands.mjs: OSM ODbL wetland, tidal flat, water,
//   way, channel, path, park and car park shapes). Everything drawn on them is generic and estimated: no names, no real marks.
//   The reeds are public/props/reed-beds.js, which this module gets near a site; mud, creeks and pools are those of the sea (public/nature/tidal-flats.js)
//   boxes (mesh wetland-boxes, DC +1):
//     boardwalks: along the OSM wooden or bridge paths, a 2.4 m timber deck BOARD_Y m over the ground on legs, posts every piece and two
//       hand rails
//     entrance (estimated place): a small ticket booth (pale walls, a dark window band towards the car park, a flat roof with an overhang)
//       and granite plaza tiles around it
//     car parks: asphalt tiles and white stall lines (2.5 x 5 m stalls in two-row bays with a 6 m aisle, along the ring's long axis) in the
//       OSM amenity=parking rings
//   Items go to the chunk they stand in; plaza and car park tiles inside a chunk building or on a road (class 6 or less) are
//   left out. Regional chunks only. No collider, no night light
// Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it by URL and calls make(L).create(o)
import { WETLANDS } from './wetlands-data.js';
export const BOARD_Y = 0.6, SINK = 0.3;
const REED_ON = 1900, REED_OFF = 2400; // metres from the middle of a site's marsh

const pipF = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const bb = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const WOOD = lin([0.52, 0.38, 0.25]), POST = lin([0.4, 0.29, 0.2]), WALL = lin([0.86, 0.85, 0.8]), GLASS = lin([0.18, 0.22, 0.26]), ROOF = lin([0.32, 0.34, 0.36]),
    GRANITE = lin([0.7, 0.68, 0.64]), ASPH = lin([0.26, 0.27, 0.28]), LINE = lin([0.9, 0.9, 0.88]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const D2R = PI / 180, inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // one chunk -> { boxes: [{ x, y, z, yaw, s, col }] }, record wetSteps.last
  function* wetSteps({ tx, tz, bAt, rd, H, W = WETLANDS }) {
    const boxes = [], st = { board: 0, booth: 0, plaza: 0, lot: 0, lines: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const free = (x, z) => !inB(x, z) && !rd(x, z, 0.3, 6);
    // a flat ground tile of half size r: its top 3 cm over the highest corner, its foot 10 cm under the lowest
    const tile = (x, z, r, yaw, col) => { let lo = H(x, z), hi = lo; for (const [u, v] of [[r, r], [r, -r], [-r, r], [-r, -r]]) { const g = H(x + u, z + v); lo = Mmin(lo, g); hi = Mmax(hi, g); } boxes.push({ x, y: (hi + 0.03 + lo - 0.1) / 2, z, yaw, s: [2 * r + 0.02, hi - lo + 0.13, 2 * r + 0.02], col }); };
    for (const row of W) {
      yield;
      const [, , , , , , boards, [bx, bz, byaw], pave, lots] = row;
      const pieces = (Lx, step, fn) => { for (let i = 0; i + 3 < Lx.length; i += 2) { const ax = Lx[i], az = Lx[i + 1], bx2 = Lx[i + 2], bz2 = Lx[i + 3], l = Mhypot(bx2 - ax, bz2 - az), n = Math.max(1, Math.ceil(l / step)); for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n; fn(ax + (bx2 - ax) * t0, az + (bz2 - az) * t0, ax + (bx2 - ax) * t1, az + (bz2 - az) * t1, l / n); } } };
      // boardwalks
      for (const B of boards) pieces(B, 3, (ax, az, bx2, bz2, l) => {
        const cx = (ax + bx2) / 2, cz = (az + bz2) / 2; if (!inC(cx, cz, tx, tz)) return;
        const yaw = Matan2(-(bz2 - az), bx2 - ax), ux = (bx2 - ax) / (l || 1), uz = (bz2 - az) / (l || 1), nx = -uz, nz = ux, g = Mmax(H(ax, az), H(bx2, bz2), H(cx, cz)), dy = g + BOARD_Y;
        boxes.push({ x: cx, y: dy, z: cz, yaw, s: [l + 0.05, 0.12, 2.4], col: WOOD });
        for (const s of [-1, 1]) {
          boxes.push({ x: cx + nx * s * 1.15, y: dy + 0.95, z: cz + nz * s * 1.15, yaw, s: [l + 0.05, 0.08, 0.1], col: WOOD });
          boxes.push({ x: ax + nx * s * 1.15, y: dy + 0.5, z: az + nz * s * 1.15, yaw, s: [0.12, 1, 0.12], col: POST });
          boxes.push({ x: ax + nx * s * 0.9, y: (g - SINK + dy) / 2, z: az + nz * s * 0.9, yaw, s: [0.16, dy - g + SINK, 0.16], col: POST });
        }
        st.board++;
      });
      // entrance: ticket booth and plaza
      if (inC(bx, bz, tx, tz)) {
        const yaw = byaw * D2R, g = H(bx, bz), fx = Msin(yaw), fz = Mcos(yaw);
        // local frame: the window side faces (fx, fz)
        const put = (f, s, y, w, h, d, col) => boxes.push({ x: bx + fx * f + fz * s, y: g + y, z: bz + fz * f - fx * s, yaw, s: [w, h, d], col });
        put(0, 0, 1.3 - SINK / 2, 3.2, 2.6 + SINK, 2.4, WALL);
        put(1.21, 0, 1.45, 2.4, 0.9, 0.04, GLASS);
        put(1.3, 0, 0.95, 2.6, 0.06, 0.3, WALL);
        put(0.3, 0, 2.7, 4, 0.22, 3.6, ROOF);
        st.booth++;
      }
      for (let i = 0; i < pave.length; i += 2) {
        const x = pave[i], z = pave[i + 1]; if (!inC(x, z, tx, tz)) continue;
        if (!free(x, z)) { st.skipped++; continue; }
        tile(x, z, 2, byaw * D2R, GRANITE); st.plaza++;
      }
      // car parks: asphalt tiles and stall lines on the ring's long axis
      for (const P of lots) {
        const n = P.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[2 * i]; cz += P[2 * i + 1]; } cx /= n; cz /= n;
        let sxx = 0, sxz = 0, szz = 0; for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
        const th = 0.5 * Matan2(2 * sxz, sxx - szz), ux = Mcos(th), uz = Msin(th), yaw = Matan2(-uz, ux);
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz, u = dx * ux + dz * uz, v = -dx * uz + dz * ux; u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v); }
        const at = (u, v) => [cx + ux * u - uz * v, cz + uz * u + ux * v];
        for (let u = Mfloor(u0 / 4) * 4 + 2; u < u1; u += 4) for (let v = Mfloor(v0 / 4) * 4 + 2; v < v1; v += 4) {
          const [x, z] = at(u, v); if (!inC(x, z, tx, tz) || !pipF(x, z, P)) continue;
          if (!free(x, z)) { st.skipped++; continue; }
          tile(x, z, 2, yaw, ASPH); st.lot++;
        }
        // bays: [stall 5 m, stall 5 m, aisle 6 m] across v, a line every 2.5 m along u, 1.5 m in from the ring
        for (let vb = v0 + 1.5; vb + 10 <= v1 - 1.5; vb += 16) for (let u = u0 + 1.5; u <= u1 - 1.5; u += 2.5) for (const vm of [vb + 2.5, vb + 7.5]) {
          const [x, z] = at(u, vm); if (!inC(x, z, tx, tz) || !pipF(x, z, P)) continue;
          const [ax, az] = at(u, vm - 2.3), [ex, ez] = at(u, vm + 2.3); if (!pipF(ax, az, P) || !pipF(ex, ez, P) || !free(x, z)) continue;
          // over the asphalt tiles under it (their tops are 3 cm over their highest corner)
          const hi = Mmax(H(x, z), H(ax, az), H(ex, ez), H(x + 2, z + 2), H(x - 2, z - 2), H(x + 2, z - 2), H(x - 2, z + 2));
          boxes.push({ x, y: hi + 0.045, z, yaw, s: [0.12, 0.02, 4.8], col: LINE }); st.lines++;
        }
      }
    }
    wetSteps.last = st;
    return { boxes };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const steps = function* (ctx) { if (!isKr(o, ctx.tx, ctx.tz)) return { boxes: [] }; const k = ctx.tx + ',' + ctx.tz; if (!cache.has(k)) { cache.set(k, yield* wetSteps(ctx)); if (cache.size > 64) cache.delete(cache.keys().next().value); } return cache.get(k); };
    // chunks within 900 m of a site's shapes (its booth or any marsh, tidal flat or car park ring)
    const boxOf = row => { if (!row.bb) { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const L of [row[1], row[2], row[9]]) for (const f of L) { const b = bb(f); x0 = Mmin(x0, b[0]); z0 = Mmin(z0, b[1]); x1 = Mmax(x1, b[2]); z1 = Mmax(z1, b[3]); } row.bb = [x0, z0, x1, z1]; } return row.bb; };
    const near = ctx => WETLANDS.some(row => { const [x0, z0, x1, z1] = boxOf(row), cx = (ctx.tx + 0.5) * 500, cz = (ctx.tz + 0.5) * 500; return Mhypot(Mmax(x0 - cx, 0, cx - x1), Mmax(z0 - cz, 0, cz - z1)) < 900; });
    const boxes = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 9000, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return near(ctx) ? (yield* steps(ctx)).boxes : []; }, write,
    });
    boxes.mesh.name = 'wetland-boxes';
    // The reeds of a site, asked for when the player first comes near
    const [mx, mz] = (b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])(WETLANDS[0][1].map(bb).reduce((a, b) => [Mmin(a[0], b[0]), Mmin(a[1], b[1]), Mmax(a[2], b[2]), Mmax(a[3], b[3])]));
    let kit = null, asked = false, reeds = null, dead = false;
    const beds = (t, p) => {
      if (!p) return;
      const d = Mhypot(p.x - mx, p.z - mz);
      if (!asked && d < REED_ON) { asked = true; import('./reed-beds.js').then(m => { kit = m.make(L); }).catch(() => { asked = false; }); }
      if (reeds && d > REED_OFF) { reeds.dispose(); reeds = null; }
      if (kit && !reeds && !dead && d < REED_ON) reeds = kit.create(o);
      reeds?.update(t, p);
    };
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get reeds() { return reeds; }, get boxes() { return boxes; },
      get busy() { return boxes.busy || !!reeds?.busy; },
      update(t, p) { boxes.update(t, p); beds(t, p); },
      dispose() { dead = true; boxes.dispose(); reeds?.dispose(); reeds = null; cache.clear(); },
    };
  };
  return { wetSteps, wet: o => run(wetSteps(o)), create };
}

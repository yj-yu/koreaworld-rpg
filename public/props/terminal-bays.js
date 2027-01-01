// [BLDG-A] V89 regional bus terminals as vehicle hubs (lead: Gwangju U-Square and the Dongdaegu complex transfer centre: bus bays with
// parked generic coaches, departure platforms). Out-of-bundle module (public/props, outside totalJS): src/street-props-bundle.js loads it
// by URL on first use, make(L).create(o). Data public/props/terminal-bays-data.js (scripts/bake-terminal-bays.mjs): OSM (ODbL) shapes
// only. Everything drawn is generic and estimated (no names, no gate numbers, no operator colours; sizes not measured):
//   platform: the OSM departure platform ring (Gwangju), or islands ISL m wide laid out every PITCH m across the bus station area along
//     its long axis, the row offset and side that fit the most bays (Dongdaegu: OSM maps the area, not the platforms; the real bays
//     stand under the complex, the chunks show the part outside the building as open ground). Paved, PH m high: TILE m tiles on the
//     OSM platform (left out in a chunk building, on a road or touching a bay), one slab per island
//   bays: along the platform edges (islands: the one long side), BAY_W m wide and BAY_L m deep, nose to the platform, every point of
//     the bay and an aisle AISLE m behind it on open ground in the area (not in a chunk building, a road or a platform, not in another
//     bay); white bay lines, a yellow tactile strip and a blank gate post on the platform edge at each bay
//   canopy: CAN m roof tiles CH m over the platform and the first HEAD m of each bay, posts every third canopy tile on the platform
//   coaches: the bays go to scene.userData.aptStalls as '<site>#tbays' (k 11, like the V70 '#bays'): traffic stands a generic coach in
//     a bay by TERM_BAY of the game hour (src/traffic/index.js)
// One instanced layer (draw calls +1): terminal-bays (unit box), regional chunks only, the items in the chunk of the area's middle. No
// collider, no light. public/props/block-yards.js keeps its yards, stalls and paving out of the areas and platforms (EX_POLYS).
export const TILE = 2, PH = 0.2, SINK = 0.15, BAY_W = 3.8, BAY_L = 13, GAP = 0.3, AISLE = 10, ISL = 3.5, PITCH = 34, CAN = 3, CH = 5.2, HEAD = 4, MIN_RUN = 3, NEAR = 15;
import { TERMINAL_BAYS } from './terminal-bays-data.js';

export const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };
export const pipR = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
// the 7 test points of a bay (centre x, z, along-edge e, outward n): centre, corners 0.2 m in, mid ends
export const bayPts = (x, z, ex, ez, nx, nz) => [[0, 0], [1.7, 6.3], [-1.7, 6.3], [1.7, -6.3], [-1.7, -6.3], [0, 3.2], [0, -3.2]].map(([a, l]) => [x + ex * a + nx * l, z + ez * a + nz * l]);
export const inBay = (x, z, b) => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.ex + dz * b.ez) < BAY_W / 2 && Math.abs(dx * b.nx + dz * b.nz) < BAY_L / 2; };

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, atan2: Matan2, cos: Mcos, sin: Msin, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const PAVE = lin([0.7, 0.69, 0.66]), LINE = lin([0.92, 0.92, 0.9]), TACT = lin([0.9, 0.74, 0.12]), POST = lin([0.32, 0.35, 0.38]), PANEL = lin([0.55, 0.58, 0.6]), ROOF = lin([0.78, 0.79, 0.8]), STEEL = lin([0.6, 0.62, 0.64]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  // long axis of the open part of a ring (principal axis of its 2 m grid points where ok): [ux, uz, cx, cz]
  const axisOf = (A, ok) => {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i < A.length; i += 2) { a0 = Mmin(a0, A[i]); a1 = Mmax(a1, A[i]); b0 = Mmin(b0, A[i + 1]); b1 = Mmax(b1, A[i + 1]); }
    const P = []; for (let x = a0; x < a1; x += 2) for (let z = b0; z < b1; z += 2) if (pipR(x, z, A) && ok(x, z)) P.push(x, z);
    if (!P.length) return [1, 0, ...mid(A)];
    const [cx, cz] = mid(P); let sxx = 0, szz = 0, sxz = 0;
    for (let i = 0; i < P.length; i += 2) { const dx = P[i] - cx, dz = P[i + 1] - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
    const th = 0.5 * Matan2(2 * sxz, sxx - szz); return [Mcos(th), Msin(th), cx, cz];
  };
  // one chunk -> { boxes: [{ x, y, z, yaw, s, col }], bays: { site: [{ x, z, y, yaw, ex, ez, nx, nz }] } }, record baySteps.last
  function* baySteps({ tx, tz, bAt, rd, H, X = TERMINAL_BAYS }) {
    const boxes = [], bays = {}, st = { sites: 0, islands: 0, tiles: 0, bays: 0, lines: 0, gates: 0, canopy: 0, posts: 0, skipped: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (const [id, A, P0] of X) {
      yield;
      const [ax0, az0] = mid(A);
      if (!inC(ax0, az0, tx, tz)) continue;
      st.sites++;
      const clear = (x, z) => !inB(x, z) && !rd(x, z, 0.3, 6);
      // the axes of the open part (Dongdaegu: most of the area is under the chunk building)
      const [ux, uz, mx, mz] = axisOf(A, clear), vx = -uz, vz = ux, yaw = Matan2(ux, uz);
      const open = (x, z) => pipR(x, z, A) && clear(x, z);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      const bound = P0 ? [...A, ...P0] : A;
      for (let i = 0; i < bound.length; i += 2) { const u = (bound[i] - mx) * ux + (bound[i + 1] - mz) * uz, v = (bound[i] - mx) * vx + (bound[i + 1] - mz) * vz; u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v); }
      const W = (u, v) => [mx + ux * u + vx * v, mz + uz * u + vz * v];
      // platforms: [ring, allowed edge indices or null]
      // islands (no OSM platform): rows every PITCH m across v from off, the strip ISL wide open along runs of u (1 m steps) of
      //   BAY_W * MIN_RUN or more; bays on one long side (edge 2: +v, edge 0: -v)
      const islands = (off, side) => {
        const out = [];
        for (let va = v0 + off; va < v1; va += PITCH) {
          let run = null; const runs = [];
          for (let u = u0; u <= u1 + 1; u += 1) {
            const ok = u <= u1 && [0.3, ISL / 2, ISL - 0.3].every(d => open(...W(u, va + d)));
            if (ok) run ? run[1] = u : run = [u, u]; else if (run) { runs.push(run); run = null; }
          }
          for (const [ra, rb] of runs) if (rb - ra >= BAY_W * MIN_RUN) out.push([[...W(ra, va), ...W(rb, va), ...W(rb, va + ISL), ...W(ra, va + ISL)], [side]]);
        }
        return out;
      };
      const inPlatOf = (plats, x, z) => plats.some(([R]) => pipR(x, z, R));
      // bay ground: the area, or within NEAR m of a platform edge (Gwangju: the coach lot ring starts a lane width off the platform)
      const dPlat = (plats, x, z) => { let m = Infinity; for (const [R] of plats) for (let i = 0, n = R.length / 2; i < n; i++) { const j = (i + 1) % n, ax = R[2 * i], az = R[2 * i + 1], dx = R[2 * j] - ax, dz = R[2 * j + 1] - az, l = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l)); m = Mmin(m, Mhypot(x - ax - dx * t, z - az - dz * t)); } return m; };
      // bays along the platform edges: every point of the bay and its aisle on free ground
      const baysOf = plats => {
        const B = [];
        const free = (x, z) => (pipR(x, z, A) || dPlat(plats, x, z) < NEAR) && clear(x, z) && !inPlatOf(plats, x, z) && !B.some(b => inBay(x, z, b));
        plats.forEach(([R, allow], pi) => {
          const n = R.length / 2; let a2 = 0;
          for (let i = 0; i < n; i++) { const j = (i + 1) % n; a2 += R[2 * i] * R[2 * j + 1] - R[2 * j] * R[2 * i + 1]; }
          const sg = a2 > 0 ? 1 : -1;
          for (let i = 0; i < n; i++) {
            if (allow && !allow.includes(i)) continue;
            const j = (i + 1) % n, ax = R[2 * i], az = R[2 * i + 1], bx = R[2 * j], bz = R[2 * j + 1], el = Mhypot(bx - ax, bz - az); if (el < BAY_W + 0.4) continue;
            const ex = (bx - ax) / el, ez = (bz - az) / el, nx = sg * ez, nz = -sg * ex;
            for (let t = 0.2; t + BAY_W + 0.2 <= el; t += BAY_W) {
              const px = ax + ex * (t + BAY_W / 2), pz = az + ez * (t + BAY_W / 2), d = GAP + BAY_L / 2, x = px + nx * d, z = pz + nz * d;
              const pts = [...bayPts(x, z, ex, ez, nx, nz), [x + nx * (BAY_L / 2 + AISLE / 2), z + nz * (BAY_L / 2 + AISLE / 2)], [x + nx * (BAY_L / 2 + AISLE), z + nz * (BAY_L / 2 + AISLE)]];
              if (!pts.every(([qx, qz]) => free(qx, qz))) continue;
              B.push({ x, z, y: H(x, z) + 0.03, yaw: Matan2(-nx, -nz), ex, ez, nx, nz, px, pz, pi });
            }
          }
        });
        return B;
      };
      let plats, B;
      if (P0) { plats = [[P0, null]]; B = baysOf(plats); }
      else {
        // the row offset and side that fit the most bays; islands with no bay left out
        let best = null;
        for (let off = 0; off < PITCH; off += 2) for (const side of [2, 0]) { yield; const p = islands(off, side), b = baysOf(p); if (!best || b.length > best[1].length) best = [p, b]; }
        const used = [...new Set(best[1].map(b => b.pi))];
        plats = used.map(k => best[0][k]); B = best[1].map(b => ({ ...b, pi: used.indexOf(b.pi) }));
        st.islands += plats.length;
      }
      const inPlat = (x, z) => inPlatOf(plats, x, z);
      bays[id] = B; st.bays += B.length;
      // platform tiles (site axis grid), none touching a bay (the tiles stand past a curved platform edge)
      const BP = B.flatMap(c => bayPts(c.x, c.z, c.ex, c.ez, c.nx, c.nz));
      // islands: one slab each (its corners: the ring)
      if (!P0) for (const [R] of plats) {
        const x = (R[0] + R[4]) / 2, z = (R[1] + R[5]) / 2, el = Mhypot(R[2] - R[0], R[3] - R[1]);
        boxes.push({ x, y: H(x, z) + PH - (PH + SINK) / 2, z, yaw, s: [ISL, PH + SINK, el], col: PAVE }); st.tiles++;
      }
      for (let u = Mfloor(u0 / TILE) * TILE + TILE / 2; u < u1; u += TILE) for (let v = Mfloor(v0 / TILE) * TILE + TILE / 2; v < v1; v += TILE) {
        const [x, z] = W(u, v); if (!P0 || !inPlat(x, z)) continue;
        if ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].some(([a, b]) => { const [qx, qz] = W(u + a * TILE / 2, v + b * TILE / 2); return B.some(c => inBay(qx, qz, c)); }) || BP.some(([qx, qz]) => { const du = (qx - mx) * ux + (qz - mz) * uz - u, dv = (qx - mx) * vx + (qz - mz) * vz - v; return Mabs(du) < TILE / 2 + 0.05 && Mabs(dv) < TILE / 2 + 0.05; })) { st.skipped++; continue; }
        if (inB(x, z) || rd(x, z, 0, 6)) { st.skipped++; continue; }
        const g = H(x, z); boxes.push({ x, y: g + PH - (PH + SINK) / 2, z, yaw, s: [TILE + 0.02, PH + SINK, TILE + 0.02], col: PAVE }); st.tiles++;
      }
      const lines = [];
      for (const b of B) {
        const ly = Matan2(b.nx, b.nz);
        for (const sd of [-1, 1]) {
          const x = b.x + b.ex * sd * BAY_W / 2, z = b.z + b.ez * sd * BAY_W / 2;
          if (lines.some(([a, c]) => Mhypot(a - x, c - z) < 0.3)) continue;
          lines.push([x, z]); boxes.push({ x, y: H(x, z) + 0.03, z, yaw: ly, s: [0.12, 0.02, BAY_L], col: LINE }); st.lines++;
        }
        // tactile strip and gate post on the platform edge
        const ty = Matan2(b.ex, b.ez), sx = b.px - b.nx * 0.45, sz = b.pz - b.nz * 0.45, gx = b.px - b.nx * 0.9, gz = b.pz - b.nz * 0.9;
        if (!inB(sx, sz)) boxes.push({ x: sx, y: H(sx, sz) + PH + 0.01, z: sz, yaw: ty, s: [0.4, 0.03, BAY_W - 0.4], col: TACT });
        if (inB(gx, gz)) continue;
        const gg = H(gx, gz) + PH;
        boxes.push({ x: gx, y: gg + 1.2, z: gz, yaw: ty, s: [0.16, 2.4, 0.16], col: POST });
        boxes.push({ x: gx, y: gg + 2.15, z: gz, yaw: ty, s: [0.06, 0.45, 0.8], col: PANEL }); st.gates++;
      }
      // canopy over the platform and the bay heads, posts on the platform
      const head = (x, z) => B.some(b => { const dx = x - b.x, dz = z - b.z, a = dx * b.ex + dz * b.ez, l = dx * b.nx + dz * b.nz; return Mabs(a) < BAY_W / 2 + 0.01 && l < -BAY_L / 2 + HEAD && l > -BAY_L / 2 - GAP - 0.01; });
      for (let iu = Mfloor(u0 / CAN); iu * CAN < u1; iu++) for (let iv = Mfloor(v0 / CAN); iv * CAN < v1; iv++) {
        const [x, z] = W((iu + 0.5) * CAN, (iv + 0.5) * CAN), onP = inPlat(x, z);
        if (!onP && !head(x, z)) continue;
        if (inB(x, z) || rd(x, z, 0, 6)) continue;
        const g = H(x, z);
        boxes.push({ x, y: g + CH, z, yaw, s: [CAN + 0.02, 0.35, CAN + 0.02], col: ROOF }); st.canopy++;
        if (P0 && onP && iu % 3 === 0 && iv % 3 === 0 && !B.some(b => Mhypot(x - b.px, z - b.pz) < 1.5)) { boxes.push({ x, y: g + CH / 2, z, yaw, s: [0.3, CH, 0.3], col: STEEL }); st.posts++; }
      }
      // islands: posts on the centre line every third canopy tile
      if (!P0) for (const [R] of plats) {
        const ax = (R[0] + R[6]) / 2, az = (R[1] + R[7]) / 2, bx = (R[2] + R[4]) / 2, bz = (R[3] + R[5]) / 2, el = Mhypot(bx - ax, bz - az);
        for (let t = CAN * 1.5; t < el - 1; t += CAN * 3) {
          const x = ax + (bx - ax) * t / el, z = az + (bz - az) * t / el;
          if (inB(x, z) || B.some(b => Mhypot(x - b.px, z - b.pz) < 1.5)) continue;
          boxes.push({ x, y: H(x, z) + CH / 2, z, yaw, s: [0.3, CH, 0.3], col: STEEL }); st.posts++;
        }
      }
    }
    baySteps.last = st;
    return { boxes, bays };
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const cache = new Map();
    const near = ctx => TERMINAL_BAYS.some(r => { const [x, z] = mid(r[1]); return inC(x, z, ctx.tx, ctx.tz); });
    const layer = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 2500, radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) {
        if (!isKr(o, ctx.tx, ctx.tz) || !near(ctx)) return [];
        const k = ctx.tx + ',' + ctx.tz;
        if (!cache.has(k)) { cache.set(k, yield* baySteps(ctx)); if (cache.size > 16) cache.delete(cache.keys().next().value); }
        const r = cache.get(k), ud = o.scene?.userData;
        // the bays to traffic (k 11: a coach by TERM_BAY of the hour)
        if (ud) { const S = ud.aptStalls ||= new Map(); for (const [id, B] of Object.entries(r.bays)) S.set(id + '#tbays', B.map(({ x, z, y, yaw }) => ({ x, z, y, yaw, k: 11 }))); ud.aptStallsV = (ud.aptStallsV | 0) + 1; }
        return r.boxes;
      },
      write,
    });
    layer.mesh.name = 'terminal-bays';
    return {
      mesh: layer.mesh, get items() { return layer.items; }, get busy() { return layer.busy; },
      update(t, p) { layer.update(t, p); },
      dispose() { layer.dispose(); cache.clear(); },
    };
  };
  return { baySteps, bays: o => run(baySteps(o)), create };
}

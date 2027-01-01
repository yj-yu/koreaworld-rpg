// [BLDG-A] V92 Jeju harbour (Jeju port): car ferry berths, cargo truck lanes and a passenger terminal forecourt. Generic and
// estimated: OSM gives where the mainland car ferry routes end, the port area and the passenger terminal buildings
// (scripts/bake-jeju-harbour.mjs); the vessel shape and size, berth spacing, lanes, apron and forecourt layout are not measured.
// No names, liveries, operator colours or marks.
//   berths (bake): a FERRY_L x FERRY_B hull lies alongside a quay face near the routes' end, every hull point on water in the online
//     render; [cx, cz, yaw, side, e] = centre, bow heading, quay side (+1 = the hull's local +x) and the quay edge distance from the
//     centre line. At runtime the ferry is drawn only when every hull point is drawn water or shore sand (cover 3 or 8) now: a
//     browser without the online map tiles draws the quay faces as a sand band about 30 m wide, which the hull and apron cover; a
//     ferry is never drawn over land.
//   ferry (local frame: x across, +z the bow, y up, water line y 0, regional sea level): dark hull with a red boot top and a
//     tapered bow, white upper hull and three superstructure tiers with dark window bands, a bridge with wings, one grey funnel
//     with a dark top, a mast, orange lifeboats, and a grey stern quarter ramp lying from the stern to the quay at apron level.
//   apron: as public/props/ports.js (the quay face is drawn as a sand strip): every APRON_SEG m along the berth a concrete block from
//     the first drawn water cell back to APRON_D m inland (or the first building), top at the highest ground under it + 0.15, a
//     dark kerb at the water edge, and a bollard every second block.
//   truck lanes (bake points, all on land in the online render): LANES lanes parallel to the quay behind the apron, slots SLOT m
//     apart, white lane lines. Slots off chunk buildings and roads go to traffic as scene.userData.aptStalls '<berth>#trucks'
//     (k 6 truck, k 10 delivery van by a hash), and traffic stands them by FERRY_Q of the hour (src/traffic/index.js).
//   forecourt: at each OSM passenger terminal point, the chunk building holding it; the road side = the outward normal of its edge
//     (8 m or more) that first meets a road (class 4 or lower) 10 to FC_MAX m out; then column by column (FC_TILE m apart along that
//     side, so a stepped front is followed) the ground from the wall to KERB m short of the road: paving tiles in two tones, bollards
//     along the kerb, an entrance canopy on posts at the middle column, planters and benches, and a taxi rank of RANK stalls along
//     the kerb after the middle ('<terminal>#rank', k 9, traffic stands them by TAXI_Q). Left out: tiles in a building or on a road;
//     a terminal with no road within FC_MAX m (the port's inner roads are not in the chunks) gets none.
// Draw calls +2 (boxes, round). No collider, no light. Regional chunks only (manifest has no such chunk).
import { JEJU_HARBOUR } from './jeju-harbour-data.js';
export const FERRY_L = 150, FERRY_B = 24, HULL_PAD = 3, APRON_SEG = 10, APRON_D = 30, LANES = 3, LANE_W = 4.5, SLOT = 16, LANE_BACK = 16;
export const FC_MAX = 45, KERB = 1.5, FC_TILE = 3, RANK = 4;
// hull points checked on water: a grid over the hull plus HULL_PAD
export function hullPts([cx, cz, yaw]) {
  const ux = Math.sin(yaw), uz = Math.cos(yaw), out = [];
  for (let a = -FERRY_L / 2 - HULL_PAD; a <= FERRY_L / 2 + HULL_PAD + 1e-6; a += (FERRY_L + 2 * HULL_PAD) / 12)
    for (let b = -FERRY_B / 2 - HULL_PAD; b <= FERRY_B / 2 + HULL_PAD + 1e-6; b += (FERRY_B + 2 * HULL_PAD) / 4) out.push([cx + ux * a + uz * b, cz + uz * a - ux * b]);
  return out;
}
// the ground of a berth's truck lanes (all LANES rows, 8 m past the end slots), a ring for block-yards EX_POLYS
export function laneRing(B) {
  const [, , , side, e] = B, d0 = e + LANE_BACK - LANE_W / 2 - 0.5, d1 = e + LANE_BACK + (LANES - 1) * LANE_W + LANE_W / 2 + 0.5, a0 = -FERRY_L / 2 + 2, a1 = FERRY_L / 2 - 2;
  return [[d0, a0], [d1, a0], [d1, a1], [d0, a1]].flatMap(([d, a]) => at(B, side * d, a)).map(v => Math.round(v * 10) / 10);
}
// local (across b, along a) to world for a berth
export const at = ([cx, cz, yaw], b, a) => [cx + Math.sin(yaw) * a + Math.cos(yaw) * b, cz + Math.cos(yaw) * a - Math.sin(yaw) * b];
const mid = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / (P.length / 2), z / (P.length / 2)]; };

export function make(L) {
  const { THREE, createStreetProps, mergeParts, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, atan2: Matan2, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const HULL = lin([0.14, 0.17, 0.24]), BOOT = lin([0.55, 0.16, 0.13]), WHITE = lin([0.9, 0.9, 0.88]), WIN = lin([0.16, 0.2, 0.24]), FUN = lin([0.7, 0.71, 0.72]),
    FUNTOP = lin([0.12, 0.12, 0.13]), BOAT = lin([0.9, 0.45, 0.12]), STEEL = lin([0.42, 0.43, 0.44]), CONC = lin([0.6, 0.59, 0.56]), KERBC = lin([0.24, 0.24, 0.25]),
    LINE = lin([0.86, 0.86, 0.84]), YEL = lin([0.85, 0.7, 0.15]), PAVE = [lin([0.66, 0.63, 0.58]), lin([0.58, 0.56, 0.52])], BOL = lin([0.3, 0.31, 0.33]),
    CAN = lin([0.82, 0.83, 0.84]), POST = lin([0.5, 0.51, 0.53]), PLANT = lin([0.24, 0.42, 0.2]), BENCH = lin([0.45, 0.32, 0.2]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const inC = (x, z, tx, tz) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
  const hs = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Mfloor(v); };

  // one chunk -> { boxes, round, stalls: Map }, record harbourSteps.last
  function* harbourSteps({ tx, tz, bAt, rd, H, ter, cover, X = JEJU_HARBOUR }) {
    const boxes = [], round = [], stalls = new Map(), st = { ferries: 0, wet: 0, aprons: 0, lanes: 0, stalls: 0, forecourts: 0, tiles: 0, rank: 0, skipped: 0 }, fc = [];
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    const ready = (x, z) => !ter || ter(x, z);
    X.berths.forEach((B, bi) => {
      const [cx, cz, yaw, side, e] = B;
      if (!inC(cx, cz, tx, tz)) return;
      const P = hullPts(B);
      if (!P.every(([x, z]) => ready(x, z))) { st.skipped++; return; }
      if (!P.every(([x, z]) => { const c = cover?.(x, z); return c === 3 || c === 8; })) { st.wet++; return; }
      const W = (b, a) => at(B, b, a);
      const box = (b, a, y, s, col, dy = 0) => { const [x, z] = W(b, a); boxes.push({ x, y, z, yaw: yaw + dy, s, col }); };
      const cyl = (b, a, y, s, col) => { const [x, z] = W(b, a); round.push({ x, y, z, yaw, s, col }); };
      const Lh = FERRY_L / 2, Bh = FERRY_B / 2;
      // hull: body to 20 m off the bow, then three narrowing bow pieces; boot top; white upper hull
      box(0, -10, 1, [FERRY_B, 12, FERRY_L - 20], HULL);
      [[0.78, 9], [0.5, 6], [0.22, 5]].reduce((a0, [w, l]) => { box(0, a0 + l / 2, 1.5, [FERRY_B * w, 13 - (1 - w) * 4, l], HULL); return a0 + l; }, Lh - 20);
      box(0, -10, -0.1, [FERRY_B + 0.1, 0.9, FERRY_L - 20 + 0.1], BOOT);
      box(0, -10, 9.5, [FERRY_B + 0.08, 5, FERRY_L - 20 + 0.08], WHITE);
      box(0, Lh - 15.5, 9.5, [FERRY_B * 0.78 + 0.08, 5, 9.1], WHITE);
      box(0, -12, 10, [FERRY_B + 0.14, 1.1, FERRY_L - 50], WIN);
      // superstructure tiers, window bands, bridge with wings
      const tiers = [[-Lh + 22, Lh - 30, FERRY_B - 2, 12, 3], [-Lh + 32, Lh - 34, FERRY_B - 4, 15, 3], [-Lh + 48, Lh - 38, FERRY_B - 7, 18, 3]];
      for (const [a0, a1, w, y0, h] of tiers) { box(0, (a0 + a1) / 2, y0 + h / 2, [w, h, a1 - a0], WHITE); box(0, (a0 + a1) / 2, y0 + h * 0.55, [w + 0.12, 0.9, a1 - a0 - 4], WIN); }
      box(0, Lh - 42, 22.5, [FERRY_B + 1, 3, 8], WHITE); box(0, Lh - 38.2, 22.8, [FERRY_B - 1, 1.2, 0.3], WIN);
      box(0, Lh - 44, 28, [0.5, 8, 0.5], STEEL);
      // funnel (aft), lifeboats along tier one
      cyl(0, -Lh + 40, 24, [3.2, 9, 4.4], FUN); cyl(0, -Lh + 40, 29.2, [3.3, 1.4, 4.5], FUNTOP);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(s * (FERRY_B / 2 - 2.2), -Lh + 40 + k * 14, 15.8, [2.2, 1.6, 8], BOAT);
      // quay edge ground, then the stern quarter ramp from the stern corner on the quay side to the quay at apron level
      const [qx, qz] = W(side * (e + 4), -Lh + 8), gq = H(qx, qz) + 0.15;
      box(side * (Bh + (e - Bh) / 2 + 2), -Lh + 8, gq + 0.25, [e - Bh + 4, 0.5, 9], STEEL);
      box(side * (Bh - 1), -Lh + 8, (gq + 1) / 2, [1.2, Mmax(0.5, gq - 1), 9], STEEL);
      st.ferries++;
      // apron blocks along the berth (+15 m each end), as ports.js
      let seg = 0;
      for (let a = -Lh - 15 + APRON_SEG / 2; a <= Lh + 15; a += APRON_SEG, seg++) {
        let dW = null;
        for (let d = APRON_D; d >= -10; d -= 2) { const [x, z] = W(side * (e + d), a); if (!ready(x, z)) { dW = null; break; } if (cover?.(x, z) === 3) { dW = d; break; } }
        if (dW === null || dW >= APRON_D - 5) continue;
        let dS = APRON_D;
        for (let d = dW + 1.5; d <= APRON_D; d += 0.5) if (inB(...W(side * (e + d), a))) { dS = d - 0.75; break; }
        const dE = dW + 1, Ln = dS - dE, dm = (dS + dE) / 2;
        if (Ln < 7) continue;
        let gmax = -Infinity;
        for (let d = dE; ; d += 2) { for (const u of [-4.9, 0, 4.9]) gmax = Mmax(gmax, H(...W(side * (e + Mmin(d, dS)), a + u))); if (d >= dS) break; }
        const top = gmax + 0.15, yb = Mmin(H(...W(side * (e + dW - 6), a)), H(...W(side * (e + dm), a))) - 2.5;
        box(side * (e + dm), a, (top + yb) / 2, [Ln, top - yb, APRON_SEG + 0.02], CONC);
        box(side * (e + dE + 0.3), a, top + 0.125, [0.6, 0.25, APRON_SEG + 0.02], KERBC);
        if (seg % 2 === 0) cyl(side * (e + dE + 1.1), a, top + 0.35, [0.35, 0.7, 0.35], BOL);
        st.aprons++;
      }
    });
    // truck lanes: points per berth (bake), in the chunk of the berth's centre
    X.lanes.forEach(([bi, x, z, yw], li) => {
      const B = X.berths[bi];
      if (!B || !inC(B[0], B[1], tx, tz)) return;
      const ux = Math.sin(yw), uz = Math.cos(yw), pts = [[0, 0], [0, 6], [0, -6], [1.3, 6], [-1.3, 6], [1.3, -6], [-1.3, -6]].map(([b, a]) => [x + ux * a + uz * b, z + uz * a - ux * b]);
      if (!pts.every(([px, pz]) => ready(px, pz))) { st.skipped++; return; }
      if (pts.some(([px, pz]) => cover?.(px, pz) === 3 || inB(px, pz) || rd(px, pz, 0.5, 9))) { st.skipped++; return; }
      const y = Mmax(...pts.map(([px, pz]) => H(px, pz))) + 0.15;
      for (const b of [-LANE_W / 2, LANE_W / 2]) { const [lx, lz] = [x + uz * b, z - ux * b]; boxes.push({ x: lx, y: y + 0.01, z: lz, yaw: yw, s: [0.15, 0.03, SLOT - 2], col: LINE }); }
      const k = hs(x, z, 3) < 0.7 ? 6 : 10, key = 'jeju-harbour-' + bi + '#trucks';
      (stalls.get(key) || stalls.set(key, []).get(key)).push({ x, z, y, yaw: yw, k });
      st.lanes++; st.stalls++;
    });
    // passenger terminal forecourts: the side of the terminal building facing the nearest road, column by column (stepped fronts)
    for (const [ti, [px, pz]] of X.terms.entries()) {
      if (!inC(px, pz, tx, tz)) continue;
      const b = bAt(px, pz).find(o => isBldg(o) && o.pts && pip(px, pz, o.pts));
      if (!b) { st.skipped++; continue; }
      const Pp = b.pts, n = Pp.length / 2, [mx, mz] = mid(Pp), inb = (x, z) => pip(x, z, Pp);
      // the road side: the edge (8 m or more) whose outward run meets a road (class 4 or lower) first, 10 to FC_MAX m out
      let best = null;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = Pp[2 * i], az = Pp[2 * i + 1], dx = Pp[2 * j] - ax, dz = Pp[2 * j + 1] - az, len = Mhypot(dx, dz);
        if (len < 8) continue;
        let nx = dz / len, nz = -dx / len; const ox = ax + dx / 2, oz = az + dz / 2; if ((ox - mx) * nx + (oz - mz) * nz < 0) { nx = -nx; nz = -nz; }
        let R = null;
        for (let d = 1; d <= FC_MAX; d++) { const x = ox + nx * d, z = oz + nz * d; if (rd(x, z, 0, 4)) { R = d; break; } if (d > 2 && inB(x, z)) break; }
        if (R !== null && R >= 10 && (!best || R < best.R)) best = { nx, nz, R };
      }
      if (!best) { st.skipped++; continue; }
      const { nx, nz } = best, ex = -nz, ez = nx, yaw0 = Matan2(ex, ez);
      const F = (u, d) => [mx + ex * u + nx * d, mz + ez * u + nz * d];
      let u0 = Infinity, u1 = -Infinity, dB = -Infinity;
      for (let i = 0; i < n; i++) { const u = (Pp[2 * i] - mx) * ex + (Pp[2 * i + 1] - mz) * ez, d = (Pp[2 * i] - mx) * nx + (Pp[2 * i + 1] - mz) * nz; u0 = Mmin(u0, u); u1 = Mmax(u1, u); dB = Mmax(dB, d); }
      // per column (FC_TILE apart): the wall (outermost point inside the building, scanning back from dB) and the kerb (first road)
      const cols = [];
      for (let u = Mfloor(u0 / FC_TILE) * FC_TILE + FC_TILE / 2; u < u1; u += FC_TILE) {
        let w = null; for (let d = dB + 0.5; d >= dB - 60; d -= 0.5) if (inb(...F(u, d))) { w = d; break; }
        if (w === null) continue;
        let k = null; for (let d = w + 1; d <= w + FC_MAX; d += 0.5) { const [x, z] = F(u, d); if (rd(x, z, 0, 4)) { k = d; break; } if (inB(x, z) && !inb(x, z)) break; }
        if (k === null || k - w < 6) continue;
        cols.push({ u, w, k: k - KERB });
      }
      if (cols.length < 3) { st.skipped++; continue; }
      // the outline (walls, then kerbs back), for block-yards EX_POLYS (scripts/bake-jeju-harbour.mjs writes it to the data)
      fc.push([...cols.flatMap(c => [...F(c.u - FC_TILE / 2, c.w), ...F(c.u + FC_TILE / 2, c.w)]), ...cols.slice().reverse().flatMap(c => [...F(c.u + FC_TILE / 2, c.k + KERB), ...F(c.u - FC_TILE / 2, c.k + KERB)])]);
      let gmax = -Infinity; for (const c of cols) for (let d = c.w; d < c.k; d += 3) gmax = Mmax(gmax, H(...F(c.u, d)));
      const top = gmax + 0.12;
      for (const c of cols) for (let d = Mfloor(c.w / FC_TILE) * FC_TILE + FC_TILE / 2; d <= c.k - FC_TILE / 2; d += FC_TILE) {
        if (d - FC_TILE / 2 < c.w + 0.3) continue;
        const [x, z] = F(c.u, d);
        if (rd(x, z, 0.5, 9) || inB(x, z)) { st.skipped++; continue; }
        boxes.push({ x, y: top - 0.2, z, yaw: yaw0, s: [FC_TILE - 0.04, 0.4, FC_TILE - 0.04], col: PAVE[(Mfloor(c.u / FC_TILE) + Mfloor(d / FC_TILE)) & 1] }); st.tiles++;
      }
      // the rank: RANK stalls along the kerb from the middle column on; bollards along the kerb elsewhere
      const m = cols[cols.length >> 1], rankU = [];
      for (const c of cols) if (c.u >= m.u + 4 && rankU.length < RANK * 2) rankU.push(c);
      const key = 'jeju-terminal-' + ti + '#rank', inRank = u => rankU.length && u >= rankU[0].u - 2 && u <= rankU[rankU.length - 1].u + 2;
      for (let r = 0; r + 1 < rankU.length && st.rank < RANK * (ti + 1); r += 2) {
        const c0 = rankU[r], c1 = rankU[r + 1], u = (c0.u + c1.u) / 2, d = Mmin(c0.k, c1.k) - 1.4;
        const [x, z] = F(u, d);
        if (rd(x, z, 0.4, 9) || inB(x, z)) continue;
        for (const s2 of [-1, 1]) { const [lx, lz] = F(u, d + s2 * 1.25); boxes.push({ x: lx, y: top + 0.01, z: lz, yaw: yaw0, s: [0.12, 0.03, 5.6], col: YEL }); }
        (stalls.get(key) || stalls.set(key, []).get(key)).push({ x, z, y: top, yaw: yaw0, k: 9 }); st.rank++;
      }
      for (const c of cols) for (const du of [-0.75, 0.75]) { if (inRank(c.u + du)) continue; const [x, z] = F(c.u + du, c.k - 0.4); if (!rd(x, z, 0.3, 9)) round.push({ x, y: top + 0.45, z, yaw: 0, s: [0.22, 0.9, 0.22], col: BOL }); }
      // the entrance canopy at the middle column (posts at its outer corners), planters and benches at 45 % of the depth
      const cw = 12, cd = Mmin(7, m.k - m.w - 2);
      if (cd >= 3) {
        const [x, z] = F(m.u, m.w + cd / 2); boxes.push({ x, y: top + 4.45, z, yaw: yaw0, s: [cw, 0.2, cd], col: CAN });
        for (const s2 of [-1, 1]) { const [qx, qz] = F(m.u + s2 * (cw / 2 - 0.3), m.w + cd - 0.3); boxes.push({ x: qx, y: top + 2.2, z: qz, yaw: yaw0, s: [0.25, 4.4, 0.25], col: POST }); }
      }
      cols.forEach((c, i) => {
        if (i % 4 !== 1 || Math.abs(c.u - m.u) < cw / 2 + 2 || inRank(c.u) || c.k - c.w < 9) return;
        const dd = c.w + (c.k - c.w) * 0.45, [x, z] = F(c.u, dd);
        if (inB(x, z) || rd(x, z, 1, 9)) return;
        boxes.push({ x, y: top + 0.35, z, yaw: yaw0, s: [1.4, 0.7, 1.4], col: CONC }); boxes.push({ x, y: top + 0.75, z, yaw: yaw0, s: [1.2, 0.12, 1.2], col: PLANT });
        const [bx, bz] = F(c.u + 1.8, dd); boxes.push({ x: bx, y: top + 0.42, z: bz, yaw: yaw0, s: [1.8, 0.1, 0.5], col: BENCH });
      });
      st.forecourts++;
    }
    harbourSteps.last = st; harbourSteps.fc = fc;
    return { boxes, round, stalls };
  }

  // chunks holding a berth centre or a terminal point (lanes belong to their berth's chunk)
  const near = ({ tx, tz }, X = JEJU_HARBOUR) => X.berths.some(([x, z]) => inC(x, z, tx, tz)) || X.terms.some(([x, z]) => inC(x, z, tx, tz));
  function create(o) {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const write = (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); };
    const ud = o.scene?.userData;
    // no cache across layers: the result depends on the terrain cover, which the layer's chunk signature follows
    const steps = function* (ctx) {
      const r = yield* harbourSteps({ ...ctx, cover: o.coverAt });
      if (ud && r.stalls.size) { ud.aptStalls ||= new Map(); for (const [k, v] of r.stalls) ud.aptStalls.set(k, v); ud.aptStallsV = (ud.aptStallsV | 0) + 1; }
      return r;
    };
    const layer = (name, geometry, maxCount, key) => {
      const l = createStreetProps({ ...o, geometry, maxCount, radius: [900, 520], move: 60, target: 'coll', col: true, compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) && near(ctx) ? (yield* steps(ctx))[key] : []; }, write });
      l.mesh.name = name; return l;
    };
    const boxes = layer('jeju-harbour', mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), 2600, 'boxes');
    const round = layer('jeju-harbour-round', mergeParts([[new THREE.CylinderGeometry(0.5, 0.5, 1, 10), [1, 1, 1]]]), 160, 'round');
    const all = [boxes, round];
    return {
      mesh: boxes.mesh, get items() { return boxes.items; }, get round() { return round; },
      get busy() { return all.some(l => l.busy); },
      update(t, p) { for (const l of all) l.update(t, p); },
      dispose() { for (const l of all) l.dispose(); },
    };
  }
  return { harbourSteps, harbour: o => L.run(harbourSteps(o)), near, create };
}

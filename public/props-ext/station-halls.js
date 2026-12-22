// [BLDG-A] V75 regional KTX station halls (gpu-a shots-1214-p and -q: Daejeon station and its east plaza, Gangneung station read as
// ordinary blocks with the station sign on a shop corner). Halls from public/props-ext/station-halls.json (scripts/bake-station-halls.mjs:
// OSM ODbL building=train_station footprints of the regional KTX and SRT stations; front edge, forecourt depth, heights estimated).
// Generic look, estimated (no measured facades, no operator marks, no lettering):
//   block (cov under COV_MK: the national chunk tiles have no building there): walls and flat roof on the footprint, light concrete with dark
//     window bands every 4.5 m; over the tracks (over 1) a raised concourse from OVER_Y m over the ground to its top (at least OVER_Y + 6 m)
//     on 0.9 m columns (the baked spots, none within 4 m of a track), with a soffit, walk-under collider (rt = its underside)
//   top: the drawn block top, else the chunk building's height (ch), else h
//   front (the baked edge): a glass curtain band (1 m to top - 1.5 m, mullions every 3 m) 0.12 m out, an entrance canopy 5.2 m up along the
//     edge (2 m in from each end), D = 3 to 6 m deep (half the mean forecourt depth), 0.4 m slab and fascia, 0.5 m columns every 8 m on its
//     outer edge, and a plain dark station board (no text) over the canopy middle
//   corners (V85, gpu-a shots-1215-b Yeosu Expo: from the town side only plain banded walls showed): the glass band and mullions go on
//     round both front corners for WRAP m along the next edges
//   roof band: a light grey band at the top of every edge, 0.15 m out
//   forecourt: granite paving strips 3 m wide out to the baked depth (at most 30 m) in front of the front edge, 5 cm over the ground,
//     alternate strips a shade darker
// One merged vertex-coloured mesh (1 draw call while a hall is within R m), rebuilt when the player moves 250 m. Out of the bundle, loaded
// by sign-extras.js; it follows the player by itself (window.__game.st.pos, every 500 ms). Regional only (the halls are outside Seoul).
// [BLDG-A] V77 (gpu-a shots-1214-s: no station building under Cheonan-Asan's elevated tracks, Pyeongtaek forecourt a parking lot):
//   under a viaduct (row elev > 0, the least bridge clearance over the footprint): the concourse block runs from the ground to
//     ground + elev - UNDER_GAP (under the pier caps, 3 m below the rails, and 0.3 m more), drawn when that is UNDER_MIN m or more; a
//     solid collider; the canopy and glass stay under the block top and the station board sits on the canopy fascia
//   forecourt stops (not at NO_STOPS: bldg-d's station-fronts.js has Gangneung's): where the forecourt is STOP_D m or deeper, a taxi rank
//     (banded pole, plain dark board, 8 m queue rail) a quarter of the way along the front edge and a bus shelter (roof, back glass, side
//     panel, bench) three quarters along, both 1.5 m in from the forecourt's outer end, facing out. Generic, no text, estimated
export const RETRY_MS = 5000, R = 1500, OVER_Y = 7.5, COV_MK = 0.5, CAN_Y = 5.2, BOARD_W = 14, UNDER_GAP = 3.3, UNDER_MIN = 3, STOP_D = 9, WRAP = 12;
export const NO_STOPS = ['강릉'];
const C_POLE = [.85, .7, .1], C_POLE2 = [.12, .12, .13], C_RAIL = [.6, .62, .64], C_SHEL = [.35, .37, .4], C_SGLASS = [.45, .55, .6], C_BENCH = [.45, .3, .18];
const C_WALL = [.78, .77, .74], C_BAND = [.24, .27, .30], C_GLASS = [.30, .40, .48], C_MULL = [.55, .57, .58], C_CAN = [.86, .86, .84], C_COL = [.62, .63, .64], C_BOARD = [.10, .17, .30], C_ROOF = [.60, .60, .58], C_PAVE = [.70, .68, .64], C_PAVE2 = [.62, .60, .57], C_SOFF = [.55, .55, .53];
// geometry of the halls near (px, pz): { P, C, I } (positions, colours 0..1, indices) and the colliders of the drawn blocks
// [BLDG-A] footprint triangulation by ear clipping (gpu-a shots-1214-u: the game hands this module src/three-ns.js, which has no
//   ShapeUtils, so no hall was drawn). Simple rings; the triangles keep the ring's winding (as THREE.ShapeUtils.triangulateShape did);
//   a ring with no ear left (collinear or self-touching) is fanned from its first remaining vertex
export function triangulate(F) {
  const n = F.length / 2, idx = [...Array(n).keys()], out = [];
  let A = 0; for (let i = 0, j = n - 1; i < n; j = i++) A += F[2 * j] * F[2 * i + 1] - F[2 * i] * F[2 * j + 1];
  const sg = A >= 0 ? 1 : -1, cr = (a, b, c) => ((F[2 * b] - F[2 * a]) * (F[2 * c + 1] - F[2 * a + 1]) - (F[2 * b + 1] - F[2 * a + 1]) * (F[2 * c] - F[2 * a])) * sg;
  const inTri = (q, a, b, c) => cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0;
  while (idx.length > 3) {
    let cut = false;
    for (let k = 0; k < idx.length && !cut; k++) {
      const m = idx.length, a = idx[(k + m - 1) % m], b = idx[k], c = idx[(k + 1) % m];
      if (cr(a, b, c) <= 1e-9 || idx.some(q => q !== a && q !== b && q !== c && inTri(q, a, b, c))) continue;
      out.push([a, b, c]); idx.splice(k, 1); cut = true;
    }
    if (!cut) { for (let k = 1; k + 1 < idx.length; k++) out.push([idx[0], idx[k], idx[k + 1]]); return out; }
  }
  if (idx.length === 3) out.push(idx.slice());
  return out;
}
export function buildHalls(THREE, halls, px, pz, heightAt, r = R) {
  const P = [], C = [], I = [], colls = [], probes = [];
  const quad = (a, b, c, d, col) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) C.push(...col); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  // an upright box: centre (x, z), y0 to y1, half sizes along u (ux, uz) and across
  const box = (x, z, y0, y1, hu, hv, ux, uz, col) => {
    const c = (s1, s2, y) => [x + ux * hu * s1 + uz * hv * s2, y, z + uz * hu * s1 - ux * hv * s2];
    quad(c(-1, -1, y0), c(1, -1, y0), c(1, -1, y1), c(-1, -1, y1), col); quad(c(1, 1, y0), c(-1, 1, y0), c(-1, 1, y1), c(1, 1, y1), col);
    quad(c(1, -1, y0), c(1, 1, y0), c(1, 1, y1), c(1, -1, y1), col); quad(c(-1, 1, y0), c(-1, -1, y0), c(-1, -1, y1), c(-1, 1, y1), col);
    quad(c(-1, -1, y1), c(1, -1, y1), c(1, 1, y1), c(-1, 1, y1), col); quad(c(-1, 1, y0), c(1, 1, y0), c(1, -1, y0), c(-1, -1, y0), col);
  };
  const H = (x, z) => { const h = heightAt(x, z); return Number.isFinite(h) ? h : 0; };
  for (const [name, cx, cz, F, fi, h, , over, cov, depth, ch, cols, , elev = 0] of halls) {
    if ((cx - px) ** 2 + (cz - pz) ** 2 > r * r) continue;
    const n = F.length / 2; let g = Infinity; for (let i = 0; i < n; i++) g = Math.min(g, H(F[2 * i], F[2 * i + 1]));
    // under a viaduct only where this module draws the block (a chunk-drawn station keeps the plain dressing)
    const under = elev > 0 && cov < COV_MK, uTop = g + elev - UNDER_GAP;
    if (under && uTop - g < UNDER_MIN) continue;
    const mk = cov < COV_MK, yb = mk && over ? g + OVER_Y : g - .5, top = under ? uTop : mk ? Math.max(g + h, over ? g + OVER_Y + 6 : 0) : g + (ch || h);
    // outward normal of edge i (the footprint is counter-clockwise in x, z; checked against the centre)
    const edge = i => { const ax = F[2 * i], az = F[2 * i + 1], bx = F[2 * ((i + 1) % n)], bz = F[2 * ((i + 1) % n) + 1], L = Math.hypot(bx - ax, bz - az) || 1; let nx = (bz - az) / L, nz = -(bx - ax) / L; if ((ax + bx) / 2 * nx + (az + bz) / 2 * nz - (cx * nx + cz * nz) < 0) { nx = -nx; nz = -nz; } return [ax, az, bx, bz, L, nx, nz]; };
    if (mk) {
      for (let i = 0; i < n; i++) {
        const [ax, az, bx, bz, , nx, nz] = edge(i);
        quad([ax, yb, az], [bx, yb, bz], [bx, top, bz], [ax, top, az], C_WALL);
        // window bands every 4.5 m, 5 cm out
        for (let y = yb + 2.5; y + 1.2 < top - .6; y += 4.5) quad([ax + nx * .05, y, az + nz * .05], [bx + nx * .05, y, bz + nz * .05], [bx + nx * .05, y + 1.2, bz + nz * .05], [ax + nx * .05, y + 1.2, az + nz * .05], C_BAND);
      }
      // roof (and soffit when raised): the footprint triangulated
      for (const [a, b, c] of triangulate(F)) {
        const o = P.length / 3; P.push(F[2 * a], top, F[2 * a + 1], F[2 * b], top, F[2 * b + 1], F[2 * c], top, F[2 * c + 1]); for (let k = 0; k < 3; k++) C.push(...C_ROOF); I.push(o, o + 2, o + 1, o, o + 1, o + 2);
        if (over) { const q = P.length / 3; P.push(F[2 * a], yb, F[2 * a + 1], F[2 * b], yb, F[2 * b + 1], F[2 * c], yb, F[2 * c + 1]); for (let k = 0; k < 3; k++) C.push(...C_SOFF); I.push(q, q + 1, q + 2, q, q + 2, q + 1); }
      }
      if (over) for (let i = 0; i + 1 < cols.length; i += 2) box(cols[i], cols[i + 1], H(cols[i], cols[i + 1]) - .3, yb, .45, .45, 1, 0, C_COL);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < n; i++) { x0 = Math.min(x0, F[2 * i]); x1 = Math.max(x1, F[2 * i]); z0 = Math.min(z0, F[2 * i + 1]); z1 = Math.max(z1, F[2 * i + 1]); }
      colls.push(Object.assign({ pts: new Float32Array(F), x0, z0, x1, z1, top, stationHall: 1 }, over ? { bx: x0, bz: z0, rt: yb } : {}));
    }
    // roof band on every edge
    for (let i = 0; i < n; i++) { const [ax, az, bx, bz, , nx, nz] = edge(i); quad([ax + nx * .15, top - .8, az + nz * .15], [bx + nx * .15, top - .8, bz + nz * .15], [bx + nx * .15, top + .3, bz + nz * .15], [ax + nx * .15, top + .3, az + nz * .15], C_ROOF); }
    // front: glass band and mullions, canopy, columns, board
    const [ax, az, bx, bz, L, nx, nz] = edge(fi), ux = (bx - ax) / L, uz = (bz - az) / L, gf = H((ax + bx) / 2 + nx * 2, (az + bz) / 2 + nz * 2);
    probes.push([(ax + bx) / 2 + nx * 2, (az + bz) / 2 + nz * 2, gf], [cx, cz, H(cx, cz)]);
    const gy0 = Math.max(gf + 1, mk && over ? yb : gf + 1), gy1 = under ? top - .5 : top - 1.5;
    if (gy1 > gy0 + 1) {
      quad([ax + nx * .12, gy0, az + nz * .12], [bx + nx * .12, gy0, bz + nz * .12], [bx + nx * .12, gy1, bz + nz * .12], [ax + nx * .12, gy1, az + nz * .12], C_GLASS);
      for (let t = 1.5; t < L - .5; t += 3) box(ax + ux * t + nx * .18, az + uz * t + nz * .18, gy0, gy1, .05, .06, ux, uz, C_MULL);
      // [BLDG-A] V85 the band turns both front corners for WRAP m along the next edges (seen side on, the hall still reads as a station)
      for (const dir of [-1, 1]) for (let k = 1, left = WRAP; k < n && left > .5; k++) {
        const j = ((fi + dir * k) % n + n) % n, [qx, qz, rx2, rz2, Lq, mx2, mz2] = edge(j), take = Math.min(Lq, left), vx = (rx2 - qx) / Lq, vz = (rz2 - qz) / Lq;
        const t0 = dir < 0 ? Lq - take : 0, t1 = dir < 0 ? Lq : take, P0 = [qx + vx * t0 + mx2 * .12, qz + vz * t0 + mz2 * .12], P1 = [qx + vx * t1 + mx2 * .12, qz + vz * t1 + mz2 * .12];
        quad([P0[0], gy0, P0[1]], [P1[0], gy0, P1[1]], [P1[0], gy1, P1[1]], [P0[0], gy1, P0[1]], C_GLASS);
        for (let t = t0 + 1.5; t < t1 - .5; t += 3) box(qx + vx * t + mx2 * .18, qz + vz * t + mz2 * .18, gy0, gy1, .05, .06, vx, vz, C_MULL);
        left -= take;
      }
    }
    const mean = depth.length ? depth.reduce((a, v) => a + v, 0) / depth.length : 6, D = Math.max(3, Math.min(6, mean / 2)), e0 = L > 10 ? 2 : 1, e1 = L - e0, cy = under ? Math.min(gf + CAN_Y, top - .9) : gf + CAN_Y;
    const cp = (t, o, y) => [ax + ux * t + nx * o, y, az + uz * t + nz * o];
    quad(cp(e0, .1, cy + .4), cp(e1, .1, cy + .4), cp(e1, D, cy + .4), cp(e0, D, cy + .4), C_CAN);
    quad(cp(e0, D, cy), cp(e1, D, cy), cp(e1, .1, cy), cp(e0, .1, cy), C_SOFF);
    quad(cp(e0, D, cy), cp(e1, D, cy), cp(e1, D, cy + .6), cp(e0, D, cy + .6), C_CAN);
    for (let t = e0 + 1; t <= e1 - 1 + 1e-6; t += Math.max(4, (e1 - e0 - 2) / Math.max(1, Math.round((e1 - e0 - 2) / 8)))) { const [x, , z] = cp(t, D - .4, 0); box(x, z, H(x, z) - .2, cy, .25, .25, ux, uz, C_COL); }
    const bw = Math.min(BOARD_W, L * .5) / 2, bt = L / 2;
    if (under) {
      // board on the canopy fascia (the viaduct is above the block)
      quad(cp(bt - bw, D + .05, cy + .05), cp(bt + bw, D + .05, cy + .05), cp(bt + bw, D + .05, cy + .55), cp(bt - bw, D + .05, cy + .55), C_BOARD);
      quad(cp(bt - bw * .9, D + .07, cy + .27), cp(bt + bw * .9, D + .07, cy + .27), cp(bt + bw * .9, D + .07, cy + .33), cp(bt - bw * .9, D + .07, cy + .33), [.92, .92, .9]);
    } else {
      quad(cp(bt - bw, .25, cy + .7), cp(bt + bw, .25, cy + .7), cp(bt + bw, .25, cy + 2.3), cp(bt - bw, .25, cy + 2.3), C_BOARD);
      quad(cp(bt - bw * .9, .27, cy + 1.4), cp(bt + bw * .9, .27, cy + 1.4), cp(bt + bw * .9, .27, cy + 1.6), cp(bt - bw * .9, .27, cy + 1.6), [.92, .92, .9]);
    }
    // taxi rank and bus shelter on a deep forecourt (strip k covers t = 3k .. 3k + 3 along the edge)
    if (!NO_STOPS.includes(name)) for (const [f, kind] of [[.25, 0], [.75, 1]]) {
      const k = Math.min(depth.length - 1, Math.floor(L * f / 3)); if (k < 0 || depth[k] < STOP_D) continue;
      const t = k * 3 + 1.5, o = Math.min(30, depth[k]) - 1.5, [px, , pz] = cp(t, o, 0), gy = H(px, pz);
      if (!kind) {
        box(px, pz, gy, gy + 3.2, .06, .06, ux, uz, C_POLE); for (let y = gy + .4; y < gy + 2.8; y += .6) box(px, pz, y, y + .3, .065, .065, ux, uz, C_POLE2);
        const [bx2, , bz2] = cp(t, o - .02, 0); box(bx2, bz2, gy + 2.5, gy + 3.1, .4, .02, ux, uz, C_BOARD);
        for (const s2 of [0, 8]) { const [qx, , qz] = cp(t + s2 - 4, o - 1.2, 0); box(qx, qz, H(qx, qz), H(qx, qz) + 1, .04, .04, ux, uz, C_RAIL); }
        const [rx, , rz] = cp(t, o - 1.2, 0); box(rx, rz, H(rx, rz) + .9, H(rx, rz) + .96, 4, .03, ux, uz, C_RAIL);
      } else {
        // shelter 4.5 x 1.6 m, open to the road (+n), back glass on the hall side
        const [sx, , sz] = cp(t, o - .8, 0), sy = H(sx, sz);
        box(sx, sz, sy + 2.5, sy + 2.62, 2.35, .9, ux, uz, C_SHEL);
        for (const s2 of [-2.2, 0, 2.2]) { const [qx, , qz] = cp(t + s2, o - 1.55, 0); box(qx, qz, sy, sy + 2.5, .05, .05, ux, uz, C_SHEL); }
        const [gx2, , gz2] = cp(t, o - 1.58, 0); box(gx2, gz2, sy + .3, sy + 2.3, 2.15, .015, ux, uz, C_SGLASS);
        const [ex2, , ez2] = cp(t - 2.25, o - .8, 0); box(ex2, ez2, sy + .3, sy + 2.3, .015, .7, ux, uz, C_SGLASS);
        const [qx, , qz] = cp(t, o - 1.2, 0); box(qx, qz, sy + .42, sy + .48, 1.6, .2, ux, uz, C_BENCH);
      }
    }
    // forecourt strips
    depth.forEach((d, k) => {
      const t0 = Math.max(0, k * 3), t1 = Math.min(L, k * 3 + 3), dd = Math.min(30, d); if (dd < 2) return;
      const pt = (t, o) => { const x = ax + ux * t + nx * o, z = az + uz * t + nz * o; return [x, H(x, z) + .05, z]; };
      const col = k & 1 ? C_PAVE2 : C_PAVE;
      for (let o = .2; o < dd - .01; o += 5) { const o1 = Math.min(dd, o + 5); quad(pt(t0, o), pt(t0, o1), pt(t1, o1), pt(t1, o), col); }
    });
  }
  return { P, C, I, colls, probes };
}
// [BLDG-C] gpu-a shots-1215-b Yeosu Expo (ex0 90 deg, 34.7530,127.7460): the canopy, station board and columns floated about 17 m over
//   the forecourt (board at y 28.5 to 30.1 over ground 5): the hall was built while heightAt still gave the coarse terrain (about 22.5 m
//   there) and was only rebuilt after a 250 m move. The build keeps the ground it used at each hall (front edge point and centre); every
//   PROBE_MS the update samples them again and rebuilds when one moved more than PROBE_DY m (the near terrain arrived)
export const PROBE_MS = 2000, PROBE_DY = 0.5;
export function groundMoved(probes, heightAt) {
  for (const [x, z, h] of probes || []) { const y = heightAt(x, z), g = Number.isFinite(y) ? y : 0; if (Math.abs(g - h) > PROBE_DY) return true; }
  return false;
}
export function createStationHalls({ THREE, heroLandmarks }, scene, heightAt) {
  let data, loading = false, mesh = null, key = '', dead = false, retryAt = 0, probes = [], probeAt = 0;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .05, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  // A view can outlive its streamer. Remember who registered the hall,
  // even if the game is gone by the time this view is disposed.
  let owner, boxes = [];
  function bind(next, list) {
    if (owner === next && boxes === list) return;
    if (owner && boxes.length) {
      if (owner.removeExtra) owner.removeExtra(boxes);
      else for (const box of boxes) {
        const i = owner.extra.indexOf(box);
        if (i >= 0) owner.extra.splice(i, 1);
      }
    }
    owner = next;
    boxes = list;
    if (owner && boxes.length) owner.addExtra(boxes);
  }
  function build(px, pz) {
    const b = buildHalls(THREE, data, px, pz, heightAt);
    let next = null;
    if (b.I.length) {
      const g = new THREE.BufferGeometry();
      try {
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
        g.setIndex(b.I); g.computeVertexNormals(); g.computeBoundingSphere();
        next = new THREE.Mesh(g, mat); next.name = 'station-halls'; next.receiveShadow = true;
      } catch (e) { g.dispose(); throw e; }
    }
    return { next, probes: b.probes, boxes: b.colls };
  }
  const api = {
    get mesh() { return mesh; },
    update(px, pz) {
      if (dead) return;
      const now = performance.now(), coll = window.__game?.streamer?.collider;
      if (!data) {
        if (!loading && now >= retryAt) load();
        return;
      }
      bind(coll, boxes);
      const k = Math.round(px / 250) + ',' + Math.round(pz / 250);
      if (now < retryAt || (k === key && now < probeAt)) return;
      // Keep the last good cell, mesh and colliders together. A failed
      // trip into a neighbouring cell can be followed by an immediate return.
      let ready;
      try {
        if (k === key && !groundMoved(probes, heightAt)) { probeAt = now + PROBE_MS; return; }
        ready = build(px, pz);
      } catch (e) {
        retryAt = performance.now() + RETRY_MS;
        console.warn('[station-halls] build failed, retrying', e?.message || e);
        return;
      }
      mesh?.removeFromParent(); mesh?.geometry.dispose();
      mesh = ready.next;
      if (mesh) scene.add(mesh);
      bind(coll, ready.boxes);
      key = k; probes = ready.probes; probeAt = now + PROBE_MS;
    },
    dispose() {
      if (dead) return;
      dead = true; clearInterval(timer);
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      bind(null, []); mat.dispose();
    },
  };
  const timer = setInterval(() => { const p = window.__game?.st?.pos; if (p) api.update(p.x, p.z); }, 500);
  // [BLDG-A] V77 a hall whose row names a regional hero landmark (r[14]) is left out while the game has that landmark
  //   (use the list already loaded by the game, or read it for standalone tools).
  // Shared station models only replace facade dressing. Where no chunk building
  // spans the tracks, keep the mapped hall and its walk-under collision shape.
  const keepHall = (r, ids) => !ids.has(r[14]) ||
    (r[8] < COV_MK && /^station-(ktx|city|branch)-/.test(r[14]));
  const ids = rows => new Set(rows.map(l => l.id));
  const lmIds = heroLandmarks ? ids(heroLandmarks)
    : fetch(new URL('../data/world-static.json', import.meta.url)).then(r => r.json()).then(j => ids(j?.heroLandmarks || []), () => new Set());
  let backoff = RETRY_MS;
  async function load() {
    loading = true;
    try {
      const r = await fetch(new URL('station-halls.json', import.meta.url));
      if (r.ok === false) throw Error('HTTP ' + r.status);
      const [j, landmarks] = await Promise.all([r.json(), lmIds]);
      if (!dead) data = j.s.filter(row => keepHall(row, landmarks));
    } catch {
      retryAt = performance.now() + backoff;
      backoff = Math.min(60000, backoff * 2);
    } finally { loading = false; }
  }
  load();
  return api;
}

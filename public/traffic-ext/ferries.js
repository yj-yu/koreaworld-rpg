// [BLDG-B] Regional car ferries (out of the bundle; public/hanriver/han-water.js loads it with port-boats.js and runs it in the same update loop).
// One small double-ended car ferry per crossing (Mokpo, Yeosu, Tongyeong) shuttles between the port's coastal ferry berth and an island
// pier on a fixed cycle, with cars queuing on the quay at both ends, driving on, riding across and driving off.
// Data: ./ferries-data.js (written by scripts/bake-ferries.mjs; imported when the ferries are created, so the bake can import this file's helpers). Everything is estimated and generic: berths, island ends, routes, timetable,
//   car numbers and the vessel shape; no operator names, liveries or real timetables.
// - Double-ended (ramps at both ends, bridge tower on one side), so it never turns round: its +z end faces the quay at end a, it leaves
//   with its -z end leading and docks at end b face on; cars always drive on and off forwards.
// - Cycle (module clock, the game hour is a time of day preset and does not run): DWELL s at a, crossing, DWELL s at b, crossing back.
//   Crossing speed: up to VMAX, slowing near the berths (ACC). Service SERVICE (game hour); outside it the ferry lies at a and no cars queue.
// - Cars: carsPerTrip cars (by hour; the island end gets fewer, never more than DECK) reach each quay spread evenly over a cycle, so all
//   of them make the next sailing; they queue on the baked slots (up to SLOTS drawn), board one every BOARD s from UNLOAD s after the ferry
//   docks (when the last car of the other quay's load has driven off) and drive off at the other end one every OFF s.
// - Slipways: the queue runs along a regional road up to 60 m from the quay (the bake); a concrete strip SLIP_W wide joins the quay
//   point (and SLIP_OUT m on under the ferry's ramp) to the queue head and the exit lane, on the ground, laid once that end's terrain is in.
// Draw calls: ferries 1, cars 1 (instanced, only within SHOW_R of a route), slipways 1 (all ends in one mesh).
// THREE here is src/three-ns.js (picked exports): a BufferAttribute flagged as instanced is the same thing to the renderer
const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, atan2, floor, min, max, sqrt, PI } = Math;

// hull half length and half width the bake checks on water (the model hull is 40 x 11 m; the thin ramps reach 23.4 m and may overhang the quay)
export const HULL = [21, 5.8];
export const VMAX = 6, ACC = 0.05, DWELL = 300, UNLOAD = 100, BOARD = 8, OFF = 6, CLOSE = 15, DECK = 12, SLOTS = 10, SERVICE = [6.5, 21];
export const DECK_Y = 1.45, SHOW_R = 3500, SLIP_W = 8, SLIP_OUT = 7, SLIP_SEG = 8;
export const inService = h => Number.isFinite(h) && h >= SERVICE[0] && h < SERVICE[1];
// cars per sailing from a quay by hour: full at the commute peaks, three quarters by day, under half early and late; island end x 0.6
export const carsPerTrip = (h, island = false) => max(1, Math.round(DECK * (h >= 7 && h < 9.5 || h >= 16.5 && h < 19 ? 1 : h >= 9.5 && h < 16.5 ? 0.75 : 0.45) * (island ? 0.6 : 1)));

// route table over a flat [x, z, ...] polyline: length, point at s, and the time to s at the crossing speed
export function routeTable(path) {
  const n = path.length / 2, cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + hypot(path[2 * i] - path[2 * i - 2], path[2 * i + 1] - path[2 * i - 1]);
  const L = cum[n - 1];
  const at = s => {
    s = max(0, min(L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const f = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
    return [path[2 * lo] + (path[2 * hi] - path[2 * lo]) * f, path[2 * lo + 1] + (path[2 * hi + 1] - path[2 * lo + 1]) * f];
  };
  // speed at s: VMAX, less near either end (0.6 m/s at the berth); time table every 2 m
  const v = s => min(VMAX, 0.6 + sqrt(2 * ACC * max(0, min(s, L - s))));
  const step = 2, m = Math.ceil(L / step) + 1, t = new Float64Array(m);
  for (let k = 1; k < m; k++) { const s0 = (k - 1) * step, s1 = min(L, k * step); t[k] = t[k - 1] + (s1 - s0) / v((s0 + s1) / 2); }
  const T = t[m - 1];
  // distance travelled after time u of a crossing
  const sAt = u => {
    if (u <= 0) return 0; if (u >= T) return L;
    let lo = 0, hi = m - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (t[k] <= u) lo = k; else hi = k; }
    return min(L, (lo + (u - t[lo]) / ((t[hi] - t[lo]) || 1)) * step);
  };
  return { L, T, at, sAt, path };
}
// yaw of the ferry's +z end at s: it points back towards end a (the -z end leads from a to b), from the route direction over 40 m
export function headingAt(R, s) {
  const [x0, z0] = R.at(s - 20), [x1, z1] = R.at(s + 20);
  return atan2(-(x1 - x0), -(z1 - z0));
}
// where the ferry is at clock t: { s, at: 'a' | 'b' | null, u (phase), P (cycle) }; tA, tB = seconds since it last left a, b
export function ferryState(R, t, off = 0) {
  const P = 2 * (DWELL + R.T), u = (((t + off) % P) + P) % P;
  const tA = (((u - DWELL) % P) + P) % P, tB = (((u - 2 * DWELL - R.T) % P) + P) % P;
  if (u < DWELL) return { s: 0, at: 'a', u, P, tA, tB };
  if (u < DWELL + R.T) return { s: R.sAt(u - DWELL), at: null, u, P, tA, tB };
  if (u < 2 * DWELL + R.T) return { s: R.L, at: 'b', u, P, tA, tB };
  return { s: R.L - R.sAt(u - 2 * DWELL - R.T), at: null, u, P, tA, tB };
}
// boarding plan at a quay for one cycle of P s with n cars (times in seconds since the ferry last left that quay): arr = when each car
// joins the queue (spread evenly, the last one BOARD s before boarding closes), st = when it starts to board. Boarding runs from UNLOAD s
// after docking to CLOSE s before leaving, one car every BOARD s; n <= DECK cars always fit in that window.
export function boardPlan(P, n) {
  const b0 = P - DWELL + UNLOAD, b1 = P - CLOSE - BOARD, arr = [], st = [];
  n = min(DECK, n);
  for (let k = 0, t = b0; k < n; k++) { arr.push((k + 1) * (b1 - BOARD) / n); t = max(t, arr[k]); st.push(t); t += BOARD; }
  return { arr, st };
}

// ── model ──
function box(G, x, y, z, sx, sy, sz, col) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) G.c.push(...col); };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}
// small double-ended car ferry, about 40 x 11 m (47 m over the ramps): dark blue hull, grey open car deck with white bulwarks, flat ramps at both ends,
// a white bridge tower on the +x side (window bands, wheelhouse, mast). Deck lanes x -3.1 and -0.6. Water line y 0.
function carFerry() {
  const G = { p: [], c: [] }, H = [0.13, 0.22, 0.42], W = [0.93, 0.94, 0.94], D = [0.45, 0.46, 0.47], K = [0.1, 0.12, 0.15], Rm = [0.3, 0.31, 0.32];
  box(G, 0, -1.2, 0, 11, 2.6, 36, H); for (const s of [-1, 1]) box(G, 0, -0.7, s * 18.8, 9.6, 2.1, 1.6, H);
  box(G, 0, 1.4, 0, 10.6, 0.06, 37, D);
  for (const s of [-1, 1]) box(G, s * 5.35, 1.4, 0, 0.3, 1.0, 36, W);
  // ramps 5 m long out to 23.4 m (at a berth the ferry centre is 30 m off the quay cell centre, so the lip reaches the quay edge)
  for (const s of [-1, 1]) { box(G, -1.85, 1.38, s * 20.9, 6, 0.14, 5, Rm); box(G, -1.85, 1.52, s * 23.25, 6, 0.06, 0.3, [0.85, 0.7, 0.12]); }
  box(G, 3.9, 1.46, 0, 2.9, 4.6, 10, W); box(G, 3.9, 4.1, 0, 2.95, 0.7, 10.05, K);
  box(G, 3.9, 6.06, 0, 3.4, 1.7, 5, W); box(G, 3.9, 6.75, 0, 3.45, 0.7, 5.05, K); box(G, 3.9, 7.76, 0, 3.7, 0.12, 5.4, [0.82, 0.2, 0.18]);
  box(G, 3.9, 7.88, 0, 0.16, 3, 0.16, [0.8, 0.8, 0.78]);
  return G;
}
// passenger car about 4.5 m (body tinted per instance, dark cabin glass, wheels), front +z: the shape of the car in
// public/traffic-ext/fuel-stations.js (main 4c9035945), boxes only
function car() {
  const G = { p: [], c: [] }, Wc = [1, 1, 1], D = [0.06, 0.07, 0.09], K = [0.12, 0.12, 0.13];
  box(G, 0, 0.3, 0, 1.78, 0.62, 4.5, Wc); box(G, 0, 0.92, -0.25, 1.55, 0.55, 2.3, Wc);
  box(G, 0, 0.95, 0.92, 1.45, 0.45, 0.04, D); box(G, 0, 0.95, -1.42, 1.45, 0.42, 0.04, D); for (const s of [-1, 1]) box(G, s * 0.785, 0.97, -0.25, 0.02, 0.4, 2.0, D);
  box(G, 0, 0.22, 2.24, 1.7, 0.2, 0.06, K); box(G, 0, 0.22, -2.24, 1.7, 0.2, 0.06, K);
  for (const s of [-1, 1]) for (const z of [1.4, -1.4]) box(G, s * 0.8, 0, z, 0.22, 0.64, 0.64, K);
  return G;
}
// deck slot k of a load that drove on at end e: lane x, along z (first car goes deepest), facing (+1 = +z)
export const deckSlot = (k, e) => { const x = k & 1 ? -0.6 : -3.1, row = k >> 1; return e === 'a' ? [x, -14 + row * 5.6, -1] : [x, 14 - row * 5.6, 1]; };
const COLORS = [[0.95, 0.95, 0.95], [0.72, 0.74, 0.76], [0.12, 0.12, 0.13], [0.45, 0.47, 0.5], [0.2, 0.3, 0.55], [0.6, 0.12, 0.12], [0.85, 0.85, 0.82]];

export function createFerries({ THREE, scene, assetUrl }) {
  const api = { routes: [], stats: { routes: 0, ferries: 0, cars: 0, queued: [], aboard: [] }, update() {}, dispose() {} };
  let disposed = false, R = [];
  import('./ferries-data.js').then(({ FERRIES: d }) => {
    if (disposed || !d?.routes) return;
    R = d.routes.map((r, i) => {
      const T = routeTable(r.path); let h = 0; for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      // exit lane: the queue slots 3.3 m to the cars' left (the other side of the road), driven away from the ferry
      const exitOf = q => q.map(([x, z, y]) => [x - cos(y) * 3.3, z + sin(y) * 3.3]);
      return { ...r, T, off: h % 997, i, ax: exitOf(r.a.q), bx: exitOf(r.b.q) };
    });
    api.routes = R; api.stats.routes = R.length;
  }).catch(e => console.warn('[ferries]', e));

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
  const mk = (G, cap, name) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.computeVertexNormals();
    const m = new THREE.InstancedMesh(g, mat, cap); m.name = name; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  };
  const FM = mk(carFerry(), 4, 'regional-car-ferries'), CM = mk(car(), 120, 'regional-ferry-cars');
  // slipways: 6 ends x SLIP_SEG quads, degenerate (all at 0) until laid
  const SV = 6 * SLIP_SEG * 6, sg = new THREE.BufferGeometry(), sPos = new Float32Array(SV * 3), sCol = new Float32Array(SV * 3);
  for (let k = 0; k < SV; k++) sCol.set([0.56, 0.56, 0.54], k * 3);
  sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sCol, 3)); sg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SV * 3).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const SM = new THREE.Mesh(sg, mat); SM.name = 'regional-ferry-slipways'; SM.frustumCulled = false; SM.visible = false; scene.add(SM);
  const laid = new Set();
  CM.instanceColor = iba(THREE, new Float32Array(120 * 3).fill(1), 3);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), Yax = new THREE.Vector3(0, 1, 0);
  const G = () => globalThis.__game;
  const ground = (x, z) => { const g = G(); return g?.streamer?.hasTerrainAt?.(x, z) && g.heightAt ? g.heightAt(x, z) : null; };
  const hour = () => { const h = +G()?.hour; return h >= 0 ? h % 24 : new Date().getHours() + new Date().getMinutes() / 60; };
  let clock = 0, nc = 0;
  const putCar = (x, y, z, yaw, seed) => {
    if (nc >= 120 || y == null) return;
    Q.setFromAxisAngle(Yax, yaw); V.set(x, y, z); M.compose(V, Q, S1); CM.setMatrixAt(nc, M);
    const c = COLORS[seed % COLORS.length]; CM.instanceColor.setXYZ(nc, c[0], c[1], c[2]); nc++;
  };
  // point and heading along a polyline of [x, z] at fraction f of its length
  const along = (pts, f) => {
    let L = 0; for (let k = 1; k < pts.length; k++) L += hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    let s = max(0, min(1, f)) * L;
    for (let k = 1; k < pts.length; k++) {
      const [x0, z0] = pts[k - 1], [x1, z1] = pts[k], l = hypot(x1 - x0, z1 - z0);
      if (s <= l || k === pts.length - 1) { const q = l ? min(1, s / l) : 0; return [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q, atan2(x1 - x0, z1 - z0)]; }
      s -= l;
    }
    return [pts[0][0], pts[0][1], 0];
  };
  // slipway at end E of route r (slot j of 6): from SLIP_OUT m past the quay point towards the berth to the middle of the queue head and
  // the exit lane head, SLIP_W wide, SLIP_SEG pieces on the ground (null until the terrain is in at both ends)
  const lay = (r, e, j) => {
    const E = r[e], X = e === 'a' ? r.ax : r.bx, h = [(E.q[0][0] + X[0][0]) / 2, (E.q[0][1] + X[0][1]) / 2];
    let dx = h[0] - E.land[0], dz = h[1] - E.land[1]; const L = hypot(dx, dz) || 1; dx /= L; dz /= L;
    const a = [E.land[0] - dx * SLIP_OUT, E.land[1] - dz * SLIP_OUT], len = L + SLIP_OUT, nx = -dz * SLIP_W / 2, nz = dx * SLIP_W / 2;
    const ys = []; for (let k = 0; k <= SLIP_SEG; k++) { const x = a[0] + dx * len * k / SLIP_SEG, z = a[1] + dz * len * k / SLIP_SEG, y = ground(x, z); if (y == null) return false; ys.push([x, z, max(y, 0.2) + 0.05]); }
    let o = j * SLIP_SEG * 18;
    const v = (x, y, z) => { sPos[o++] = x; sPos[o++] = y; sPos[o++] = z; };
    for (let k = 0; k < SLIP_SEG; k++) {
      const [x0, z0, y0] = ys[k], [x1, z1, y1] = ys[k + 1];
      v(x0 - nx, y0, z0 - nz); v(x0 + nx, y0, z0 + nz); v(x1 + nx, y1, z1 + nz); v(x0 - nx, y0, z0 - nz); v(x1 + nx, y1, z1 + nz); v(x1 - nx, y1, z1 - nz);
    }
    // face up whichever way round the strip runs
    for (let q = j * SLIP_SEG * 18; q < o; q += 9) { const ax = sPos[q + 3] - sPos[q], az = sPos[q + 5] - sPos[q + 2], bx = sPos[q + 6] - sPos[q], bz = sPos[q + 8] - sPos[q + 2]; if (az * bx - ax * bz < 0) for (let c = 0; c < 3; c++) { const t = sPos[q + 3 + c]; sPos[q + 3 + c] = sPos[q + 6 + c]; sPos[q + 6 + c] = t; } }
    sg.attributes.position.needsUpdate = true; sg.computeBoundingSphere(); return true;
  };
  api.update = (dt, P) => {
    if (!R.length || !P) return;
    clock += dt; nc = 0;
    const h = hour(), on = inService(h);
    let nf = 0; const queued = [], aboard = [];
    for (const r of R) {
      // near enough to see: any route point within SHOW_R
      let near = false; for (let k = 0; k < r.path.length && !near; k += 8) near = hypot(r.path[k] - P.x, r.path[k + 1] - P.z) < SHOW_R;
      if (!near) { queued.push(0); aboard.push(0); continue; }
      for (const e of ['a', 'b']) { const j = r.i * 2 + (e === 'b'); if (j < 6 && !laid.has(j) && lay(r, e, j)) { laid.add(j); SM.visible = true; } }
      const st = on ? ferryState(r.T, clock, r.off) : { s: 0, at: 'a', u: 0, P: 2 * (DWELL + r.T.T), tA: 0, tB: 0 };
      const [fx, fz] = r.T.at(st.s), yaw = headingAt(r.T, st.s), bob = sin(clock * 0.5 + r.i) * 0.04;
      // the bake keeps the route on water in both the online and the offline render; if the browser still draws land under the hull
      // (a render the bake did not see), the ferry is hidden and so is everything on its deck (cars at deck height with no hull would float)
      const g = G(), seaOK = !g?.streamer?.hasTerrainAt?.(fx, fz) || !g.coverAt || g.coverAt(fx, fz) === 3, shown = seaOK && nf < 4;
      if (shown) { Q.setFromAxisAngle(Yax, yaw); V.set(fx, bob, fz); M.compose(V, Q, S1); FM.setMatrixAt(nf++, M); }
      // a car on the deck: drawn and counted only with its ferry
      const deckCar = (x, z, hd, seed) => { if (!shown) return 0; putCar(x, DECK_Y + bob, z, hd, seed); return 1; };
      const sy = sin(yaw), cy = cos(yaw), toW = (lx, lz) => [fx + cy * lx + sy * lz, fz - sy * lx + cy * lz];
      let nq = 0, na = 0;
      if (on) for (const e of ['a', 'b']) {
        const E = r[e], island = e === 'b', tau = e === 'a' ? st.tA : st.tB, bp = boardPlan(st.P, carsPerTrip(h, island)), plan = bp.st;
        const other = boardPlan(st.P, carsPerTrip(h, !island)).st, seed0 = (r.i * 7 + (e === 'a' ? 0 : 3)) * 13;
        // ramp end at this quay in ferry local z: +z end at a, -z end at b
        const rz = e === 'a' ? 23 : -23;
        // waiting cars: arrived, not yet started boarding (drawn on the slots; the queue closes up over 3 s after each car leaves it)
        const arrived = bp.arr.filter(t => t <= tau).length, started = plan.filter(t => t <= tau).length, last = started ? plan[started - 1] : -1e9, shift = started ? min(1, (tau - last) / 3) : 1;
        const wait = min(SLOTS, max(0, arrived - started));
        for (let k = 0; k < wait; k++) {
          const a = E.q[min(E.q.length - 1, k)], b = E.q[min(E.q.length - 1, k + 1)], x = b[0] + (a[0] - b[0]) * shift, z = b[1] + (a[1] - b[1]) * shift;
          putCar(x, ground(x, z), z, a[2], seed0 + started + k); nq++;
        }
        // boarding car: queue head, quay, ramp, deck slot over BOARD s; cars that finished ride on deck while the ferry is at this quay
        const atHere = st.at === e;
        plan.forEach((t0, k) => {
          if (tau < t0 || !atHere) return;
          const [lx, lz, face] = deckSlot(k, e), slot = toW(lx, lz), ramp = toW(lx, rz);
          if (tau < t0 + BOARD) {
            const [x, z, hd] = along([[E.q[0][0], E.q[0][1]], E.land, ramp, slot], (tau - t0) / BOARD), onDeck = (tau - t0) / BOARD > 0.6;
            if (onDeck) deckCar(x, z, hd, seed0 + k); else putCar(x, ground(x, z), z, hd, seed0 + k);
          } else na += deckCar(slot[0], slot[1], yaw + (face > 0 ? 0 : PI), seed0 + k);
        });
        // load from the other quay: on deck during the crossing towards this quay, then driving off one every OFF s
        const from = e === 'a' ? 'b' : 'a', seedO = (r.i * 7 + (from === 'a' ? 0 : 3)) * 13, exitL = e === 'a' ? r.ax : r.bx;
        const crossingHere = st.at === null && (e === 'b' ? st.u < DWELL + r.T.T : st.u >= 2 * DWELL + r.T.T);
        other.forEach((_, k) => {
          const [lx, lz, face] = deckSlot(k, from), slot = toW(lx, lz);
          if (crossingHere) { na += deckCar(slot[0], slot[1], yaw + (face > 0 ? 0 : PI), seedO + k); return; }
          if (!atHere) return;
          const sinceDock = tau - (st.P - DWELL), t0 = 10 + k * OFF;
          if (sinceDock < t0) { na += deckCar(slot[0], slot[1], yaw + (face > 0 ? 0 : PI), seedO + k); return; }
          const f = (sinceDock - t0) / 14; if (f >= 1) return;
          const pts = [slot, toW(lx, rz), E.land, ...exitL.slice(0, 6)], [x, z, hd] = along(pts, f);
          if (f < 0.25) deckCar(x, z, hd, seedO + k); else putCar(x, ground(x, z), z, hd, seedO + k);
        });
      }
      queued.push(nq); aboard.push(na);
    }
    FM.count = nf; FM.instanceMatrix.needsUpdate = true;
    CM.count = nc; CM.instanceMatrix.needsUpdate = true; CM.instanceColor.needsUpdate = true;
    api.stats = { routes: R.length, ferries: nf, cars: nc, queued, aboard, hour: h, on };
  };
  api.meshes = [FM, CM, SM];
  api.dispose = () => { disposed = true; for (const m of [FM, CM, SM]) { scene.remove(m); m.geometry.dispose(); } mat.dispose(); };
  if (globalThis.__game) globalThis.__game.ferries = api;
  return api;
}

// Lived-in alley details that every Seoul villa street has and the game lacked:
//   1. City gas risers (도시가스 배관) on low-rise housing. Gas pipes above ground run on the outside wall and are painted yellow by rule;
//      a villa or multi-family house has a riser by a corner of the wall that faces the alley, a small row of gas meters at 1.6 to 2.0 m
//      (the legal meter height band) fed from a header pipe, and a short branch into the wall at each upper floor.
//   1b. Rain downpipes by a wall end and air conditioner outdoor units on brackets at upper floors of the same walls (wallKit).
//   2. Traffic convex mirrors (도로반사경) at blind alley mouths: a round mirror with an orange rim on a 2.6 m post at the corner where an
//      alley meets another neighbourhood street, turned toward the driver coming out of the alley.
//   3. Crime prevention CCTV poles (방범용 CCTV) with an emergency bell and a yellow notice at alley junctions in dense villa blocks
//      (cctvSpot; about 30 % of class 5 and 6 alley ends, estimate). They share the mirror mesh: instance colour r selects the part.
//   4. Clothing donation bins (의류수거함), 1 to 3 against a wall a few metres into 12 % of dense villa alleys (binSpots, estimate).
//   5. 주차금지 markers residents set out in front of their walls: cones, sign stands, old tyres (keepSpots, estimate).
//   Where: buildings 5.5 to 17.5 m from ground to roof with a 50 to 600 m2 footprint whose wall faces an alley or local street (class 4
//   to 6) and not a main road; mirrors at ends of class 4 and 5 ways that meet a class 3 to 5 street at more than 50 degrees.
//   Positions, shares (about 70 % of such houses, half of such mouths), meter counts and sizes are estimates: no public data lists them.
//   Drawing: the shared street box pool (box-pool.js) and one mirror and CCTV mesh (+1 draw call of its own within 200 m). Mirror posts are
//   solid (rotated boxes in the collider extra list); pipes and meters sit on the wall and are not. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
const R = 160, RM = 200, MAXB = 9000, MAXM = 500, CCTV_P = .3, BIN_P = .12, KEEP_P = .1, forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const isBldg = b => !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6;
export const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// Road classes and angled crossings use the same 10 m cells. Keep the
// original way order for overlapping streets at a junction.
export function segGrid(waysOf, tx, tz) {
  const G = new Map(), put = (k, s) => (G.get(k) || G.set(k, []).get(k)).push(s);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const way of waysOf(tx + a, tz + b) || []) {
    if (way.bridge || way.ys || !(way.c <= 6)) continue;
    const P = way.pts, half = (way.w || 4) / 2, r = half + 2;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const segment = { ax, az, bx, bz, way, half };
      for (let x = Math.floor((Math.min(ax, bx) - r) / 10); x <= Math.floor((Math.max(ax, bx) + r) / 10); x++)
        for (let z = Math.floor((Math.min(az, bz) - r) / 10); z <= Math.floor((Math.max(az, bz) + r) / 10); z++) put(x * 4099 + z, segment);
    }
  }
  const at = (x, z) => G.get(Math.floor(x / 10) * 4099 + Math.floor(z / 10)) || [];
  function cls(x, z, pad) {
    let c = 9;
    for (const s of at(x, z)) if (s.way.c < c && segD(x, z, s.ax, s.az, s.bx, s.bz) < s.half + pad) c = s.way.c;
    return c;
  }
  cls.crossUpTo = max => (x, z, ux, uz) => {
    for (const { ax, az, bx, bz, way, half } of at(x, z)) {
      if (way.c < 3 || way.c > max) continue;
      const len = Math.hypot(bx - ax, bz - az) || 1;
      if (Math.abs(((bx - ax) * ux + (bz - az) * uz) / len) < .64 && segD(x, z, ax, az, bx, bz) < half + .5) return way;
    }
    return null;
  };
  return cls;
}

// one building's gas riser as boxes [cx, cy, cz, sx, sy, sz, colour, ux, uz] (y from the ground), or null
//   P: footprint, g: ground at the centre, top: roof, cls(x, z, pad): road class there, inOther(x, z): point inside another building
export function riser(P, g, top, cls, inOther, seed) {
  const n = P.length >> 1;
  let s = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2]; cz += P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  if (area < 50 || area > 600 || h < 5.5 || h > 17.5 || hash(seed, 3) >= .7) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 5) * n);
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < 5) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    // the wall must face an alley or local street within 6 m and no main road (shop frontage there)
    let c = 9;
    for (const e of [1.5, 3, 4.5, 6]) c = Math.min(c, cls(mx + nx * e, mz + nz * e, .6));
    if (c < 4 || c > 6) continue;
    // riser 0.22 m in from one end of the wall; the meter row runs toward the middle
    const fromEnd = hash(seed, 7) < .5, t = fromEnd ? L - .22 : .22, dir = fromEnd ? -1 : 1, rx = xi + ux * t, rz = zi + uz * t;
    if (inOther(rx + nx * .3, rz + nz * .3) || inOther(rx + ux * dir * 1.6 + nx * .3, rz + uz * dir * 1.6 + nz * .3)) continue;
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl, B = [];
    const at = (a, y, o, sx, sy, sz, col) => B.push([rx + ux * dir * a + nx * o, y, rz + uz * dir * a + nz * o, sx, sy, sz, col, ux, uz]);
    const H = Math.max(2.4, (fl - 1) * fh + 2.25);
    at(0, H / 2, .06, .055, H, .055, 0);                 // riser
    at(0, .05, .14, .055, .055, .2, 0);                   // service elbow out of the ground
    at(0, .95, .11, .11, .09, .1, 2);                     // ball valve with a red lever
    // meters in a 2 x 2 grid inside the 0.85 m between the wall end and the first window bay (bays are about 3.3 m, windows centred),
    //   rows centred at 1.65 and 1.98 m; a header at 2.32 m feeds each meter through a drop pipe
    const m = Math.min(4, Math.max(1, fl - (hash(seed, 9) < .4 ? 1 : 0)));
    at(.26, 2.32, .06, .52, .045, .045, 0);              // header to the meters
    for (let k = 0; k < m; k++) {
      const a = k & 1 ? .47 : .2, y = k < 2 ? 1.98 : 1.65;
      if (k < 2) at(a - .07, 2.23, .1, .028, .14, .028, 0); // inlet from the header
      else at(a - .155, 1.96, .07, .028, .72, .028, 0);    // drop beside the upper meter
      at(a + .07, y + .17, .1, .028, .06, .028, 0);        // outlet stub
      at(a, y, .11, .26, .28, .16, 1);                      // meter body (grey steel case)
      at(a, y - .02, .195, .2, .2, .012, 4);               // lighter front plate
      at(a, y + .03, .203, .12, .055, .01, 3);             // dial window
      at(a, y + .03, .209, .08, .022, .004, 5);            // counter digits strip
    }
    // a branch into the wall at each upper floor, just under the slab of the floor above
    for (let f = 1; f < fl; f++) { const y = f * fh + 2.25; at(.35, y, .06, .7, .045, .045, 0); at(.68, y, .03, .045, .045, .06, 0); }
    return B;
  }
  return null;
}

// rain downpipe and air conditioner outdoor units on the same kind of wall (villa or small house facing an alley): one downpipe by a
//   wall end (85 %), and on each upper floor a 40 % chance of an outdoor unit hung on a steel bracket at floor level (below the windows)
//   with its refrigerant pipe into the wall. Boxes as riser(): [x, y above ground, z, sx, sy, sz, colour, ux, uz]; avoid: [[x, z]] riser spots
export function wallKit(P, top, g, cls, inOther, seed, avoid = []) {
  const n = P.length >> 1;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  if (area < 40 || area > 900 || h < 5.5 || h > 20) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 25) * n), B = [];
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < 4) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    let c = 9;
    for (const e of [1.5, 3, 4.5, 6]) c = Math.min(c, cls(mx + nx * e, mz + nz * e, .6));
    if (c < 4 || c > 6) continue;
    const at = (t, y, o, sx, sy, sz, col) => B.push([xi + ux * t + nx * o, y, zi + uz * t + nz * o, sx, sy, sz, col, ux, uz]);
    const near = t => avoid.some(([x, z]) => Math.hypot(xi + ux * t - x, zi + uz * t - z) < 1.1);
    // downpipe: the wall end without the gas riser and with no neighbour against it
    if (hash(seed, 21) < .85) {
      for (const t of hash(seed, 22) < .5 ? [.14, L - .14] : [L - .14, .14]) {
        if (near(t) || inOther(xi + ux * t + nx * .3, zi + uz * t + nz * .3)) continue;
        at(t, (h - .25) / 2 + .12, .07, .09, h - .5, .09, 4);    // pipe
        at(t, h - .25, .12, .16, .16, .2, 4);                    // outlet box under the parapet
        at(t, .12, .16, .09, .09, .22, 4);                       // shoe turning out at the foot
        for (let y = 1.5; y < h - .6; y += 2.2) at(t, y, .03, .14, .03, .06, 1); // clamps
        avoid.push([xi + ux * t, zi + uz * t]);
        break;
      }
    }
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl;
    for (let f = 1; f < fl; f++) {
      if (hash(seed, 30 + f) >= .4) continue;
      const t = L * (.25 + .5 * hash(seed, 40 + f));
      if (t < .7 || t > L - .7 || near(t) || inOther(xi + ux * t + nx * .5, zi + uz * t + nz * .5)) continue;
      const y = f * fh + .1;
      at(t, y + .3, .34, .78, .55, .28, 5);                      // casing
      at(t + .1, y + .3, .485, .42, .42, .012, 3);               // fan grille
      for (const a of [-.3, .3]) { at(t + a, y - .02, .25, .04, .04, .5, 1); at(t + a, y + .12, .02, .04, .3, .04, 1); } // bracket arms and wall plates
      at(t - .44, y + .45, .2, .04, .04, .3, 4);                 // pipes out of the side back to the wall
      at(t - .62, y + .45, .05, .36, .05, .05, 4);               // along the wall into the sleeve
      avoid.push([xi + ux * t, zi + uz * t]);
    }
    break;
  }
  return B.length ? B : null;
}

// a mirror spot at one end of an alley way: [x, z, yaw] or null. end/prev: the last two points (end is at the junction)
export function mirrorSpot(end, prev, w, cls, crossAt, free, seed) {
  const dx = end[0] - prev[0], dz = end[1] - prev[1], L = Math.hypot(dx, dz);
  if (L < 3 || hash(seed, 21) >= .5) return null;
  const ux = dx / L, uz = dz / L, X = crossAt(end[0] + ux * 1.5, end[1] + uz * 1.5, ux, uz);
  if (!X) return null;
  const back = X.w / 2 + .7, side = w / 2 + .35;
  for (const sd of hash(seed, 22) < .5 ? [1, -1] : [-1, 1]) {
    const x = end[0] - ux * back - uz * side * sd, z = end[1] - uz * back + ux * side * sd;
    if (cls(x, z, .15) < 9 || !free(x, z)) continue;
    // face back up the alley, turned 25 degrees toward the street the driver is about to enter
    return [x, z, Math.atan2(-ux, -uz) + sd * .44];
  }
  return null;
}

// a crime prevention CCTV pole at one end of a residential alley: [x, z, yaw] or null (yaw turns local +z toward the junction).
// Share CCTV_P of qualifying ends in dense blocks (dense: >= 8 buildings within about 30 m). Estimate: Seoul publishes camera
// counts per district, not pole positions; poles stand at alley junctions in villa blocks, often 2 to 4 cameras per pole.
export function cctvSpot(end, prev, w, cls, crossAt, free, seed, dense) {
  const dx = end[0] - prev[0], dz = end[1] - prev[1], L = Math.hypot(dx, dz);
  if (L < 3 || !dense || hash(seed, 31) >= CCTV_P) return null;
  const ux = dx / L, uz = dz / L, X = crossAt(end[0] + ux * 1.5, end[1] + uz * 1.5, ux, uz);
  if (!X || X.c < 3) return null;
  const back = X.w / 2 + 1.1, side = w / 2 + .3;
  // the opposite corner to the one a mirror would take first, so the two rarely compete
  for (const sd of hash(seed, 22) < .5 ? [-1, 1] : [1, -1]) {
    const x = end[0] - ux * back - uz * side * sd, z = end[1] - uz * back + ux * side * sd;
    if (cls(x, z, .2) < 9 || !free(x, z)) continue;
    return [x, z, Math.atan2(end[0] - x, end[1] - z)];
  }
  return null;
}

// clothing donation bins (의류수거함) against a wall a few metres into a dense villa alley: [[x, z, yaw, g, b]] (1 to 3 side by side;
// g, b pick the body colour) or []. wallAt(x, z) is true inside a building. The bins may stand on the alley edge (most villa alleys have
// no pavement) but leave at least 2.6 m of the alley clear. Share BIN_P of qualifying ends (estimate: no public list of bin spots).
export function binSpots(end, prev, w, wallAt, free, seed, dense) {
  const dx = end[0] - prev[0], dz = end[1] - prev[1], L = Math.hypot(dx, dz);
  if (L < 12 || !dense || hash(seed, 51) >= BIN_P) return [];
  const ux = dx / L, uz = dz / L, back = 4 + hash(seed, 52) * Math.min(6, L - 8), n = 1 + Math.floor(hash(seed, 53) * 2.6);
  const r = hash(seed, 54), cg = r < .6 ? 0 : r < .85 ? 1 : 0, cb = r >= .85 ? 1 : 0;
  for (const sd of hash(seed, 55) < .5 ? [1, -1] : [-1, 1]) {
    const nx = -uz * sd, nz = ux * sd, out = [];
    for (let k = 0; k < n; k++) {
      const a = back + k * 1.05, cx = end[0] - ux * a, cz = end[1] - uz * a;
      let dw = -1;
      for (let d = w / 2 - .8; d <= w / 2 + 2.5; d += .2) if (wallAt(cx + nx * d, cz + nz * d)) { dw = d; break; }
      if (dw < 0 || dw - .95 + w / 2 < 2.6) break;
      const c = dw - .55, x = cx + nx * c, z = cz + nz * c;
      if (!free(x, z) || !free(x + ux * .42, z + uz * .42) || !free(x - ux * .42, z - uz * .42) || !free(x - nx * .4, z - nz * .4)) break;
      out.push([x, z, Math.atan2(-nx, -nz), cg, cb]);
    }
    if (out.length === n) return out;
  }
  return [];
}

// 주차금지 markers on the alley edge in front of a house wall: [[x, z, yaw, part]] (1 or 2 items, part 3 cone, 4 sign stand, 5 tyre)
// sampled every 15 m along a class 5 or 6 alley; KEEP_P of samples with a wall 0.3 to 2.5 m past the road edge (estimate).
export function keepSpots(P, w, wallAt, free, seed) {
  const out = [];
  let s0 = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L;
    for (let s = Math.ceil(s0 / 15) * 15 + 7.5; s < s0 + L; s += 15) {
      const t = s - s0, sd0 = Math.round(s * 3) + seed;
      if (t < 5 || t > L - 5 || hash(sd0, 71) >= KEEP_P) continue;
      const sd = hash(sd0, 72) < .5 ? 1 : -1, nx = -uz * sd, nz = ux * sd, cx = ax + ux * t, cz = az + uz * t;
      let dw = -1;
      for (let d = w / 2 + .3; d <= w / 2 + 2.5; d += .2) if (wallAt(cx + nx * d, cz + nz * d)) { dw = d; break; }
      if (dw < 0) continue;
      // the markers stand just inside the road edge (that is the point: they hold the space a car would park in)
      const n = hash(sd0, 73) < .35 ? 2 : 1, yaw = Math.atan2(-nx, -nz);
      for (let k = 0; k < n; k++) {
        const a = (k - (n - 1) / 2) * 1.4, o = w / 2 - .35, x = cx + ux * a + nx * o, z = cz + uz * a + nz * o;
        if (!free(x, z)) continue;
        const r = hash(sd0 + k, 74);
        out.push([x, z, yaw + (r - .5) * .5, r < .5 ? 3 : r < .8 ? 4 : 5]);
      }
    }
    s0 += L;
  }
  return out;
}

// parts: [geometry, rgb, part (0 mirror, 1 CCTV pole, 2 clothing bin), night glow 0..1 (2: body takes the instance colour),
//   sign (1 CCTV notice, 2 bin label: keep the plate uv on that half of the atlas)]
const merge = (THREE, parts) => {
  const P = [], C = [], U = [], A = [], L = [], I = [];
  for (const [g, rgb, part = 0, glow = 0, sign = 0] of parts) {
    const g2 = g.index ? g.toNonIndexed() : g, p = g2.attributes.position.array, uv = g2.attributes.uv?.array, o = P.length / 3;
    for (let i = 0; i < p.length; i++) P.push(p[i]);
    for (let i = 0; i < p.length / 3; i++) {
      C.push(...rgb); A.push(part); L.push(glow); I.push(o + i);
      // everything but the sign samples the white strip at the bottom of the atlas
      if (sign && uv) U.push((sign - 1 + uv[i * 2]) / 3, .1 + .9 * uv[i * 2 + 1]); else U.push(.17, .03);
    }
    if (g2 !== g) g2.dispose();
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1));
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(L, 1));
  g.setIndex(I); g.computeVertexNormals();
  return g;
};
// convex mirror: local +z = the way the mirror faces, y up from the ground
function mirrorParts(THREE, parts) {
  const add = (g, rgb) => parts.push([g, rgb, 0]);
  const post = new THREE.CylinderGeometry(.038, .042, 2.62, 6); post.translate(0, 1.31, 0); add(post, [.62, .63, .62]);
  for (const y of [.35, .75, 1.15]) { const b = new THREE.CylinderGeometry(.044, .044, .2, 6); b.translate(0, y, 0); add(b, [.95, .38, .05]); }
  const arm = new THREE.BoxGeometry(.05, .05, .2); arm.translate(0, 2.3, .08); add(arm, [.5, .5, .5]);
  const back = new THREE.CylinderGeometry(.4, .37, .09, 14); back.rotateX(Math.PI / 2); back.translate(0, 2.3, .2); add(back, [.95, .4, .06]);
  const face = new THREE.SphereGeometry(.62, 14, 3, 0, Math.PI * 2, 0, .62); face.rotateX(Math.PI / 2); face.translate(0, 2.3, -.27); add(face, [.78, .84, .9]);
  const hood = new THREE.CylinderGeometry(.43, .43, .1, 7, 1, true, -Math.PI / 2, Math.PI); hood.rotateX(Math.PI / 2); hood.rotateZ(Math.PI / 2); hood.translate(0, 2.3, .29); add(hood, [.95, .4, .06]);
}
// crime prevention CCTV pole (방범용 CCTV): local +z points at the junction, y up from the ground. Silver pole with a yellow
// reflective sleeve, emergency bell box at hand height, yellow notice plate, cabinet, and an arm with two box cameras looking
// along the street (one each way) plus a smoked dome. At night the camera IR rings and the bell lamp glow a dim red.
function cctvParts(THREE, parts) {
  const add = (g, rgb, glow = 0, sign = false) => parts.push([g, rgb, 1, glow, sign]);
  const box = (sx, sy, sz, x, y, z, rgb, glow) => { const b = new THREE.BoxGeometry(sx, sy, sz); b.translate(x, y, z); add(b, rgb, glow); return b; };
  const pole = new THREE.CylinderGeometry(.06, .075, 5.3, 8); pole.translate(0, 2.65, 0); add(pole, [.66, .68, .7]);
  const sleeve = new THREE.CylinderGeometry(.082, .082, .8, 8); sleeve.translate(0, .6, 0); add(sleeve, [.97, .78, .06]);
  for (const y of [.35, .65, .95]) { const r = new THREE.CylinderGeometry(.084, .084, .09, 8); r.translate(0, y, 0); add(r, [.08, .08, .08]); }
  // emergency bell: yellow box, red push button, speaker grille, small lamp on top
  box(.24, .42, .11, 0, 1.45, .12, [.98, .76, .05]);
  const btn = new THREE.CylinderGeometry(.045, .045, .03, 10); btn.rotateX(Math.PI / 2); btn.translate(0, 1.4, .185); add(btn, [.85, .08, .06], .5);
  box(.14, .05, .01, 0, 1.56, .18, [.2, .2, .2]);
  const lamp = new THREE.CylinderGeometry(.04, .045, .08, 8); lamp.translate(0, 1.7, .12); add(lamp, [.9, .2, .15], 1);
  // notice plate (sign atlas on the front), plain back
  const plate = new THREE.PlaneGeometry(.56, .64); plate.translate(0, 2.65, .1); add(plate, [1, 1, 1], 0, 1);
  box(.58, .66, .02, 0, 2.65, .085, [.5, .52, .54]);
  // equipment cabinet and the top arm
  box(.28, .4, .16, 0, 3.45, -.14, [.72, .74, .74]);
  box(.06, .06, .75, 0, 5.15, .34, [.6, .62, .64]);
  for (const sd of [-1, 1]) {
    box(.04, .16, .04, sd * .12, 5.08, .62, [.5, .5, .5]);
    // box camera along the street (local x), tilted down
    const cam = new THREE.BoxGeometry(.32, .12, .13); cam.rotateZ(-sd * .28); cam.translate(sd * .2, 4.96, .62); add(cam, [.93, .94, .94]);
    const hood = new THREE.BoxGeometry(.3, .015, .17); hood.rotateZ(-sd * .28); hood.translate(sd * .2, 5.03, .62); add(hood, [.85, .86, .86]);
    const ir = new THREE.CylinderGeometry(.05, .05, .02, 10); ir.rotateZ(Math.PI / 2); ir.rotateZ(-sd * .28); ir.translate(sd * .37, 4.91, .62); add(ir, [.12, .1, .1], .8);
  }
  const dome = new THREE.SphereGeometry(.1, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); dome.translate(0, 5.06, .74); add(dome, [.16, .17, .19]);
  box(.2, .05, .2, 0, 5.1, .74, [.9, .9, .9]);
}
// clothing donation bin (의류수거함): steel box with a sloped lid and a pull down drop door, label on the front. Local +z faces the alley,
// the back stands against a wall. Body colour from the instance (green, blue, ochre).
function binParts(THREE, parts) {
  const add = (g, rgb, glow = 0, sign = 0) => parts.push([g, rgb, 2, glow, sign]);
  const box = (sx, sy, sz, x, y, z, rgb, glow = 0) => { const b = new THREE.BoxGeometry(sx, sy, sz); b.translate(x, y, z); add(b, rgb, glow); };
  box(.96, 1.55, .82, 0, .87, 0, [1, 1, 1], 2);
  const lid = new THREE.BoxGeometry(1.02, .06, .92); lid.rotateX(.16); lid.translate(0, 1.7, 0); add(lid, [1, 1, 1], 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.06, .1, .06, sx * .42, .05, sz * .34, [.2, .2, .2]);
  box(.62, .32, .04, 0, 1.36, .42, [.18, .19, .2]);                     // drop door
  box(.2, .04, .05, 0, 1.24, .45, [.7, .7, .7]);                         // handle
  const lab = new THREE.PlaneGeometry(.56, .62); lab.translate(0, .72, .415); add(lab, [1, 1, 1], 0, 2);
}
// things residents set out to keep the space in front of their gate free (주차금지): a traffic cone (part 3), a 주차금지 sign on a
// weighted stand (part 4), an old tyre on its side (part 5). Local +z faces the alley.
function keepParts(THREE, parts) {
  const cone = new THREE.CylinderGeometry(.015, .17, .68, 10, 1, true); cone.translate(0, .38, 0); parts.push([cone, [.95, .35, .08], 3]);
  for (const y of [.42, .58]) { const b = new THREE.CylinderGeometry(.115 - (y - .42) * .2, .13 - (y - .42) * .2, .07, 10, 1, true); b.translate(0, y, 0); parts.push([b, [.92, .92, .9], 3]); }
  const base = new THREE.BoxGeometry(.4, .04, .4); base.translate(0, .02, 0); parts.push([base, [.12, .12, .12], 3]);
  const sb = new THREE.BoxGeometry(.42, .09, .34); sb.translate(0, .045, 0); parts.push([sb, [.15, .15, .16], 4]);
  const sp = new THREE.CylinderGeometry(.02, .02, .8, 6); sp.translate(0, .48, 0); parts.push([sp, [.75, .75, .76], 4]);
  const plate = new THREE.PlaneGeometry(.36, .42); plate.translate(0, .92, .022); parts.push([plate, [1, 1, 1], 4, 0, 3]);
  const back = new THREE.BoxGeometry(.37, .43, .02); back.translate(0, .92, .006); parts.push([back, [.8, .8, .8], 4]);
  const ty = new THREE.TorusGeometry(.27, .1, 8, 18); ty.rotateX(Math.PI / 2); ty.translate(0, .1, 0); parts.push([ty, [.07, .07, .075], 5]);
}
function propGeometry(THREE) { const parts = []; mirrorParts(THREE, parts); cctvParts(THREE, parts); binParts(THREE, parts); keepParts(THREE, parts); return merge(THREE, parts); }
// sign atlas: yellow 방범용 CCTV notice on top, a white strip at the bottom for every other part
function signTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = 672; cv.height = 280;
  const x = cv.getContext('2d'), F = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  x.fillStyle = '#fff'; x.fillRect(0, 0, 672, 280);
  x.fillStyle = '#f2c200'; x.fillRect(0, 0, 224, 252);
  x.fillStyle = '#111'; x.fillRect(10, 10, 204, 74);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#f2c200'; x.font = 'bold 58px ' + F; x.fillText('CCTV', 112, 49, 190);
  x.fillStyle = '#111'; x.font = 'bold 44px ' + F; x.fillText('녹화중', 112, 122, 200);
  x.font = 'bold 22px ' + F; x.fillText('범죄예방 방범용', 112, 168, 200);
  x.font = '17px ' + F; x.fillText('비상시 비상벨을 누르세요', 112, 200, 204);
  x.fillText('관할 구청 통합관제센터', 112, 226, 204);
  // clothing bin label (right half): white panel, green lettering
  x.fillStyle = '#f4f4ee'; x.fillRect(232, 8, 208, 236);
  x.fillStyle = '#1d5e33'; x.font = 'bold 40px ' + F; x.fillText('의류', 336, 58, 190); x.fillText('수거함', 336, 108, 190);
  x.fillStyle = '#333'; x.font = 'bold 22px ' + F; x.fillText('헌옷 신발 가방', 336, 156, 196);
  x.font = '17px ' + F; x.fillText('젖은 옷 이불은 넣지 마세요', 336, 192, 200);
  x.fillText('쓰레기 투기 금지', 336, 220, 200);
  // 주차금지 plate (right third): white with a red border and red lettering, the kind residents put out in front of their gates
  x.fillStyle = '#fff'; x.fillRect(456, 0, 216, 252);
  x.strokeStyle = '#d21d16'; x.lineWidth = 14; x.strokeRect(466, 10, 196, 232);
  x.fillStyle = '#d21d16'; x.font = 'bold 58px ' + F; x.fillText('주차', 564, 84, 180); x.fillText('금지', 564, 156, 180);
  x.fillStyle = '#222'; x.font = 'bold 20px ' + F; x.fillText('차고 앞 상시 출입', 564, 212, 180);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
import { boxPool } from './box-pool.js';
// parked car spots of one chunk (+5 m) from the 2 km parking tiles ('ALPK', u16 x, u16 z at .05 m, u8 yaw, u8 kind): [x, z, fx, fz]
const pkTiles = new Map();
// bake-alley-parking emits exactly one tile per occupied 4x4 chunk group.
// The 5 m margin often crosses the edge of Seoul after a map jump.
function hasParkingTile(X, Z) {
  const chunks = globalThis.__game?.manifest?.chunks;
  if (!chunks) return true;
  for (let x = X * 4; x < X * 4 + 4; x++)
    for (let z = Z * 4; z < Z * 4 + 4; z++)
      if (chunks[x + ',' + z]) return true;
  return false;
}
const pkTile = (X, Z) => {
  // The alley survey covers Seoul. Regional shoulders have a different
  // catalogue. In particular a DMZ arrival must not probe Seoul tiles.
  if (Math.abs(X) > 10 || Math.abs(Z) > 8) return Promise.resolve(null);
  const k = X + '_' + Z;
  if (pkTiles.has(k)) return pkTiles.get(k);
  if (!hasParkingTile(X, Z)) pkTiles.set(k, Promise.resolve(null));
  else {
    const url = globalThis.__koopLib?.assetUrl?.(`data/parking/p_${k}.bin`) || new URL(`data/parking/p_${k}.bin`, document.baseURI).href;
    pkTiles.set(k, fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => (b && b.byteLength >= 8 && new DataView(b).getUint32(0, true) === 0x4b504c41 ? new DataView(b) : null)).catch(() => null));
  }
  return pkTiles.get(k);
};
export function parkedIn(tx, tz) {
  const x0 = tx * 500 - 5, x1 = tx * 500 + 505, z0 = tz * 500 - 5, z1 = tz * 500 + 505, T = [];
  for (let X = Math.floor(x0 / 2000); X <= Math.floor(x1 / 2000); X++) for (let Z = Math.floor(z0 / 2000); Z <= Math.floor(z1 / 2000); Z++) T.push([X, Z]);
  return Promise.all(T.map(([X, Z]) => pkTile(X, Z).then(v => {
    const out = [];
    if (v) for (let i = 0, n = v.getUint32(4, true); i < n; i++) {
      const o = 8 + i * 6, x = X * 2000 + v.getUint16(o, true) * .05, z = Z * 2000 + v.getUint16(o + 2, true) * .05;
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const y = v.getUint8(o + 4) * Math.PI / 128; out.push([x, z, Math.sin(y), Math.cos(y)]);
    }
    return out;
  }))).then(a => a.flat(), () => []);
}

export function createAlleyLife({ THREE }, scene) {
  const G = () => globalThis.__game, tiles = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color(), m4 = new THREE.Matrix4();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const COL = [[.93, .76, .1], [.6, .62, .6], [.75, .12, .08], [.12, .13, .14], [.78, .79, .76], [.92, .92, .9]];
  let pipes = null, mirrors = null, lamp = null, key = '', dead = 0, colls = [], owner = null, raf = 0;
  // traditional market points (hero markets and the Overture list): no clothing bins in market alleys
  const markets = Promise.all(['data/seoul-markets.json', 'data/market-gates-seoul.json'].map(f => fetch(new URL(f, document.baseURI)).then(r => r.json()).catch(() => null))).then(([a, b]) => {
    const o = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, xz = (la, lo) => [(lo - o.lon) * o.kx, -(la - o.lat) * o.kz];
    return [...(Array.isArray(a) ? a : []).map(q => xz(q.c[0], q.c[1])), ...(b?.m || []).map(q => xz(q[1], q[2]))];
  });
  const night = { value: 0 }, PM = new Float32Array(MAXB * 16), PC = new Float32Array(MAXB * 3);
  const chunkKey = (tx, tz) => tx + ',' + tz;
  // per chunk: risers (box lists) and mirror spots, computed once in small steps (a dense chunk holds 1,500 buildings)
  function* compute(tx, tz, MK, SH, PK) {
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt;
    const cls = segGrid((a, b) => st.roadsOfChunk(a, b), tx, tz);
    const own = coll.byChunk.get(chunkKey(tx, tz)), BG = new Map();
    yield;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const q of coll.byChunk.get(chunkKey(tx + a, tz + b)) || []) {
        if (!isBldg(q)) continue;
        for (let x = Math.floor(q.x0 / 20); x <= Math.floor(q.x1 / 20); x++)
          for (let z = Math.floor(q.z0 / 20); z <= Math.floor(q.z1 / 20); z++) {
            const k = x * 4099 + z;
            if (!BG.has(k)) BG.set(k, []);
            BG.get(k).push(q);
          }
      }
      yield;
    }
    const inB = (x, z, self) => (BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []).some(q => q !== self && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && pip(x, z, q.pts));
    const R0 = [];
    let work = 0;
    for (const b of own) {
      if (++work % 32 === 0) yield;
      if (!isBldg(b)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, gy = H(cx, cz);
      if (!(gy > -1e4)) continue;
      const sd = Math.round(cx * 4) * 7919 + Math.round(cz * 4), B = riser(b.pts, gy, b.top, cls, (x, z) => inB(x, z, b), sd);
      if (B) { const y0 = Math.min(H(B[0][0], B[0][2]), gy); for (const q of B) q[1] += y0; R0.push([cx, cz, B]); }
      const K = wallKit(b.pts, b.top, gy, cls, (x, z) => inB(x, z, b), sd, B ? [[B[0][0], B[0][2]]] : []);
      if (K) { const y0 = Math.min(H(K[0][0], K[0][2]), gy); for (const q of K) q[1] += y0; R0.push([cx, cz, K]); }
    }
    yield;
    // alley mouths: ends of class 4 and 5 ways that meet another street (class 3 to 5) at a real angle
    const ways = st.roadsOfChunk(tx, tz) || [];
    const M0 = [], crossAt = cls.crossUpTo(5), crossAt6 = cls.crossUpTo(6);
    const free = (x, z) => !inB(x, z, null) && !coll.hits?.({ x, z }, .3);
    const dense = (x, z) => { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of BG.get((Math.floor(x / 20) + a) * 4099 + Math.floor(z / 20) + b) || []) if (Math.abs((q.x0 + q.x1) / 2 - x) < 30 && Math.abs((q.z0 + q.z1) / 2 - z) < 30 && ++n >= 8) return true; return false; };
    const C0 = [];
    for (const w of ways) {
      if (++work % 32 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 4 || w.c === 5) || w.pts.length < 2) continue;
      const P = w.pts, n = P.length;
      for (const [e, p] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
        if (e[0] < tx * 500 || e[0] >= tx * 500 + 500 || e[1] < tz * 500 || e[1] >= tz * 500 + 500) continue;
        const s = mirrorSpot(e, p, w.w || 4, cls, crossAt, free, Math.round(e[0] * 4) * 7919 + Math.round(e[1] * 4));
        if (s && !M0.some(q => (q[0] - s[0]) ** 2 + (q[1] - s[1]) ** 2 < 36)) M0.push(s);
      }
    }
    // CCTV poles at the ends of class 5 and 6 alleys (one per junction: none within 25 m of another, 3 m of a mirror)
    for (const w of ways) {
      if (++work % 32 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 5 || w.c === 6) || (w.w || 4) > 7 || w.pts.length < 2) continue;
      const P = w.pts, n = P.length;
      for (const [e, p] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
        if (e[0] < tx * 500 || e[0] >= tx * 500 + 500 || e[1] < tz * 500 || e[1] >= tz * 500 + 500) continue;
        const sd = Math.round(e[0] * 4) * 7919 + Math.round(e[1] * 4);
        if (hash(sd, 31) >= CCTV_P) continue;
        const s = cctvSpot(e, p, w.w || 4, cls, crossAt6, free, sd, dense(e[0], e[1]));
        if (s && !C0.some(q => (q[0] - s[0]) ** 2 + (q[1] - s[1]) ** 2 < 625) && !M0.some(q => (q[0] - s[0]) ** 2 + (q[1] - s[1]) ** 2 < 9)) C0.push(s);
      }
    }
    // clothing bins a few metres into class 5 and 6 alleys (none within 60 m of another group)
    // never in front of a shop: bins stand by house walls, not shop doors or market stalls (real shop points within 12 m)
    const nearShop = (x, z) => SH.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 144) || MK.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 14400);
    // kerbside parked cars (public/data/parking, scripts/bake-alley-parking.mjs, class 5 alleys since 2026-12-19): a bin or a 주차금지 cone
    //   never stands where a baked car parks (the car body, 4.6 x 1.8 m, plus .3 m)
    const onCar = (x, z) => PK.some(([cx, cz, fx, fz]) => { const dx = x - cx, dz = z - cz; return dx * dx + dz * dz < 9 && Math.abs(dx * fx + dz * fz) < 2.6 && Math.abs(dz * fx - dx * fz) < 1.2; });
    const B0 = [], K0 = [], wallAt = (x, z) => inB(x, z, null), freeB = (x, z) => !inB(x, z, null) && !coll.hits?.({ x, z }, .3) && !nearShop(x, z) && !onCar(x, z);
    for (const w of ways) {
      if (++work % 32 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 5 || w.c === 6) || (w.w || 4) > 7 || w.pts.length < 2) continue;
      const P = w.pts, n = P.length;
      for (const [e, p] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
        if (e[0] < tx * 500 || e[0] >= tx * 500 + 500 || e[1] < tz * 500 || e[1] >= tz * 500 + 500) continue;
        const sd = Math.round(e[0] * 4) * 7919 + Math.round(e[1] * 4);
        if (hash(sd, 51) >= BIN_P) continue;
        const G0 = binSpots(e, p, w.w || 4, wallAt, freeB, sd, dense(e[0], e[1]));
        if (G0.length && !B0.some(q => (q[0] - G0[0][0]) ** 2 + (q[1] - G0[0][1]) ** 2 < 3600) && !C0.some(q => (q[0] - G0[0][0]) ** 2 + (q[1] - G0[0][1]) ** 2 < 4) && !M0.some(q => (q[0] - G0[0][0]) ** 2 + (q[1] - G0[0][1]) ** 2 < 4)) B0.push(...G0);
      }
    }
    // 주차금지 markers along villa alleys (not in market alleys or by shops: same nearShop rule as the bins)
    for (const w of ways) {
      if (++work % 32 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 5 || w.c === 6) || (w.w || 4) > 7 || w.pts.length < 2) continue;
      const p0 = w.pts[0];
      for (const q of keepSpots(w.pts, w.w || 4, wallAt, freeB, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (q[0] < tx * 500 || q[0] >= tx * 500 + 500 || q[1] < tz * 500 || q[1] >= tz * 500 + 500) continue;
        if (dense(q[0], q[1]) && !B0.some(b => (b[0] - q[0]) ** 2 + (b[1] - q[1]) ** 2 < 9)) K0.push(q);
      }
    }
    return { boxes: R0, mirrors: M0, cameras: C0, bins: B0, markers: K0 };
  }
  function clearPosts() {
    if (colls.length) owner.removeExtra(colls);
    colls = [];
    owner = null;
  }
  function draw(px, pz) {
    const g = G(), H = g.heightAt;
    clearPosts();
    owner = g.streamer.collider;
    if (!pipes) {
      pipes = boxPool(THREE, scene);
      // mirrors and CCTV poles share one mesh (one draw call): instance colour r picks the part, other parts collapse to a point
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .2, map: signTexture(THREE) });
      mat.onBeforeCompile = sh => {
        sh.uniforms.uNight = night;
        sh.vertexShader = 'attribute float aPart;\nattribute float aGlow;\nvarying float vGlow;\n' + sh.vertexShader
          .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = aGlow > 1.5 ? mix(mix(vec3(.08, .33, .16), vec3(.07, .2, .5), instanceColor.g), vec3(.62, .45, .08), instanceColor.b) : color.rgb;\n#endif\nvGlow = aGlow > 1.5 ? 0. : aGlow;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (abs(aPart - instanceColor.r * 2.) > .5) transformed = vec3(0.);\n#endif');
        sh.fragmentShader = 'uniform float uNight;\nvarying float vGlow;\n' + sh.fragmentShader
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .12, .08) * vGlow * uNight * 1.6;');
      };
      mat.customProgramCacheKey = () => 'alley-props-v4';
      mirrors = new THREE.InstancedMesh(propGeometry(THREE), mat, MAXM); mirrors.name = 'alley-mirrors'; mirrors.frustumCulled = false;
      mirrors.setColorAt(0, col.setRGB(0, 0, 0));
    }
    // street trees, lamps and bus shelters follow the player: a mirror post never stands in one
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.1]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, .6]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 4]);
    // phones on the low tier draw the wall pieces only within 100 m (they are small; about 12 triangles each)
    const RR = forceLow || g.mobile?.lowSpecActive ? 100 : R;
    let n = 0, m = 0, nc = 0, nb = 0, nk = 0;
    for (let tx = Math.floor((px - RM) / 500); tx <= Math.floor((px + RM) / 500); tx++) for (let tz = Math.floor((pz - RM) / 500); tz <= Math.floor((pz + RM) / 500); tz++) {
      const items = tiles.get(chunkKey(tx, tz))?.items;
      if (!items) continue;
      for (const [cx, cz, B] of items.boxes) {
        if ((cx - px) ** 2 + (cz - pz) ** 2 > RR * RR || n + B.length > MAXB) continue;
        for (const [x, y, z, sx, sy, sz, c, ux, uz] of B) {
          // local x along the wall, z out of it (basis kept right handed so faces stay outward)
          Z.set(-uz, 0, ux); X.crossVectors(Y, Z);
          m4.makeBasis(X, Y, Z).scale(o3.scale.set(sx, sy, sz)).setPosition(x, y, z);
          m4.toArray(PM, n * 16); PC.set(COL[c], n * 3); n++;
        }
      }
      for (const [x, z, yaw] of items.mirrors) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM || avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(0, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix);
        const h = .1, pts = new Float32Array([x - h, z - h, x + h, z - h, x + h, z + h, x - h, z + h]);
        colls.push({ pts, x0: x - h, z0: z - h, x1: x + h, z1: z + h, top: y + 2.7, amirror: 1 });
      }
      for (const [x, z, yaw] of items.cameras) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM || avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(.5, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix); nc++;
        const h = .12, pts = new Float32Array([x - h, z - h, x + h, z - h, x + h, z + h, x - h, z + h]);
        colls.push({ pts, x0: x - h, z0: z - h, x1: x + h, z1: z + h, top: y + 5.3, acctv: 1 });
      }
      for (const [x, z, yaw, cg, cb] of items.bins) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(1, cg, cb)); mirrors.setMatrixAt(m++, o3.matrix); nb++;
        // solid: the footprint turned with the bin
        const ca = Math.cos(yaw), sa = Math.sin(yaw), pts = new Float32Array(8);
        [[-.48, -.41], [.48, -.41], [.48, .41], [-.48, .41]].forEach(([a, b], i) => { pts[i * 2] = x + a * ca + b * sa; pts[i * 2 + 1] = z - a * sa + b * ca; });
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
        colls.push({ pts, x0, z0, x1, z1, top: y + 1.75, abin: 1 });
      }
      for (const [x, z, yaw, part] of items.markers) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || m >= MAXM) continue;
        const y = H(x, z);
        o3.position.set(x, y - .02, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(part / 2, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix); nk++;
        const h = part === 5 ? .37 : .2, pts = new Float32Array([x - h, z - h, x + h, z - h, x + h, z + h, x - h, z + h]);
        colls.push({ pts, x0: x - h, z0: z - h, x1: x + h, z1: z + h, top: y + (part === 4 ? 1.15 : .75), akeep: 1 });
      }
    }
    if (colls.length) owner.addExtra(colls);
    pipes.set('alley-life', PM, PC, n);
    scene.userData.alleyLife = { boxes: n, mirrors: m - nc - nb - nk, cctv: nc, bins: nb, keep: nk };
    for (const [mesh, c] of [[mirrors, m]]) {
      mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, one draw call less when it is all behind the camera)
      if (c) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
      if (c && !mesh.parent) scene.add(mesh); else if (!c && mesh.parent) mesh.removeFromParent();
    }
  }
  function wake() {
    if (!dead && !raf) raf = requestAnimationFrame(pump);
  }
  function start(st, tx, tz, k, own) {
    const tile = { tx, tz, own };
    tiles.set(k, tile);
    const shops = Promise.resolve(st.shopsAt?.(tx, tz)).catch(() => null);
    Promise.all([markets, shops, parkedIn(tx, tz)]).then(([mk, sh, pk]) => {
      if (tiles.get(k) !== tile) return;
      tile.job = compute(tx, tz, mk, sh || [], pk);
      wake();
    });
  }
  // A slow neighbour must not hold up the other chunks. Only CPU work
  // continues on the next frame. Recheck ownership before each slice.
  function pump() {
    raf = 0;
    if (dead) return;
    const g = G(), P = g?.st?.pos, st = g?.streamer;
    if (!P || !st?.roadsOfChunk || !st.collider?.byChunk || !g.heightAt) return;
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null;
    night.value = lamp?.material?.uniforms?.uGlow?.value || 0;
    const x0 = Math.floor((P.x - RM) / 500), x1 = Math.floor((P.x + RM) / 500);
    const z0 = Math.floor((P.z - RM) / 500), z1 = Math.floor((P.z + RM) / 500);
    const next = [Math.round(P.x / 40), Math.round(P.z / 40), st.committedCount >> 3, x0, x1, z0, z1].join(',');
    let changed = key !== next;
    key = next;
    // A near chunk can be rebuilt or replaced by a mid chunk at the
    // same coordinates while the player stands still.
    for (const [k, tile] of tiles) {
      const { tx, tz, own, items } = tile;
      const away = tx < x0 || tx > x1 || tz < z0 || tz > z1;
      if (st.collider.byChunk.get(k) !== own || !st.isChunkLoaded(tx, tz) || (!items && away)) {
        tiles.delete(k);
        if (items && !away) changed = true;
      }
    }
    for (let tx = x0; tx <= x1; tx++) for (let tz = z0; tz <= z1; tz++) {
      const k = chunkKey(tx, tz), own = st.collider.byChunk.get(k);
      if (own && !tiles.has(k) && st.isChunkLoaded(tx, tz) && !st.korea?.north?.owns(tx, tz)) start(st, tx, tz, k, own);
    }
    // Drop old posts before probing candidate corners for the replacement.
    if (changed && pipes) draw(P.x, P.z);
    let added = false;
    const end = performance.now() + 4;
    work: for (const tile of tiles.values()) {
      while (tile.job) {
        const step = tile.job.next();
        if (step.done) {
          tile.items = step.value;
          tile.job = null;
          added = true;
        }
        if (performance.now() >= end) { wake(); break work; }
      }
    }
    if (added) draw(P.x, P.z);
  }
  const tick = setInterval(wake, 1000);
  return {
    get count() { return dead ? [0, 0] : [pipes?.count || 0, mirrors?.count || 0]; }, // pipes: the shared box pool total
    dispose() {
      if (dead) return;
      dead = 1; clearInterval(tick); cancelAnimationFrame(raf);
      tiles.clear();
      clearPosts();
      if (pipes) { pipes.clear('alley-life'); pipes.release(); }
      if (mirrors) {
        mirrors.removeFromParent(); mirrors.dispose();
        mirrors.geometry.dispose(); mirrors.material.map?.dispose(); mirrors.material.dispose();
      }
      delete scene.userData.alleyLife;
    },
  };
}

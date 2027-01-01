// Lived-in alley details that every Seoul villa street has and the game lacked:
//   1. City gas risers (도시가스 배관) on low-rise housing. Gas pipes above ground run on the outside wall and are painted yellow by rule;
//      a villa or multi-family house has a riser by a corner of the wall that faces the alley, a small row of gas meters at 1.6 to 2.0 m
//      (the legal meter height band) fed from a header pipe, and a short branch into the wall at each upper floor.
//   1b. Rain downpipes by a wall end and air conditioner outdoor units on brackets at upper floors of the same walls (wallKit).
//       A unit never hangs over a shop board or a projecting sign: it goes to the nearest free place on the same wall or is left out (placeUnits).
//   1c. Communication cable bundle under a floor slab, electricity meter cabinet with its conduit by the wall end with the downpipe
//      (wallKit). Estimates, like the paint: a little over half of the gas pipes are faded yellow, the others painted like
//      the wall with a double yellow band about 1 m above each floor, as the rule allows. Houses with a real shop point get no meters
//      or cabinet on that wall (the shop window is there), and their cable runs one floor higher.
//   2. Traffic convex mirrors (도로반사경) at blind alley mouths: a round mirror with an orange rim on a 2.6 m post at the corner where an
//      alley meets another neighbourhood street, turned toward the driver coming out of the alley.
//   3. Crime prevention CCTV poles (방범용 CCTV) with an emergency bell and a yellow notice at alley junctions in dense villa blocks
//      (cctvSpot; about 30 % of class 5 and 6 alley ends, estimate). They share the mirror mesh: instance colour r selects the part.
//   4. Clothing donation bins (의류수거함), 1 to 3 against a wall a few metres into 12 % of dense villa alleys (binSpots, estimate).
//   5. 주차금지 markers residents set out in front of their walls: cones, sign stands, old tyres (keepSpots, estimate).
//   6. De-icing boxes (제설함) by the roadside on streets that climb: Seoul has about 14,000 of them on hill roads and in high
//      neighbourhoods (mediahub.seoul.go.kr/archives/2009597), and their colour differs between districts (archives/2006482). Which
//      street has one is an estimate from its slope (saltSpots); so are size, shape and colours.
//   1d. One storey houses (3.3 to 5.5 m, 28 to 250 m2) on the same alleys: gas riser with one meter, downpipe, meter cabinet, boiler flue, kitchen vent.
//   1e. Side walls without windows (sideKit): a column of small barred bathroom or kitchen windows, a window filled in long ago,
//      a cable down from the roof. About one such wall in five stays blank. All estimates. One box each, drawn by
//      box-surface.js, nearest SIDES boxes only.
//   Where: buildings 5.5 to 17.5 m from ground to roof with a 50 to 600 m2 footprint whose wall faces an alley or local street (class 4
//   to 6) and not a main road; mirrors at ends of class 4 and 5 ways that meet a class 3 to 5 street at more than 50 degrees.
//   Positions, shares (about 70 % of such houses, half of such mouths), meter counts and sizes are estimates: no public data lists them.
//   Drawing: the shared street box pool (box-pool.js) and one mirror and CCTV mesh (+1 draw call of its own within 200 m). Mirror posts are
//   solid (rotated boxes in the collider extra list); pipes and meters sit on the wall and are not. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
// a box colour is a slot of COL (createAlleyLife); + NEAR: small part drawn only within RN metres (RN_LOW on the low tier)
const GAS_YELLOW = .55, NEAR = 16, RN = 55, RN_LOW = 35, S45 = Math.SQRT1_2;
const SIDES = 165; // boxes on blank side walls drawn at once (12 triangles each)
const R = 160, RM = 200, MAXB = 9000, MAXM = 500, SIGN_WAIT = 20000, CCTV_P = .3, BIN_P = .12, KEEP_P = .1, forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const isBldg = b => !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6;
export const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const LOW = 3.3; // m, the lowest wall that takes the meters and the flue
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// Road classes and angled crossings use the same 10 m cells. Keep the
// original way order for overlapping streets at a junction.
//   area: [x0, z0, x1, z1], the only ground that will be asked about (all nine chunks if left out)
//   segGridSteps: the same for work that is cut into steps. In one go it held a frame for 2 to 10 ms downtown.
export function segGrid(...a) { const g = segGridSteps(...a); let r; do r = g.next(); while (!r.done); return r.value; }
export function* segGridSteps(waysOf, tx, tz, area = [-Infinity, -Infinity, Infinity, Infinity]) {
  let n = 0;
  const [X0, Z0, X1, Z1] = area.map(v => Math.floor(v / 10));
  const G = new Map(), put = (k, s) => (G.get(k) || G.set(k, []).get(k)).push(s);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const way of waysOf(tx + a, tz + b) || []) {
    if (!(++n & 31)) yield;
    if (way.bridge || way.ys || !(way.c <= 6)) continue;
    const P = way.pts, half = (way.w || 4) / 2, r = half + 2;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      const segment = { ax, az, bx, bz, way, half };
      const x1 = Math.min(X1, Math.floor((Math.max(ax, bx) + r) / 10)), z0 = Math.max(Z0, Math.floor((Math.min(az, bz) - r) / 10)), z1 = Math.min(Z1, Math.floor((Math.max(az, bz) + r) / 10));
      for (let x = Math.max(X0, Math.floor((Math.min(ax, bx) - r) / 10)); x <= x1; x++) for (let z = z0; z <= z1; z++) put(x * 4099 + z, segment);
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

// The widest road class 1.5 to 6 m in front of a wall with the middle mx, mz. A main road (under 4) settles it.
function facing(cls, mx, mz, nx, nz) {
  let c = 9;
  for (let e = 1.5; e <= 6 && c > 3; e += 1.5) c = Math.min(c, cls(mx + nx * e, mz + nz * e, .6));
  return c;
}

// one building's gas riser as boxes [cx, cy, cz, sx, sy, sz, colour, ux, uz] (y from the ground), or null
//   P: footprint, g: ground at the centre, top: roof, cls(x, z, pad): road class there, inOther(x, z): point inside another building
//   shop: a shop front on this house, so no meters over its window
export function riser(P, g, top, cls, inOther, seed, shop = false) {
  const n = P.length >> 1;
  let s = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2]; cz += P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  const low = h < 5.5; // one storey
  if (area < (low ? 28 : 50) || area > (low ? 250 : 600) || h < LOW || h > 17.5 || hash(seed, 3) >= .7) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 5) * n);
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < (low ? 3.6 : 5)) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    // the wall must face an alley or local street within 6 m and no main road (shop frontage there)
    const c = facing(cls, mx, mz, nx, nz);
    if (c < 4 || c > 6) continue;
    // riser 0.22 m in from one end of the wall; the meter row runs toward the middle
    const fromEnd = hash(seed, 7) < .5, t = fromEnd ? L - .22 : .22, dir = fromEnd ? -1 : 1, rx = xi + ux * t, rz = zi + uz * t;
    if (inOther(rx + nx * .3, rz + nz * .3) || inOther(rx + ux * dir * 1.6 + nx * .3, rz + uz * dir * 1.6 + nz * .3)) continue;
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl, B = [];
    const at = (a, y, o, sx, sy, sz, col) => B.push([rx + ux * dir * a + nx * o, y, rz + uz * dir * a + nz * o, sx, sy, sz, col, ux, uz]);
    // upright pipe: a square turned 45 degrees, so two faces catch different light and it reads as round
    const tube = (a, y, o, d, h, col) => B.push([rx + ux * dir * a + nx * o, y, rz + uz * dir * a + nz * o, d, h, d, col, (ux - uz) * S45, (uz + ux) * S45]);
    const H = Math.max(2.4, (fl - 1) * fh + 2.25);
    tube(0, H / 2, .06, .042, H, 0);                      // riser
    at(0, .05, .14, .055, .055, .2, 0);                   // service elbow out of the ground
    tube(0, .16, .06, .062, .3, 7 + NEAR);                // steel sleeve at the foot
    at(0, .95, .065, .08, .1, .08, 7);                    // ball valve
    at(.05, .97, .115, .13, .022, .016, 2 + NEAR);        // its red lever
    tube(0, H - .012, .06, .056, .075, NEAR);             // elbow at the top
    for (let y = 1.55; y < H - .3; y += 1.9) at(0, y, .035, .1, .026, .07, 7 + NEAR); // saddle clamps
    if (hash(seed, 11) >= GAS_YELLOW) for (let f = 0; f < fl; f++) for (const y of [1.2, 1.27]) tube(0, f * fh + y, .06, .046, .035, 12 + NEAR); // double band
    // meters in a 2 x 2 grid inside the 0.85 m between the wall end and the first window bay (bays are about 3.3 m, windows centred),
    //   rows centred at 1.65 and 1.98 m; a header at 2.32 m feeds each meter through a drop pipe
    const m = shop ? 0 : Math.min(4, Math.max(1, fl - (hash(seed, 9) < .4 ? 1 : 0)));
    if (m) { at(.26, 2.32, .06, .52, .036, .036, 0); at(0, 2.32, .06, .062, .062, .062, NEAR); } // header to the meters and its tee
    for (let k = 0; k < m; k++) {
      const a = k & 1 ? .47 : .2, y = k < 2 ? 1.98 : 1.65;
      if (k < 2) at(a - .06, 2.21, .1, .024, .2, .024, 0);  // inlet from the header
      else at(a - .135, 1.98, .06, .024, .68, .024, 0);     // drop beside the upper meter
      at(a + .06, y + .15, .1, .024, .1, .024, 0);          // outlet stub
      at(a, y - .02, .11, .21, .2, .15, 8);                 // meter body
      at(a, y + .095, .11, .17, .035, .11, 7 + NEAR);       // narrower steel neck with the two unions
      at(a, y + .03, .189, .13, .05, .012, 3);              // counter window
      at(a, y + .03, .197, .085, .02, .004, 5 + NEAR);      // digits
    }
    // a branch into the wall at each upper floor, just under the slab of the floor above
    for (let f = 1; f < fl; f++) {
      const y = f * fh + 2.25;
      at(.35, y, .06, .7, .036, .036, 0); at(.68, y, .03, .036, .036, .06, NEAR);
      at(.68, y, .006, .09, .09, .012, 7 + NEAR);           // collar where it enters the wall
      if (f < fl - 1) tube(0, y, .06, .056, .065, NEAR);    // tee
    }
    return B;
  }
  return null;
}

// paint of a house's gas pipe: 0 to 2 faded yellows, 3 to 5 painted like the wall
const gasTone = sd => { const r = hash(sd, 11); return r < GAS_YELLOW ? Math.floor(r / GAS_YELLOW * 3) : 3 + Math.floor((r - GAS_YELLOW) / (1 - GAS_YELLOW) * 3); };

// The boxes of a tile in one list: per building its centre, the number of boxes, two paint numbers and nine numbers a box. A tile has up to 7,000 boxes,
// which as arrays in arrays took about 2 MB around Gangnam Station.
export function packBoxes(rows) {
  const out = new Float32Array(rows.reduce((n, r) => n + 5 + r[2].length * 9, 0));
  let o = 0;
  for (const [cx, cz, B, sd = 0] of rows) {
    out[o] = cx; out[o + 1] = cz; out[o + 2] = B.length; out[o + 3] = gasTone(sd); out[o + 4] = Math.floor(hash(sd, 24) * 4); o += 5;
    for (const b of B) for (let i = 0; i < 9; i++) out[o++] = b[i];
  }
  return out;
}

// rain downpipe and air conditioner outdoor units on the same kind of wall (villa or small house facing an alley): one downpipe by a
//   wall end (85 %), and on each upper floor a 40 % chance of an outdoor unit hung on a steel bracket at floor level (below the windows)
//   with its refrigerant pipe into the wall. Their boxes come last in the list, eight a unit (AC); B.units says where each hangs and, with a
//   shop on the house, where else on this wall it could go, nearest first: placeUnits() moves it when a shop sign hangs there.
//   Boxes as riser(): [x, y above ground, z, sx, sy, sz, colour, ux, uz]; avoid: [[x, z]] riser spots
//   shop: a shop front on this house, so no meter cabinet there
// one outdoor unit: [along, up from the foot of the casing, out, sx, sy, sz, colour]
const AC = [
  [0, .3, .34, .78, .55, .28, 5],                                                       // casing
  [.1, .3, .485, .42, .42, .012, 3],                                                    // fan grille
  ...[-.3, .3].flatMap(a => [[a, -.02, .25, .04, .04, .5, 1], [a, .12, .02, .04, .3, .04, 1]]), // bracket arms and wall plates
  [-.44, .45, .2, .04, .04, .3, 4],                                                     // pipes out of the side back to the wall
  [-.62, .45, .05, .36, .05, .05, 4],                                                   // along the wall into the sleeve
];
export const AC_BOXES = AC.length;
const MOVE = 7; // m, the furthest a unit goes from its first place, the way along the wall plus the way up or down
// The units of a street round its shop signs. units: B.units of wallKit() with y as a world height, in a fixed order. signs: wallSigns().
//   u.low: upper edge of the shop front on this wall (its board is painted, so signs does not know it). A unit hangs above it.
//   taken: [x, y, z] of units of other layers. Returns [unit, along, up] for those that hang; a unit without a free place is left out.
export function placeUnits(units, signs, taken = []) {
  const out = [], grid = new Map(), cell = (x, z) => Math.floor(x / 2) * 65536 + Math.floor(z / 2);
  const hang = (x, y, z) => { const k = cell(x, z), c = grid.get(k); if (c) c.push([x, y, z]); else grid.set(k, [[x, y, z]]); };
  const busy = (x, y, z) => { for (let i = -2; i <= 2; i += 2) for (let j = -2; j <= 2; j += 2) for (const q of grid.get(cell(x + i, z + j)) || []) if (Math.abs(q[1] - y) < .85 && Math.hypot(q[0] - x, q[2] - z) < 1) return true; return false; };
  for (const q of taken) hang(...q);
  const late = [], put = (u, m) => { hang(u.x + u.ux * m[0], u.y + m[1], u.z + u.uz * m[0]); out.push([u, m[0], m[1]]); };
  // those that can stay do; then the others look for what is left
  for (const home of [true, false]) for (const u of home ? units : late) {
    // casing and pipe reach from .8 m before to .4 m past the middle; a little air above and below, so the board stays readable from the street
    const ok = (a, h) => { const x = u.x + u.ux * a, z = u.z + u.uz * a, y = u.y + h; return !(y < u.low + .1) && !busy(x, y, z) && !signs.hit(x - u.ux * .2, z - u.uz * .2, u.nx, u.nz, y - .25, y + .85, .65); };
    const m = home ? ok(0, 0) && [0, 0] : u.moves.find(m => ok(m[0], m[1]));
    if (m) put(u, m); else if (home) late.push(u);
  }
  return out;
}
export function wallKit(P, top, g, cls, inOther, seed, avoid = [], shop = false) {
  const n = P.length >> 1;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  const low = h < 5.5;
  if (area < (low ? 28 : 40) || area > (low ? 250 : 900) || h < LOW || h > 20) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 25) * n), B = [], units = B.units = [];
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < (low ? 3.2 : 4)) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    const c = facing(cls, mx, mz, nx, nz);
    if (c < 4 || c > 6) continue;
    const at = (t, y, o, sx, sy, sz, col) => B.push([xi + ux * t + nx * o, y, zi + uz * t + nz * o, sx, sy, sz, col, ux, uz]);
    const tube = (t, y, o, d, h, col) => B.push([xi + ux * t + nx * o, y, zi + uz * t + nz * o, d, h, d, col, (ux - uz) * S45, (uz + ux) * S45]);
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl;
    // communication cables strapped along the wall just under a slab (three in four walls), from corner to corner
    const cf = shop ? 2 : 1, cy = cf * fh - .1, cables = cf < fl && hash(seed, 26) < .75;
    const near = t => avoid.some(([x, z]) => Math.hypot(xi + ux * t - x, zi + uz * t - z) < 1.1);
    // downpipe: the wall end without the gas riser and with no neighbour against it
    if (hash(seed, 21) < .85) {
      for (const t of hash(seed, 22) < .5 ? [.14, L - .14] : [L - .14, .14]) {
        if (near(t) || inOther(xi + ux * t + nx * .3, zi + uz * t + nz * .3)) continue;
        tube(t, (h - .4) / 2 + .1, .075, .066, h - .6, 6);         // pipe
        at(t, h - .27, .105, .2, .13, .19, 6);                     // hopper head under the parapet
        at(t, h - .38, .085, .125, .1, .125, 6 + NEAR);            // its narrower neck
        at(t, h - .2, .11, .23, .025, .215, 6 + NEAR);             // and rim
        at(t, .12, .14, .09, .09, .2, 6);                          // shoe turning out at the foot
        tube(t, .2, .075, .08, .1, 6 + NEAR);                      // elbow into the shoe
        for (let y = 1.75; y < h - .7; y += 3) {
          tube(t, y, .075, .08, .09, 6 + NEAR);                    // pipe socket
          at(t, y - .1, .045, .135, .028, .09, 7 + NEAR);          // clamp on the wall
        }
        // narrow cabinet with two electricity meters between the pipe and the first window, conduit up to the cables
        const e = t < L / 2 ? t + .29 : t - .29;
        if (!shop && L > (low ? 3.6 : 5) && hash(seed, 27) < .7) {
          const up = low ? h - .3 : cy; // on a one storey house the service drop comes in under the roof edge
          at(e, 1.8, .06, .22, .56, .12, 10);
          for (const y of [1.67, 1.93]) {
            at(e, y + .03, .121, .12, .1, .006, 11 + NEAR);        // meter window
            at(e, y + .045, .125, .075, .028, .004, 3 + NEAR);     // its counter
          }
          at(e, 1.8, .121, .2, .008, .006, 3 + NEAR);              // gap between the two doors
          tube(e, (2.08 + up) / 2, .03, .022, up - 2.08, 10);      // conduit
        }
        avoid.push([xi + ux * t, zi + uz * t]);
        break;
      }
    }
    // one storey: the boiler flue and the kitchen vent come out of this wall (both estimates), in the clear strip between
    // a wall end and the first window, above the meters
    if (low) for (const [k, p, a] of [[33, .7, .62], [34, .6, .59]]) {
      const x = (k === 33) === hash(seed, 35) < .5 ? a : L - a, y = Math.min(2.62, h - .4);
      if (hash(seed, k) >= p || inOther(xi + ux * x + nx * .6, zi + uz * x + nz * .6)) continue;
      if (k === 33) {
        at(x, y, .19, .085, .085, .38, 7); at(x, y, .4, .13, .13, .07, 7); // steel flue and its wind cap
        at(x, y, .008, .17, .17, .016, 7 + NEAR);                          // collar
      } else { at(x, y, .06, .24, .2, .12, 7); at(x, y - .105, .075, .2, .012, .1, 3 + NEAR); } // hood, open below
    }
    if (cables) {
      at(L / 2, cy, .024, L - .3, .034, .036, 9);
      at(L / 2, cy - .055, .016, L - .3, .016, .018, 9 + NEAR); // a thinner later line below
      for (let t = .8, k = 0; t < L - .5 && k < 6; t += 1.9, k++) at(t, cy - .02, .026, .02, .095, .046, 7 + NEAR); // straps
      at(L * (.3 + .4 * hash(seed, 29)), cy, .05, .3, .085, .08, 9 + NEAR); // splice closure
    }
    for (let f = 1; f < fl; f++) {
      if (hash(seed, 30 + f) >= .4) continue;
      const t = L * (.25 + .5 * hash(seed, 40 + f));
      if (t < .7 || t > L - .7 || near(t) || inOther(xi + ux * t + nx * .5, zi + uz * t + nz * .5)) continue;
      const y = f * fh + .1, x = xi + ux * t, z = zi + uz * t, moves = [];
      for (const [a, h, o, ...size] of AC) at(t + a, y + h, o, ...size);
      if (shop) {
        const pipes = avoid.slice(0, avoid.length - units.length), clear = a => !pipes.some(([px, pz]) => Math.hypot(xi + ux * a - px, zi + uz * a - pz) < 1.1) && !inOther(xi + ux * a + nx * .5, zi + uz * a + nz * .5);
        for (let k = Math.ceil((.85 - t) / .5); t + k * .5 <= L - .7; k++) if (Math.abs(k) * .5 <= MOVE && clear(t + k * .5)) for (let e = 1; e < fl; e++) if (e !== f || k) moves.push([k * .5, (e - f) * fh]);
        const far = m => Math.abs(m[0]) + Math.abs(m[1]) + (m[1] < 0 ? .01 : 0);
        moves.sort((a, b) => far(a) - far(b));
        while (moves.length && far(moves[moves.length - 1]) > MOVE) moves.pop();
      }
      units.push({ x, y, z, ux, uz, nx, nz, moves, edge: i });
      avoid.push([xi + ux * t, zi + uz * t]);
    }
    break;
  }
  return B.length ? B : null;
}

// What the blank side walls of ordinary houses carry. chunk-worker.js leaves the windows off a wall that has a neighbour 2 or 4 m in
//   front of both its quarter points; this finds the same walls, skips gaps too narrow to look into, and returns boxes as riser() does,
//   with the outward side always local +z. up: the ground floor is an open parking bay, so nothing hangs there.
//   near(x, z): inside another building of the same chunk, all the worker knows of; inOther also sees the chunks next to it.
export function sideKit(P, h, near, inOther, seed, avoid = [], up = false) {
  const n = P.length >> 1, out = [];
  if (h < 2.9 || h > 20) return out;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1, fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < 3) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, rnd = k => hash(seed + i * 131, k);
    const hit = (t, o) => inOther(xi + ux * t + nx * o, zi + uz * t + nz * o);
    const blank = o => [.25, .75].every(a => near(xi + dx * a + nx * o, zi + dz * a + nz * o));
    if (!(blank(2) || blank(4)) || [.4, 1].some(o => hit(L * .25, o) && hit(L * .75, o))) continue;
    // o: how far the front stands off the wall
    const at = (t, y, o, sx, sy, sz, col) => out.push([xi + ux * t + nx * (o - sz / 2), y, zi + uz * t + nz * (o - sz / 2), sx, sy, sz, col + NEAR, -sg * ux, -sg * uz]);
    const clear = (t, w) => t > w + .75 && t < L - w - .75 && !hit(t, .5) && !avoid.some(([x, z]) => Math.hypot(xi + ux * t - x, zi + uz * t - z) < 1 + w);
    const spot = (k, w) => { for (let q = 0; q < 4; q++) { const t = L * (.15 + .7 * hash(seed + i * 131 + q * 977, k)); if (clear(t, w)) return t; } return -1; };
    const f0 = up ? 1 : 0;
    let t0 = -9;
    if (rnd(80) < .66 && f0 < fl) {
      // wet rooms sit above each other, so their windows do too
      const kitchen = rnd(81) < .35, w = kitchen ? .92 + .2 * rnd(82) : .54 + .14 * rnd(82), ht = kitchen ? .62 + .1 * rnd(83) : .5 + .14 * rnd(83), metal = rnd(84) < .7 ? 13 : 14, t = spot(85, w / 2);
      if (t > 0) {
        t0 = t;
        let low = 0;
        for (let f = f0; f < fl; f++) {
          const y = f * fh + (kitchen ? 1.62 : 1.78);
          if (y + ht / 2 > h - .3 || fl > 1 && rnd(90 + f) < .1) continue;
          at(t, y, .075, w, ht, .1317, metal); low ||= y;
        }
        const b = low + ht / 2 - .1;
        if (low && rnd(86) < .34) at(t + (rnd(87) < .5 ? -1 : 1) * (w / 2 + .07), (h - .04 + b) / 2, .016, .016, h - .04 - b, .016, 9);
      }
    }
    // one old repair at most, clear of the windows
    const r = rnd(88), t = r < .24 ? spot(89, .55) : -1;
    if (t < 0 || Math.abs(t - t0) < 1.5) continue;
    if (r < .24) { const f = Math.min(fl - 1, Math.max(f0, Math.floor(rnd(97) * fl))), ht = Math.min(1.25, h - f * fh - 1.3); if (ht > .8) at(t, f * fh + .85 + ht / 2, .012, .86 + .3 * rnd(98), ht, .0417, 15); }
  }
  return out;
}

// a mirror spot at one end of an alley way: [x, z, yaw] or null. end/prev: the last two points (end is at the junction)
export function mirrorSpot(end, prev, w, cls, crossAt, free, seed, anchor) {
  const dx = end[0] - prev[0], dz = end[1] - prev[1], L = Math.hypot(dx, dz);
  if (L < 3 || hash(seed, 21) >= .5) return null;
  const ux = dx / L, uz = dz / L, X = crossAt(end[0] + ux * 1.5, end[1] + uz * 1.5, ux, uz);
  if (!X) return null;
  const back = X.w / 2 + .7, side = w / 2 + .35;
  // Real mirrors stand at the corner on the pavement behind the kerb or against a house wall or fence. Where the drawn corner is
  //   open asphalt (kerb returns, a parking lot, a pilotis front) the post stood out where turning cars drive (judge, Nonhyeon and
  //   Mangwon-dong), so with anchor(x, z, ox, oz) the post steps up to 2.4 m out from the alley and 1.6 m back from the street,
  //   nearest first, until it is on pavement or a wall starts behind it (ox, oz: outward). No such spot: no mirror at that corner.
  const steps = anchor ? [[0, 0], [.8, 0], [0, .8], [.8, .8], [1.6, 0], [0, 1.6], [1.6, .8], [.8, 1.6], [2.4, 0], [2.4, .8], [1.6, 1.6], [2.4, 1.6]] : [[0, 0]];
  for (const sd of hash(seed, 22) < .5 ? [1, -1] : [-1, 1]) {
    for (const [more, b] of steps) {
      const o = side + more, k = back + b, x = end[0] - ux * k - uz * o * sd, z = end[1] - uz * k + ux * o * sd;
      if (cls(x, z, .15) < 9 || !free(x, z)) continue;
      if (anchor && !anchor(x, z, -uz * sd, ux * sd)) continue;
      // face back up the alley, turned 25 degrees toward the street the driver is about to enter
      return [x, z, Math.atan2(-ux, -uz) + sd * .44];
    }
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

// de-icing boxes along one way that climbs: [[x, z, yaw]] with the back to a wall. grade(x, z, ux, uz) is the slope of the street there.
// A box leaves 3 m of the street clear, stands 8 m or more from the ends of the way, and one way has them GRIT_GAP apart.
export const GRIT_GRADE = .07, GRIT_GAP = 80;
export function saltSpots(P, w, grade, wallAt, free, seed) {
  const out = [];
  let s0 = 0, next = 8 + hash(seed, 81) * 30;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L;
    for (let s = Math.max(next, s0 + (i ? 1 : 8)); s < s0 + L - (i + 2 < P.length ? 1 : 8); s += 6) {
      const cx = ax + ux * (s - s0), cz = az + uz * (s - s0);
      if (Math.abs(grade(cx, cz, ux, uz)) < GRIT_GRADE) continue;
      let hit = null;
      for (const sd of hash(seed + Math.round(s), 82) < .5 ? [1, -1] : [-1, 1]) {
        const nx = -uz * sd, nz = ux * sd, at = (a, d) => [cx + ux * a + nx * d, cz + uz * a + nz * d];
        let dw = -1;
        for (let d = w / 2 - .4; d <= w / 2 + 4; d += .1) if (wallAt(...at(0, d))) { dw = d; break; }
        const c = dw - .45;
        if (dw < 0 || c - .35 + w / 2 < 3 || !wallAt(...at(-.45, dw + .25)) || !wallAt(...at(.45, dw + .25))) continue; // a wall along the whole back
        if ([[0, 0], [-.6, .1], [.6, .1], [-.6, -.35], [.6, -.35]].every(([a, b]) => free(...at(a, c + b)))) { hit = [...at(0, c), Math.atan2(-nx, -nz)]; break; }
      }
      if (hit) { out.push(hit); next = s + GRIT_GAP; s = next - 6; }
    }
    s0 += L;
  }
  return out;
}

// sign atlas: yellow 방범용 CCTV notice on top, a white strip at the bottom for every other part
function signTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = 896; cv.height = 280;
  const x = cv.getContext('2d'), F = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  x.fillStyle = '#fff'; x.fillRect(0, 0, 896, 280);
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
  // de-icing box label (last quarter): blue panel with white lettering
  x.fillStyle = '#17458f'; x.fillRect(672, 0, 224, 252);
  x.fillStyle = '#fff'; x.font = 'bold 72px ' + F; x.fillText('제설함', 784, 78, 204);
  x.font = 'bold 27px ' + F; x.fillText('염화칼슘, 모래', 784, 146, 200);
  x.font = '20px ' + F; x.fillText('눈길에 누구나 쓰세요', 784, 188, 204);
  x.fillText('쓰레기를 넣지 마세요', 784, 218, 204);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
import { boxPool } from './box-pool.js';
import { onPlaza } from './red-road-line.js';
import { underArcade } from '../markets/namdaemun-line.js';
import { signsRev, wallSigns } from './wall-signs.js';
import { onNursery } from './nursery-places.js';
import { createHouseWalls } from './house-walls.js';
import { roadModel, roadLevels } from '../app-ext/road-models.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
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

// The face of a convex mirror (aGlow -1 in road-models.js). It used to be a flat grey disc that caught rust and dust like painted
// steel, so it read as a slab of concrete. Now each pixel follows its reflected ray down a plain alley around the mirror: road and
// kerb below, house fronts with windows on both sides, open sky (the colour of the haze, bluer overhead) between them, lit windows after dark. No extra pass,
// draw or texture. The alley in the mirror is a stand-in (6.4 m wide, fronts 7 to 12 m high, estimate), not the real one behind you.
const MIRROR_VERTEX = `{
  vec3 face = vec3(0., 0., 1.);
#ifdef USE_BATCHING
  face = mat3(batchingMatrix) * face;
#endif
#ifdef USE_INSTANCING
  face = mat3(instanceMatrix) * face;
#endif
  vMirror = vec4(normalize(face), aGlow < -.5 ? 1. : 0.);
}`;
const MIRROR = `{
  vec3 eye = normalize(vViewPosition), seen = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
  float across = dot(seen.xz, vec2(vMirror.z, -vMirror.x)), along = dot(seen.xz, vMirror.xz);
  float t = 3.2 / max(abs(across), .02), high = 2.3 + seen.y * t, far = along * t, house = floor(far / 9.) + (across > 0. ? 40. : 0.);
  vec2 dice = fract(sin(vec2(house * 12.99, house * 78.23)) * 43758.5453);
  float roof = 7. + 5. * dice.x;
  // windows, 1.8 m apart on 3 m floors; averaged where they get finer than a pixel
  vec2 grid = vec2(far / 1.8, high / 3.), pixel = fwidth(grid), cell = abs(fract(grid) - .5);
  float sharp = 1. - smoothstep(.25, .7, max(pixel.x, pixel.y));
  float pane = mix(.3, (1. - smoothstep(.3 - pixel.x, .3 + pixel.x, cell.x)) * (1. - smoothstep(.26 - pixel.y, .26 + pixel.y, cell.y)), sharp);
  float lamp = step(.62, fract(sin(dot(floor(grid) + house, vec2(41.3, 289.1))) * 9631.7));
  vec3 front = mix(mix(vec3(.2, .085, .055), vec3(.42, .38, .31), step(.4, dice.y)), vec3(.25, .26, .27), step(.75, dice.y));
  vec3 scene = mix(front, vec3(.035, .05, .06), pane * .85);
  // the road: where the ray comes down, with a lighter strip of paving along each side
  float down = 2.3 / max(-seen.y, .02), side = abs(across) * down;
  scene = mix(scene, mix(vec3(.075, .075, .078), vec3(.24, .23, .21), smoothstep(2.3, 2.45, side)), step(high, 0.));
  float sky = max(step(roof, high), smoothstep(45., 90., abs(far)) * step(0., high)), on = vMirror.w > .5 ? 1. : 0.;
  vec3 haze = vec3(.55, .62, .7);
#ifdef USE_FOG
  haze = fogColor;
#endif
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(scene, vec3(.02), sky), on);
  metalnessFactor *= 1. - on;
  roughnessFactor = mix(roughnessFactor, .3, on);
  totalEmissiveRadiance += on * haze * mix(scene * 1.3, mix(vec3(.92), vec3(.5, .68, .95), smoothstep(.1, .9, seen.y)), sky);
  totalEmissiveRadiance += vec3(1., .78, .5) * (on * (1. - sky) * step(0., high) * pane * lamp * uNight * .55);
}
`;

// Hands the collider only what came or went. Taking boxes out goes through its whole list (11,000 boxes in a city).
export function swapExtra(owner, old, now) {
  const had = new Set(old), has = new Set(now), gone = old.filter(b => !has.has(b)), fresh = now.filter(b => !had.has(b));
  if (gone.length) owner.removeExtra(gone);
  if (fresh.length) owner.addExtra(fresh);
}
// Both meshes looked up here hang on the scene itself, so there is no need to go through every object of the city.
const child = (scene, name) => scene.children?.find(o => o.name === name) || null;

export function createAlleyLife({ THREE }, scene) {
  const G = () => globalThis.__game, tiles = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color(), m4 = new THREE.Matrix4();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  // 0 and 6 are replaced per house by GAS and RAIN
  const COL = [null, [.6, .62, .6], [.42, .05, .035], [.03, .033, .036], [.78, .79, .76], [.92, .92, .9], null, [.3, .31, .32], [.4, .4, .36], [.028, .028, .031], [.27, .275, .26], [.15, .16, .165], [.62, .38, .03], [.56, .57, .56], [.1, .075, .055], [.2, .193, .178]];
  const GAS = [[.46, .25, .018], [.38, .22, .03], [.52, .31, .04], [.38, .34, .26], [.24, .24, .23], [.12, .078, .056]];
  const RAIN = [[.24, .25, .25], [.44, .43, .38], [.33, .35, .36], [.095, .072, .058]];
  let pipes = null, mirrors = null, levels = null, lamp = null, key = '', dead = 0, colls = [], owner = null, raf = 0, waiting = false, ready = false, sheet = null, shape = null;
  // traditional market points (hero markets and the Overture list): no clothing bins in market alleys
  const markets = Promise.all(['data/seoul-markets.json', 'data/market-gates-seoul.json'].map(f => fetch(new URL(f, document.baseURI)).then(r => r.json()).catch(() => null))).then(([a, b]) => {
    const o = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, xz = (la, lo) => [(lo - o.lon) * o.kx, -(la - o.lat) * o.kz];
    return [...(Array.isArray(a) ? a : []).map(q => xz(q.c[0], q.c[1])), ...(b?.m || []).map(q => xz(q[1], q[2]))];
  });
  const night = { value: 0 }, PM = new Float32Array(MAXB * 16), PC = new Float32Array(MAXB * 3);
  const chunkKey = (tx, tz) => tx + ',' + tz;
  // per chunk: risers (box lists) and mirror spots, computed once in small steps (a dense chunk holds 1,500 buildings).
  // Each step is well under a millisecond: pump() can only stop between two of them.
  function* compute(tx, tz, MK, SH, PK) {
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt;
    const own = coll.byChunk.get(chunkKey(tx, tz)), BG = new Map();
    // Nothing is asked further than 90 m from the chunk and its own buildings: the streets and houses beyond stay out of the tables.
    const area = [tx * 500, tz * 500, tx * 500 + 500, tz * 500 + 500];
    for (const q of own) if (isBldg(q)) { area[0] = Math.min(area[0], q.x0); area[1] = Math.min(area[1], q.z0); area[2] = Math.max(area[2], q.x1); area[3] = Math.max(area[3], q.z1); }
    for (let i = 0; i < 4; i++) area[i] += i < 2 ? -90 : 90;
    const [X0, Z0, X1, Z1] = area.map(v => Math.floor(v / 20));
    const cls = segGrid((a, b) => st.roadsOfChunk(a, b), tx, tz, area);
    yield;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const q of coll.byChunk.get(chunkKey(tx + a, tz + b)) || []) {
        if (!isBldg(q)) continue;
        for (let x = Math.max(X0, Math.floor(q.x0 / 20)); x <= Math.min(X1, Math.floor(q.x1 / 20)); x++)
          for (let z = Math.max(Z0, Math.floor(q.z0 / 20)); z <= Math.min(Z1, Math.floor(q.z1 / 20)); z++) {
            const k = x * 4099 + z, here = BG.get(k);
            if (here) here.push(q); else BG.set(k, [q]);
          }
      }
      yield;
    }
    const mine = new Set(own);
    const inB = (x, z, self, home) => {
      for (const q of BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && q !== self && (!home || mine.has(q)) && pip(x, z, q.pts)) return true;
      return false;
    };
    // shops by 20 m cell: is one inside this box, and does it pass the test?
    const SG = new Map();
    for (const q of SH) { const k = Math.floor(q[0] / 20) * 4099 + Math.floor(q[1] / 20), here = SG.get(k); if (here) here.push(q); else SG.set(k, [q]); }
    const shopIn = (x0, z0, x1, z1, test) => {
      for (let x = Math.floor(x0 / 20); x <= Math.floor(x1 / 20); x++) for (let z = Math.floor(z0 / 20); z <= Math.floor(z1 / 20); z++)
        for (const q of SG.get(x * 4099 + z) || []) if (q[0] > x0 && q[0] < x1 && q[1] > z0 && q[1] < z1 && (!test || test(q))) return true;
      return false;
    };
    yield;
    const R0 = [], S0 = [], U0 = [];
    let work = 0;
    for (const b of own) {
      if (++work % 4 === 0) yield;
      if (!isBldg(b)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, gy = H(cx, cz);
      if (!(gy > -1e4)) continue;
      const sd = Math.round(cx * 4) * 7919 + Math.round(cz * 4);
      const shop = shopIn(b.x0 - 1.5, b.z0 - 1.5, b.x1 + 1.5, b.z1 + 1.5), B = riser(b.pts, gy, b.top, cls, (x, z) => inB(x, z, b), sd, shop), taken = B ? [[B[0][0], B[0][2]]] : [];
      if (B && !onNursery(B[0][0], B[0][2])) { const y0 = Math.min(H(B[0][0], B[0][2]), gy); for (const q of B) q[1] += y0; R0.push([cx, cz, B, sd]); }
      const K = wallKit(b.pts, b.top, gy, cls, (x, z) => inB(x, z, b), sd, taken, shop);
      if (K && !onNursery(K[0][0], K[0][2])) { const y0 = Math.min(H(K[0][0], K[0][2]), gy); for (const q of K) q[1] += y0;
        if (K.units.length) { K.length -= K.units.length * AC_BOXES; for (const u of K.units) { u.y += y0; u.cx = cx; u.cz = cz; u.shop = shop; u.low = b.tops?.[u.edge]; U0.push(u); } }
        if (K.length) R0.push([cx, cz, K, sd]);
      }
      // only plain houses have such walls (k 2), and on a slope nothing may sink into the uphill ground
      if (b.k === 2 && !b.gw) for (const q of sideKit(b.pts, b.top - gy, (x, z) => inB(x, z, b, true), (x, z) => inB(x, z, b), sd, taken, !!b.pil)) { q[1] += gy; if (q[1] - q[4] / 2 > H(q[0], q[2]) + .35 && !onNursery(q[0], q[2], .4)) S0.push(q); }
    }
    yield;
    // alley mouths: ends of class 4 and 5 ways that meet another street (class 3 to 5) at a real angle
    const ways = st.roadsOfChunk(tx, tz) || [];
    const M0 = [], crossAt = cls.crossUpTo(5), crossAt6 = cls.crossUpTo(6);
    // The drawn carriageway can be wider than the road data (lanes moved onto the survey), so a post placed from the data width
    //   could stand on asphalt (judge, Mangwon-dong junction): also keep it off drawn road that has no pavement under it.
    const onRoad = (x, z) => coll.kindAt?.(x, z) === 1 && !(coll.sidewalkAt?.(x, z, 2) > -1e8);
    const free = (x, z) => !underArcade(x, z) && !inB(x, z, null) && !coll.hits?.({ x, z }, .3) && !onRoad(x, z);
    const dense = (x, z) => { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of BG.get((Math.floor(x / 20) + a) * 4099 + Math.floor(z / 20) + b) || []) if (Math.abs((q.x0 + q.x1) / 2 - x) < 30 && Math.abs((q.z0 + q.z1) / 2 - z) < 30 && ++n >= 8) return true; return false; };
    const C0 = [];
    for (const w of ways) {
      if (++work % 4 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 4 || w.c === 5) || w.pts.length < 2) continue;
      const P = w.pts, n = P.length;
      for (const [e, p] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
        if (e[0] < tx * 500 || e[0] >= tx * 500 + 500 || e[1] < tz * 500 || e[1] >= tz * 500 + 500) continue;
        const s = mirrorSpot(e, p, w.w || 4, cls, crossAt, free, Math.round(e[0] * 4) * 7919 + Math.round(e[1] * 4), (x, z, ox, oz) => {
          const paved = coll.sidewalkAt?.(x, z, 2) > -1e8 && coll.kindAt?.(x, z) !== 1;
          return paved || [.6, 1.2].some(d => inB(x + ox * d, z + oz * d, null) || coll.hits?.({ x: x + ox * d, z: z + oz * d }, .1));
        });
        if (s && !onPlaza(s[0], s[1]) && !M0.some(q => (q[0] - s[0]) ** 2 + (q[1] - s[1]) ** 2 < 36)) M0.push(s);
      }
    }
    // CCTV poles at the ends of class 5 and 6 alleys (one per junction: none within 25 m of another, 3 m of a mirror)
    for (const w of ways) {
      if (++work % 4 === 0) yield;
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
    const nearShop = (x, z) => shopIn(x - 12, z - 12, x + 12, z + 12, q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 144) || MK.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 14400);
    // kerbside parked cars (public/data/parking, scripts/bake-alley-parking.mjs, class 5 alleys since 2026-12-19): a bin or a 주차금지 cone
    //   never stands where a baked car parks (the car body, 4.6 x 1.8 m, plus .3 m)
    const onCar = (x, z) => PK.some(([cx, cz, fx, fz]) => { const dx = x - cx, dz = z - cz; return dx * dx + dz * dz < 9 && Math.abs(dx * fx + dz * fz) < 2.6 && Math.abs(dz * fx - dx * fz) < 1.2; });
    const B0 = [], K0 = [], wallAt = (x, z) => inB(x, z, null), freeB = (x, z) => !inB(x, z, null) && !coll.hits?.({ x, z }, .3) && !nearShop(x, z) && !onCar(x, z);
    for (const w of ways) {
      if (++work % 4 === 0) yield;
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
      if (++work % 4 === 0) yield;
      if (w.bridge || w.ys || !(w.c === 5 || w.c === 6) || (w.w || 4) > 7 || w.pts.length < 2) continue;
      const p0 = w.pts[0];
      for (const q of keepSpots(w.pts, w.w || 4, wallAt, freeB, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (q[0] < tx * 500 || q[0] >= tx * 500 + 500 || q[1] < tz * 500 || q[1] >= tz * 500 + 500) continue;
        if (dense(q[0], q[1]) && !B0.some(b => (b[0] - q[0]) ** 2 + (b[1] - q[1]) ** 2 < 9)) K0.push(q);
      }
    }
    // de-icing boxes on the streets that climb, none within GRIT_GAP of another
    const T0 = [], grade = (x, z, ux, uz) => (H(x + ux * 12, z + uz * 12) - H(x - ux * 12, z - uz * 12)) / 24;
    const near = (Q, x, z, d) => Q.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < d * d);
    // on the pavement where the street has one, on the edge of the street only where it has none
    const footway = (x, z) => coll.sidewalkAt?.(x, z, 2) > -1e8 && coll.kindAt?.(x, z) !== 1;
    const aside = (x, z) => freeB(x, z) && !(onRoad(x, z) && [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => footway(x + a, z + b)));
    for (const w of ways) {
      if (++work % 4 === 0) yield;
      if (w.bridge || w.ys || !(w.c >= 3 && w.c <= 5) || w.pts.length < 2) continue;
      const p0 = w.pts[0];
      for (const q of saltSpots(w.pts, w.w || 4, grade, wallAt, aside, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (q[0] < tx * 500 || q[0] >= tx * 500 + 500 || q[1] < tz * 500 || q[1] >= tz * 500 + 500) continue;
        if (!near(T0, q[0], q[1], GRIT_GAP) && !near(B0, q[0], q[1], 3) && !near(C0, q[0], q[1], 2) && !near(M0, q[0], q[1], 2)) T0.push(q);
      }
    }
    for (let i = K0.length; i--;) if (near(T0, K0[i][0], K0[i][1], 2)) K0.splice(i, 1);
    return { boxes: packBoxes(R0), units: U0, sides: S0, mirrors: M0, cameras: C0, bins: B0, markers: K0, grit: T0 };
  }
  function clearPosts() {
    if (colls.length) owner.removeExtra(colls);
    colls = [];
    owner = null;
  }
  function draw(px, pz) {
    const g = G(), H = g.heightAt;
    if (owner !== g.streamer.collider) clearPosts();
    owner = g.streamer.collider;
    const posts = [];
    // A post keeps its box from one drawing to the next.
    const solid = (q, top, kind, x0, z0, x1, z1, pts = [x0, z0, x1, z0, x1, z1, x0, z1]) => { if (q.solid?.top !== top) q.solid = { pts: Float32Array.from(pts), x0, z0, x1, z1, top, [kind]: 1 }; posts.push(q.solid); };
    // stair towers, canopies and shop fronts drawn round the player
    let doors = null;
    const entrances = () => {
      const out = [];
      for (const o of scene.children) if (o.isInstancedMesh && /stair-(tower|entry)|villa-|canopy|lobby|vestibule|shop-front/.test(o.name)) for (let i = 0, a = o.instanceMatrix.array; i < o.count; i++) if (Math.abs(a[i * 16 + 12] - px) < RM + 9 && Math.abs(a[i * 16 + 14] - pz) < RM + 9) out.push([a[i * 16 + 12], a[i * 16 + 14]]);
      return out;
    };
    // a footprint of half sizes a, b turned with its prop: [x0, z0, x1, z1, corners]
    const turned = (x, z, yaw, a, b) => {
      const ca = Math.cos(yaw), sa = Math.sin(yaw), pts = [[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(([p, q]) => [x + p * ca + q * sa, z - p * sa + q * ca]);
      const X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1);
      return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), pts];
    };
    if (!pipes) {
      pipes = boxPool(THREE, scene);
      // mirrors and CCTV poles share one mesh (one draw call): instance colour r picks the part, other parts collapse to a point
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .2, map: sheet ||= signTexture(THREE) });
      mat.onBeforeCompile = sh => {
        sh.uniforms.uNight = night;
        sh.vertexShader = 'attribute float aPart;\nattribute float aGlow;\nvarying float vGlow;\nvarying vec4 vMirror;\n' + sh.vertexShader
          .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = aGlow > 2.5 ? mix(mix(vec3(.88, .6, .04), vec3(.86, .28, .04), instanceColor.g), vec3(.2, .3, .26), instanceColor.b) : aGlow > 1.5 ? mix(mix(vec3(.08, .33, .16), vec3(.07, .2, .5), instanceColor.g), vec3(.62, .45, .08), instanceColor.b) : color.rgb;\n#endif\nvGlow = aGlow > 2.5 ? -2. : aGlow > 1.5 ? 0. : aGlow;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (abs(aPart - instanceColor.r * 2.) > .5) transformed = vec3(0.);\n#endif\n' + MIRROR_VERTEX);
        sh.fragmentShader = 'uniform float uNight;\nvarying float vGlow;\nvarying vec4 vMirror;\n' + sh.fragmentShader
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .12, .08) * max(vGlow, 0.) * uNight * 1.6;\n' + MIRROR);
      };
      mat.customProgramCacheKey = () => 'alley-props-v6';
      mirrors = new THREE.InstancedMesh(shape ||= roadModel(THREE, 'alley'), mat, MAXM); mirrors.name = 'alley-mirrors'; mirrors.frustumCulled = false;
      mirrors.setColorAt(0, col.setRGB(0, 0, 0));
      levels = roadLevels(THREE, scene, mirrors, 'alley', true);
    }
    // street trees, lamps and bus shelters follow the player: a mirror post never stands in one
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.1]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, .6]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 4]);
    // phones on the low tier draw the wall pieces only within 100 m (they are small; 12 triangles each)
    const RR = forceLow || g.mobile?.lowSpecActive ? 100 : R, rn = RR < R ? RN_LOW : RN;
    const gates = scene.userData.houseGates?.all || []; // house-gates.js
    const near = [], put = (Q, q) => {
      const x = Q[q], y = Q[q + 1], z = Q[q + 2], sx = Q[q + 3], sy = Q[q + 4], sz = Q[q + 5], c = Q[q + 6] % NEAR, ux = Q[q + 7], uz = Q[q + 8];
      // local x along the wall, z out of it (basis kept right handed so faces stay outward)
      Z.set(-uz, 0, ux); X.crossVectors(Y, Z);
      m4.makeBasis(X, Y, Z).scale(o3.scale.set(sx, sy, sz)).setPosition(x, y, z);
      m4.toArray(PM, n * 16); PC.set(COL[c], n * 3); n++;
    };
    let n = 0, m = 0, nc = 0, nb = 0, nk = 0, ng = 0;
    const st = g.streamer, hung = [], signed = (tx, tz, items) => !st.relief?.tiles || st.relief.tiles.get(chunkKey(tx, tz))?.signMesh || performance.now() - items.at > SIGN_WAIT;
    waiting = false;
    for (let tx = Math.floor((px - RM) / 500); tx <= Math.floor((px + RM) / 500); tx++) for (let tz = Math.floor((pz - RM) / 500); tz <= Math.floor((pz + RM) / 500); tz++) {
      const items = tiles.get(chunkKey(tx, tz))?.items;
      if (!items) continue;
      const Q = items.boxes;
      for (let i = 0; i < Q.length;) {
        const cx = Q[i], cz = Q[i + 1], count = Q[i + 2], end = i + 5 + count * 9;
        COL[0] = GAS[Q[i + 3]]; COL[6] = RAIN[Q[i + 4]];
        let q = i + 5;
        i = end;
        const d2 = (cx - px) ** 2 + (cz - pz) ** 2, close = d2 < rn * rn;
        if (d2 > RR * RR || n + count > MAXB) continue;
        for (; q < end; q += 9) if (Q[q + 6] < NEAR || close) put(Q, q);
      }
      if (items.units.length) {
        // On a house with a shop they wait for the signs of the street, so that nobody sees them move aside.
        const ok = signed(tx, tz, items);
        if (!ok) waiting = true;
        for (const u of items.units) if ((u.cx - px) ** 2 + (u.cz - pz) ** 2 < RR * RR && (ok || !u.shop)) hung.push(u);
      }
      for (const b of items.sides) { const d = (b[0] - px) ** 2 + (b[2] - pz) ** 2; if (d < rn * rn && !gates.some(q => Math.hypot(q.x - b[0], q.z - b[2]) < 1.6 && b[1] - b[4] / 2 < q.y + 2.7)) near.push([d, b]); }
      for (const q of items.mirrors) {
        const [x, z, yaw] = q;
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM || globalThis.__marketFloor?.(x, z, 0) || avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(0, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix);
        const h = .1;
        solid(q, y + 2.7, 'amirror', x - h, z - h, x + h, z + h);
      }
      for (const q of items.cameras) {
        const [x, z, yaw] = q;
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM || avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(.5, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix); nc++;
        const h = .12;
        solid(q, y + 5.3, 'acctv', x - h, z - h, x + h, z + h);
      }
      for (const q of items.bins) {
        const [x, z, yaw, cg, cb] = q;
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(1, cg, cb)); mirrors.setMatrixAt(m++, o3.matrix); nb++;
        solid(q, y + 1.75, 'abin', ...turned(x, z, yaw, .48, .41));
      }
      for (const q of items.grit) {
        const [x, z, yaw] = q;
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM) continue;
        if (!signed(tx, tz, items)) { waiting = true; continue; }
        const y = owner.surfaceAt ? owner.surfaceAt(x, z, H(x, z) + .7, .2) : H(x, z);
        // never before a door or a shop: below a name board there is a shop window
        if (gates.some(q => Math.hypot(q.x - x, q.z - z) < 2) || (doors ||= entrances()).some(([a, b]) => Math.hypot(a - x, b - z) < 2.6) || wallSigns(st).hit(x - Math.sin(yaw) * .4, z - Math.cos(yaw) * .4, Math.sin(yaw), Math.cos(yaw), y + 1, y + 5, .5)) continue;
        const t = hash(Math.floor(x / 4000), Math.floor(z / 4000)); // one colour a neighbourhood
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(3, t > .55 && t < .8 ? 1 : 0, t >= .8 ? 1 : 0)); mirrors.setMatrixAt(m++, o3.matrix); ng++;
        solid(q, y + .8, 'agrit', ...turned(x, z, yaw, .5, .33));
      }
      for (const q of items.markers) {
        const [x, z, yaw, part] = q;
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || m >= MAXM) continue;
        const y = H(x, z);
        o3.position.set(x, y - .02, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setColorAt(m, col.setRGB(part / 2, 0, 0)); mirrors.setMatrixAt(m++, o3.matrix); nk++;
        const h = part === 5 ? .37 : .2;
        solid(q, y + (part === 4 ? 1.15 : .75), 'akeep', x - h, z - h, x + h, z + h);
      }
    }
    // outdoor units, clear of the shop signs and of the units of props/wall-units.js
    const taken = [], W = child(scene, 'wall-units'), A = W?.instanceMatrix?.array;
    for (let i = 0; hung.length && i < (W?.count || 0) * 16; i += 16) if (A[i] * A[i + 10] - A[i + 2] * A[i + 8] > 0) taken.push([A[i + 12], A[i + 13] + .1, A[i + 14]]); // mirrored ones are window bars
    const units = hung.length ? placeUnits(hung, wallSigns(st), taken) : [];
    let moved = 0;
    for (const [u, a, h] of units) {
      if (n + AC_BOXES > MAXB) break;
      if (a || h) moved++;
      for (const [b, y, o, ...size] of AC) put([u.x + u.ux * (a + b) + u.nx * o, u.y + h + y, u.z + u.uz * (a + b) + u.nz * o, ...size, u.ux, u.uz], 0);
    }
    near.sort((a, b) => a[0] - b[0]);
    const ns = Math.min(near.length, SIDES, MAXB - n);
    for (let i = 0; i < ns; i++) put(near[i][1], 0);
    swapExtra(owner, colls, posts);
    colls = posts;
    pipes.set('alley-life', PM, PC, n);
    scene.userData.alleyLife = { boxes: n, units: units.length, moved, dropped: hung.length - units.length, sides: ns, sidesNear: near.length, mirrors: m - nc - nb - nk - ng, grit: ng, cctv: nc, bins: nb, keep: nk };
    for (const [mesh, c] of [[mirrors, m]]) {
      mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, one draw call less when it is all behind the camera)
      if (c) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
      if (c && !mesh.parent) scene.add(mesh); else if (!c && mesh.parent) mesh.removeFromParent();
    }
  }
  function wake() {
    if (!dead && !raf) raf = nextTurn(pump);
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
    if (dead || globalThis.__koopRush) return; // the timer below wakes it again
    const g = G(), P = g?.st?.pos, st = g?.streamer;
    if (!P || !st?.roadsOfChunk || !st.collider?.byChunk || !g.heightAt) return;
    lamp ||= child(scene, 'streetlight-pools');
    night.value = lamp?.material?.uniforms?.uGlow?.value || 0;
    const x0 = Math.floor((P.x - RM) / 500), x1 = Math.floor((P.x + RM) / 500);
    const z0 = Math.floor((P.z - RM) / 500), z1 = Math.floor((P.z + RM) / 500);
    const next = [Math.round(P.x / 40), Math.round(P.z / 40), st.committedCount >> 3, scene.userData.houseGates?.all.length, signsRev(st), child(scene, 'wall-units')?.count > 0, waiting && Math.floor(performance.now() / 5000), x0, x1, z0, z1].join(',');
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
    // One thing a frame: the sheet, the shape, a drawing or a slice of layout.
    if (ready && !pipes && !(sheet && shape)) {
      if (sheet) shape = roadModel(THREE, 'alley'); else sheet = signTexture(THREE);
      return wake();
    }
    // Drop old posts before probing candidate corners for the replacement.
    if (ready || changed && pipes) {
      ready = false;
      draw(P.x, P.z);
      for (const tile of tiles.values()) if (tile.job) return wake();
      return;
    }
    const end = performance.now() + 3;
    for (const tile of tiles.values()) while (tile.job) {
      const step = tile.job.next();
      if (step.done) {
        tile.items = step.value;
        tile.items.at = performance.now();
        tile.job = null;
        ready = true;
      }
      if (ready || performance.now() >= end) return wake();
    }
  }
  const walls = createHouseWalls({ THREE }, scene); // brickwork, coping and piers of the walls round houses
  const tick = setInterval(() => { walls.sync(); wake(); }, 1000);
  return {
    get count() { return dead ? [0, 0] : [pipes?.count || 0, mirrors?.count || 0]; }, // pipes: the shared box pool total
    dispose() {
      if (dead) return;
      dead = 1; clearInterval(tick); dropTurn(raf);
      tiles.clear();
      clearPosts();
      walls.dispose();
      if (pipes) { pipes.clear('alley-life'); pipes.release(); }
      levels?.dispose();
      if (mirrors) {
        mirrors.removeFromParent(); mirrors.dispose();
        mirrors.geometry.dispose(); mirrors.material.dispose();
      }
      shape?.dispose(); sheet?.dispose();
      delete scene.userData.alleyLife;
    },
  };
}

// The footbridge of Seoul Forest (보행가교): from Wind Hill (바람의 언덕) past the sika deer, over the ecological forest with its pond and over the
// riverside expressway down to the Hangang park, 538 m, with the silvergrass of the hill at its head.
//   Place: OpenStreetMap (ODbL, read 2026-12) ways 64981293 and 64981217: footway, bridge, wooden surface, 2 m wide, no bicycles, viewpoint at the river end.
//   Facts: it leads from Wind Hill, the highest spot of the park with its silvergrass, through the air to the Hangang park, and the eco forest is seen
//   from above (parks.seoul.go.kr); deer below, open 05:30 to 21:30 (thetravelnews.co.kr, balpumnews.com, 2026). Two night pictures on Wikimedia
//   Commons ("Trails in Seoul1", "Trails in Seoul2") were taken from it: it passes high over the lanes and stays clear of every lane below.
//   ESTIMATES: all heights (no survey found; fitted to the ground and to the roads of the game, which has a ramp of the interchange over it),
//   ramps in place of stairs, piers, girder, railings, colours, the boards, and where on the hill the grass stands.
import { hash, tint, mix } from './kit.js';
import { silverSeason } from './silver-field.js';
export const id = 'windhill', R = 170, FINE = 40;
const { hypot, sin, cos, atan2, min, max, round, ceil, floor, PI } = Math;
const WOOD = [.50, .41, .32], STEEL = [.40, .42, .41], RAIL = [.36, .37, .36], CONC = [.60, .59, .56], BOARD = [.20, .29, .22];
/** the way of the bridge, x and z, and the height of its floor: [metres along it, height] */
export const WAY = [[5081.1, 2539.4], [5003.8, 2573.6], [4597.3, 2775.5]];
export const LEVEL = [[0, 19.66], [36, 20.3], [250, 20.3], [330, 24.35], [358, 24.35], [390, 22.7], [424, 19.95], [442, 19.8], [533, 10.45], [538.4, 10.18]];
export const PIERS = [12, 33, 54, 75, 97, 119, 141, 163, 185, 207, 229, 251, 273, 295, 317, 336, 371, 397, 444, 465, 486, 505];
export const HALF = 1.2; // half the width of the floor; 2 m stay clear between the railings
const BEND = hypot(WAY[1][0] - WAY[0][0], WAY[1][1] - WAY[0][1]);
export const LENGTH = BEND + hypot(WAY[2][0] - WAY[1][0], WAY[2][1] - WAY[1][1]);
/** height of the floor s metres from the hill */
export const levelAt = s => { let i = 1; while (i < LEVEL.length - 1 && s > LEVEL[i][0]) i++; const [a, p] = LEVEL[i - 1], [b, q] = LEVEL[i]; return p + (q - p) * max(0, min(1, (s - a) / (b - a))); };
/** place s metres along, v metres to the north side of it: [x, z] */
export const along = (s, v = 0) => { const k = s < BEND ? 0 : 1, a = WAY[k], b = WAY[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, d = s - (k ? BEND : 0); return [a[0] + ux * d - uz * v, a[1] + uz * d + ux * v]; };
/** where x, z is: [metres along, metres to the north side], or null when it is not over the floor */
export function onBridge(x, z, more = 0) { for (const k of [0, 1]) { const a = WAY[k], b = WAY[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, d = (x - a[0]) * ux + (z - a[1]) * uz, v = (z - a[1]) * ux - (x - a[0]) * uz; if (d >= -more && d <= l + more && Math.abs(v) <= HALF + more) return [d + (k ? BEND : 0), v]; } return null; }

// the parts end where the slope changes or the way bends, and are 25 to 50 m long
const CUT = [0, 36, BEND, 124, 165, 208, 250, 290, 330, 358, 390, 424, 442, 488, 533, LENGTH];
const SITES = CUT.slice(1).map((b, i) => { const a = CUT[i], [x, z] = along((a + b) / 2); return { k: 'span' + i, a, b, x, z, r: (b - a) / 2 }; });
/** where the grass of the hill can be listened to: x, z, and the way one looks */
export const SEAT = [5070.2, 2562.5, -1.75];
for (const [i, [x, z]] of [[5073, 2556.5], [5071, 2570]].entries()) SITES.push({ k: 'reed' + i, i, x, z, r: -70, yaw: .16, reed: true });
export const sites = (d, x, z, r) => SITES.filter(s => hypot(s.x - x, s.z - z) - s.r < r);

const box4 = (S, a, b, w, h, col, under = false) => { // beam along +x from a to b [x, y, z], y at its foot
  const [x0, y0, z] = a, [x1, y1] = b, u = w / 2; S.quad([x0, y0 + h, z + u], [x1, y1 + h, z + u], [x1, y1 + h, z - u], [x0, y0 + h, z - u], tint(col, 1.1));
  S.quad([x0, y0, z + u], [x1, y1, z + u], [x1, y1 + h, z + u], [x0, y0 + h, z + u], col); S.quad([x1, y1, z - u], [x0, y0, z - u], [x0, y0 + h, z - u], [x1, y1 + h, z - u], col); if (under) S.quad([x0, y0, z - u], [x1, y1, z - u], [x1, y1, z + u], [x0, y0, z + u], tint(col, .7));
};
const block = (out, P, top) => { if (!out.coll) return; const X = P.map(p => p[0]), Z = P.map(p => p[1]); out.coll.push({ pts: new Float32Array(P.flat()), x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top }); };

function* span(s, env, out) {
  const { a, b } = s, L = b - a, [x0, z0] = along(a + 1e-4), [x1, z1] = along(b - 1e-4), yaw = atan2(-(z1 - z0), x1 - x0), y0 = levelAt(a), y1 = levelAt(b), Y = t => y0 + (y1 - y0) * t / L, F = out.far.at(x0, 0, z0, yaw), N = out.near.at(x0, 0, z0, yaw), h = HALF;
  // floor in bays of planks across, the joints between them close by
  const n = max(1, round(L / 5)); for (let i = 0; i < n; i++) { const p = L * i / n, q = L * (i + 1) / n; F.quad([p, Y(p), h], [q, Y(q), h], [q, Y(q), -h], [p, Y(p), -h], tint(WOOD, .88 + .24 * hash(round(a) + i, 11))); }
  for (let i = 1, m = floor(L / .6); i < m; i++) { const p = L * i / m; N.quad([p - .008, Y(p) + .006, h], [p + .008, Y(p) + .006, h], [p + .008, Y(p) + .006, -h], [p - .008, Y(p) + .006, -h], tint(WOOD, .5)); } yield;
  for (const e of [1, -1]) box4(F, [0, y0 - .2, e * (h + .03)], [L, y1 - .2, 0], .06, .28, tint(WOOD, .72)); // kerb board along the edge
  F.quad([0, y0 - .62, .72], [L, y1 - .62, .72], [L, y1 - .18, .72], [0, y0 - .18, .72], STEEL).quad([L, y1 - .62, -.72], [0, y0 - .62, -.72], [0, y0 - .18, -.72], [L, y1 - .18, -.72], STEEL).quad([0, y0 - .62, -.72], [L, y1 - .62, -.72], [L, y1 - .62, .72], [0, y0 - .62, .72], tint(STEEL, .7)); // box girder
  F.quad([0, y0 - .2, -h], [L, y1 - .2, -h], [L, y1 - .2, h], [0, y0 - .2, h], tint(WOOD, .5));
  yield; // railing: flat hand rail, posts and five bars
  const m = max(1, round(L / 2)); for (const e of [1, -1]) {
    const v = e * (h - .03); box4(F, [0, y0 + 1.14, v], [L, y1 + 1.14, 0], .09, .05, tint(WOOD, 1.05), true); for (const g of [.24, .42, .6, .78, .96]) for (const o of [1, -1]) { const A = [0, y0 + g, v], B = [L, y1 + g, v], C = [L, y1 + g + .025, v], D = [0, y0 + g + .025, v]; o > 0 ? N.quad(A, B, C, D, RAIL) : N.quad(B, A, D, C, RAIL); }
    for (let i = 0; i <= m; i++) { const p = L * i / m; if (i < m || b === LENGTH) (i % 4 ? N : F).bar([p + (i ? 0 : .04), Y(p), v], [p + (i ? 0 : .04), Y(p) + 1.15, v], .032, .032, 3, RAIL); } yield;
  }
  out.path(x0, z0, 0, yaw, Array.from({ length: ceil(L / 2) + 1 }, (_, i, A) => { const t = L * i / ceil(L / 2); return [t, Y(t)]; }), h, 1.18);
  for (const p of PIERS) if (p >= a && p < b) { // round concrete pier with a steel cross beam
    const [x, z] = along(p), g = min(env.H(x + .5, z), env.H(x - .5, z), env.H(x, z + .5), env.H(x, z - .5)), y = levelAt(p) - .62; if (y - g < .8) continue;
    out.far.at(x, 0, z, yaw).bar([0, g - .5, 0], [0, y - .22, 0], .34, .32, 8, tint(CONC, .92 + .12 * hash(p, 5))); out.far.box(0, y - .24, 0, .34, .24, 1.9, tint(STEEL, .92), { bottom: true }); out.near.at(x, 0, z, yaw).box(0, g - .4, 0, 1.1, .52, 1.1, tint(CONC, .85)); out.solid(x, z, .36, y - .1); yield;
  }
  // where the floor comes down to the ground: a low wall of stone closes the space nobody can stand in
  let from = null; for (let t = 0; t <= L + .01; t += L / ceil(L / 1.5)) {
    const [x, z] = along(min(LENGTH, a + t)), low = Y(t) - env.H(x, z) < 1.9; if (low && from !== null) { const [xa, za] = along(a + from), g = min(env.H(x, z), env.H(xa, za)) - .5; out.far.at(x0, 0, z0, yaw); for (const e of [1, -1]) { const v = e * (h - .14), A = [from, g, v], B = [t, g, v], C = [t, Y(t) - .15, v], D = [from, Y(from) - .15, v]; e > 0 ? out.far.quad(A, B, C, D, tint(CONC, .86)) : out.far.quad(B, A, D, C, tint(CONC, .86)); } const w = h - .14, P = [along(a + from, -w), along(a + t, -w), along(a + t, w), along(a + from, w)]; block(out, P, min(Y(from), Y(t)) - .25); yield; }
    from = low ? t : null;
  }
  if (!a || b === LENGTH) { // board beside the way on
    const [x, z] = along(a ? LENGTH + 1.2 : -1.2, a ? 2.3 : -2.3), g = env.H(x, z), w = yaw + (a ? PI / 2 : -PI / 2), nx = sin(w), nz = cos(w), f = out.far.at(x, g, z, w); for (const e of [-.62, .62]) f.box(e, -.3, 0, .08, 2.2, .08, RAIL); f.box(0, .95, 0, 1.4, .9, .07, BOARD, { bottom: true });
    const T = (t, y, hh, hw) => out.text(t, x + nx * .05, z + nz * .05, nx, nz, hw, g + y, hh, [.94, .94, .9]); T(a ? '서울숲 보행가교' : '바람의 언덕', 1.52, .2, .6); T(a ? '바람의 언덕 방향' : '한강공원 방향', 1.26, .13, .55); T('05:30 - 21:30', 1.03, .12, .5); out.solid(x, z, .4, g + 1.9);
  }
}

const month = () => { const d = new Date(Date.now() + 324e5); return floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5); };
const VIEW = [sin(SEAT[2] + PI + .45), cos(SEAT[2] + PI + .45)]; // from the seat to the eye of the player: no grass in between
function* reeds(s, env, out) { // silvergrass in tussocks: narrow leaves that hang over, stems with slim plumes above them
  const sea = silverSeason(month()), leaf = mix([.62, .53, .37], [.38, .46, .2], sea.green), hair = mix([.80, .75, .64], [.74, .62, .56], sea.green), c = cos(s.yaw), q = sin(s.yaw); let n = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
    const u = (i - 1) * 2.1 + (hash(i, j, s.i) - .5) * 1.9, v = (j - 3) * 1.75 + (hash(j, i, s.i + 9) - .5) * 1.6, x = s.x + c * u + q * v, z = s.z - q * u + c * v, ax = x - SEAT[0], az = z - SEAT[1], t = max(0, min(6, ax * VIEW[0] + az * VIEW[1])); if (hypot(ax - VIEW[0] * t, az - VIEW[1] * t) < 1.7 || onBridge(x, z, 1.2) || !env.free(x, z, .4)) continue;
    const y = env.H(x, z), S = out.far, H = sea.h * (1.5 + .5 * hash(i, j, 3)), lit = .8 + .34 * hash(j, i, 4), U = [[0, 1, 0], [0, 1, 0], [0, 1, 0]]; S.at(x, y - .06, z).mark(1, 0, H * 1.1);
    for (let k = 0; k < 9; k++) { const a = k * 2.4 + hash(i, j, k), o = .04 + .2 * hash(k, j, 8), h = H * (.45 + .42 * hash(k, i, j)); S.blade(sin(a) * o, 0, cos(a) * o, h, .055 + .03 * hash(k, 6), a + (k % 3 - 1) * .7, h * (.2 + .4 * hash(j, k, i)), tint(leaf, lit * (.66 + .5 * hash(k, j, i)))); }
    if (sea.h > .3) for (let k = 0; k < 3; k++) { // a stem, and its plume that hangs over to the side of the wind
      const a = 1.2 + (hash(i, k, j + 20) - .5) * 2.6, h = H * (.98 + .24 * hash(k, i, j + 7)), px = sin(a), pz = cos(a), w = .025, l = h * .13; S.blade((k - 1) * .09, 0, .05 * k, h, .02, a, l, tint(leaf, lit * .95)); if (sea.plume < .05) continue;
      const X = (k - 1) * .09 + px * l, Z = .05 * k + pz * l, col = tint(hair, lit * (.62 + .5 * sea.plume)), A = [X - px * .03, h - .26, Z - pz * .03], B = [X + px * .07 + pz * w, h - .02, Z + pz * .07 - px * w], C = [X + px * .07 - pz * w, h - .02, Z + pz * .07 + px * w], T = [X + px * .24, h + .06, Z + pz * .24]; S.tri(A, B, C, col, U).tri(B, A, C, col, U).tri(C, B, T, col, U).tri(B, C, T, col, U);
    }
    S.mark(); if (++n % 5 === 0) yield;
  }
}
export function* build(s, env, out) { yield* s.reed ? reeds(s, env, out) : span(s, env, out); }

// Six, eight and four sided stone work of Buddhist monuments: prisms, relief plates on their faces, and roof stones with raised corners.
// Shared by the stupas and the stone lanterns. Face 0 looks to +z, faces count counter clockwise seen from above; r is always the
// distance to a corner. Everything is drawn in the current frame of a sculpt() of public/nature/kit.js.
import { tint } from '../../nature/kit.js';
import { turned, worn } from '../stone.js';
const { PI, abs, cos, max, sin } = Math;

/** Distance from the axis to the middle of a face when the corners are r away. */
export const flatOf = (sides, r) => r * cos(PI / sides);

/** Width of one face. */
export const faceOf = (sides, r) => 2 * r * sin(PI / sides);

/** Stack of straight or sloping rings [[r, y], ...] with a closed top. */
export function stack(S, sides, rings, col) {
  const [, top] = rings[rings.length - 1];
  return turned(S, [...rings, [0, top]], sides, col, { flat: true, twist: PI / sides });
}

/** Straight prism from y up to y + h. */
export const prism = (S, sides, r, y, h, col) => stack(S, sides, [[r, y], [r, y + h]], col);

/** The plane of face i at distance d from the axis: (u to the right seen from outside, height, out of the face) to a point. */
export function facePlane(sides, i, d) {
  const a = i / sides * 2 * PI, s = sin(a), c = cos(a);
  return (u, y, out = 0) => [c * u + s * (d + out), y, -s * u + c * (d + out)];
}

/** Raised plate with a convex outline [[u, y], ...], counter clockwise seen from outside. rim false leaves out its thin edge. */
export function plate(S, plane, outline, out, col, rim = true) {
  const P = outline.map(([u, y]) => plane(u, y, out)), n = P.length;
  for (let i = 1; i < n - 1; i++) S.tri(P[0], P[i], P[i + 1], col);
  if (!rim) return S;
  const Q = outline.map(([u, y]) => plane(u, y, 0)), edge = tint(col, .85);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.quad(Q[i], Q[j], P[j], P[i], edge); }
  return S;
}

/** Outline of a rectangle with its foot at y, centred on u. */
export const rect = (u, y, w, h) => [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]];

/**
 * Roof stone. y: underside, r: corner of the eave, inner: corner of the flat top, h: height over the eave, lip: thickness of the eave,
 * lift: how far the corners rise, neck: corner of the body below, div: pieces per side, ridge: width of the hip ridges (0: none),
 * curl: height of the flower or dragon head on the corners. Returns the height of the top.
 */
export function roofStone(S, { sides = 8, y, r, inner = r * .3, h, lip = .07, lift = .08, neck = r * .5, div = 4, ridge = .07, curl = 0, col, seed = 1 }) {
  const step = 2 * PI / sides, m = sides * div, top = y + lip + h;
  const corner = k => [sin((k - .5) * step), cos((k - .5) * step)];
  const ring = (radius, height, rise, flare = 0) => Array.from({ length: m }, (_, i) => {
    const k = Math.floor(i / div), t = i % div / div, a = corner(k), b = corner(k + 1), bend = abs(2 * t - 1) ** 3, q = radius * (1 + flare * bend);
    return [(a[0] + (b[0] - a[0]) * t) * q, height + rise * bend, (a[1] + (b[1] - a[1]) * t) * q];
  });
  const low = ring(r * .96, y, lift * .8, .03), eave = ring(r, y + lip, lift, .03), waist = ring(r * .56 + inner * .3, y + lip + h * .4, lift * .2), crown = ring(inner, top, 0), throat = ring(neck, y, 0);
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, c = worn(col, seed, Math.floor(i / div));
    S.quad(throat[i], throat[j], low[j], low[i], tint(c, .8));
    S.quad(low[i], low[j], eave[j], eave[i], tint(c, .95));
    S.quad(eave[i], eave[j], waist[j], waist[i], c);
    S.quad(waist[i], waist[j], crown[j], crown[i], tint(c, 1.04));
    S.tri([0, top, 0], crown[i], crown[j], c);
  }
  for (let k = 0; ridge && k < sides; k++) hipRidge(S, corner(k), [eave[k * div], waist[k * div], crown[k * div]], ridge, curl, tint(col, .93));
  return top;
}

// A hip ridge: a three sided roll from the corner of the eave up to the crown, with a raised end.
function hipRidge(S, [dx, dz], path, w, curl, col) {
  const side = (p, e) => [p[0] + e * dz * w / 2, p[1] - w * .5, p[2] - e * dx * w / 2], up = path.map(p => [p[0], p[1] + w * .75, p[2]]);
  for (let i = 0; i + 1 < path.length; i++) {
    S.quad(side(path[i], 1), side(path[i + 1], 1), up[i + 1], up[i], col);
    S.quad(side(path[i + 1], -1), side(path[i], -1), up[i], up[i + 1], col);
  }
  const a = side(path[0], 1), b = side(path[0], -1);
  S.tri(b, a, up[0], col);
  if (!curl) return;
  const tip = [path[0][0] + dx * w * .5, path[0][1] + curl, path[0][2] + dz * w * .5], back = [path[0][0] - dx * w * 1.6, path[0][1] + w * .7, path[0][2] - dz * w * 1.6];
  S.tri(b, a, tip, col); S.tri(a, back, tip, col); S.tri(back, b, tip, col);
}

/** Finial of a roof: a bud on a neck, with rings and a small canopy when rich. Returns its top. */
export function finial(S, y, r, col, { rich = false, sides = 8 } = {}) {
  let v = y - .02;
  prism(S, sides, r, v, r * .55, tint(col, .97)); v += r * .55;
  if (rich) {
    turned(S, [[r * .5, v], [r * .95, v + r * .5], [r * .5, v + r * .6]], sides, col); v += r * .6;
    for (let i = 0; i < 2; i++) { turned(S, [[r * .4, v], [r * .75, v + r * .2], [r * .4, v + r * .4]], sides, tint(col, .94)); v += r * .4; }
    turned(S, [[r * .4, v], [r * .98, v + r * .22], [r * .3, v + r * .6]], sides, col); v += r * .6;
  }
  turned(S, [[r * .42, v], [r * .72, v + r * .5], [r * .55, v + r * .95], [r * .14, v + r * 1.3], [0, v + r * 1.55]], sides, col);
  return v + r * 1.55;
}

/** Round body from a profile [[r, y], ...] going up, shaded smoothly along its height as well as round it. */
export function round(S, profile, sides, col) {
  const last = profile.length - 1, lean = profile.map((_, k) => {
    const [r0, y0] = profile[max(0, k - 1)], [r1, y1] = profile[k < last ? k + 1 : last], l = Math.hypot(y1 - y0, r0 - r1) || 1;
    return [(y1 - y0) / l, (r0 - r1) / l];
  });
  const at = (k, i) => { const a = i / sides * 2 * PI, [r, y] = profile[k]; return [sin(a) * r, y, cos(a) * r]; };
  const normal = (k, i) => { const a = i / sides * 2 * PI, [n, up] = lean[k]; return [sin(a) * n, up, cos(a) * n]; };
  for (let k = 0; k < last; k++) for (let i = 0; i < sides; i++) {
    S.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), col, [normal(k, i), normal(k, i + 1), normal(k + 1, i + 1), normal(k + 1, i)]);
  }
  return S;
}

/** Ground stone and foot: reaches well below the ground so that no slope shows its underside. */
export function groundStone(S, half, y, h, col, sides = 4) {
  return stack(S, sides, [[half / cos(PI / sides), y - max(.6, half * .7)], [half / cos(PI / sides), y + h * .8], [half * .96 / cos(PI / sides), y + h]], col);
}

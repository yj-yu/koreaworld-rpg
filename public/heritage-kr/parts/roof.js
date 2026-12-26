// Korean roofs of few triangles: giwa tile roofs with a gable (matbae), a hip and gable (paljak) or a hip (ujingak), tent roofs over a square,
// a hexagon or an octagon (moim), and a thatched roof. All sit on a wall plan centred on the frame of the sculpt, metres, +y up, +z the front.
//   tiledRoof(far, near, { w, d, y, over, rise, lift, form })   w, d: plan of the walls or posts, y: their top, over: how far the eaves reach out
//   tentRoof(far, near, { r, sides, twist, y, over, rise, lift }) r: radius to the corner posts
//   thatchRoof(far, { w, d, y, over, rise })
// Each returns the height of its highest point. `far` gets the body, `near` (may be null) the tile rows and the rafters.
// Typical, not measured: a slope that is steeper at the ridge, eaves that rise to the corners, ridges that rise to their ends.
import { tint } from '../../nature/kit.js';
import { turned } from '../stone.js';
const { PI, abs, cos, max, min, round, sin } = Math;

export const TILE = [.29, .3, .32], RAFTER = [.42, .24, .16], STRAW = [.66, .55, .35];
const ROW = [.42, .43, .45], MORTAR = [.5, .5, .49], SOFFIT = [.66, .55, .42], RED = [.45, .2, .14], GABLE = [.6, .52, .43];
const DROP = .15; // the eaves hang this much lower than the wall top for each metre they reach out
const LIP = .16; // thickness of the edge: tile ends over a wooden board

// A roof is a list of faces. A face has p(u, t): u -1..1 from its left to its right corner seen from outside, t 0 at the eaves to 1 at the ridge,
// inner(u): the point of the wall top under it, ts: its rows from the eaves up, cols: how many strips.
const curve = t => .6 * t + .4 * t * t;
const bulge = t => 1 - (1 - t) ** 1.7;
const spread = n => Array.from({ length: n + 1 }, (_, i) => i / n * 2 - 1);
const add = (p, y) => [p[0], p[1] + y, p[2]];
const same = (a, b) => abs(a[0] - b[0]) + abs(a[2] - b[2]) < 1e-6;

/** The upper side of the roof, in strips of slightly different grey. */
function skin(S, face, col) {
  const us = spread(face.cols);
  for (let k = 0; k + 1 < face.ts.length; k++) for (let i = 0; i < face.cols; i++) {
    const [t0, t1] = [face.ts[k], face.ts[k + 1]], c = tint(col, i % 2 ? 1.06 : .96);
    const a = face.p(us[i], t0), b = face.p(us[i + 1], t0), e = face.p(us[i + 1], t1), f = face.p(us[i], t1);
    if (same(e, f)) S.tri(a, b, e, c); else S.quad(a, b, e, f, c);
  }
}

/** Edge and underside: from the eaves back to the top of the wall, closed over the room by the ceiling. */
function eaves(S, faces, lip, col, wood, soffit) {
  const rim = [];
  for (const face of faces) {
    const us = spread(face.cols);
    for (let i = 0; i < face.cols; i++) {
      const a = face.p(us[i], 0), b = face.p(us[i + 1], 0), m = -lip * .5;
      S.quad(add(a, m), add(b, m), b, a, tint(col, 1.25));
      S.quad(add(a, -lip), add(b, -lip), add(b, m), add(a, m), wood);
      S.quad(add(b, -lip), add(a, -lip), face.inner(us[i]), face.inner(us[i + 1]), soffit);
    }
    rim.push(face.inner(-1));
  }
  for (let i = 1; i + 1 < rim.length; i++) S.tri(rim[0], rim[i + 1], rim[i], tint(soffit, .8));
}

/** Rafters: dark strips on the underside, about .4 m apart. */
function rafters(S, face, lip) {
  const a = face.p(-1, 0), b = face.p(1, 0), n = max(3, round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .42)), half = .28 / n;
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n * 2 - 1, low = v => add(face.p(v, 0), -lip - .025), high = v => add(face.inner(v), -.025);
    S.quad(low(u + half), low(u - half), high(u - half), high(u + half), RAFTER);
  }
}

/** A ridge of stacked tiles along points that lie on the roof; it goes `deep` metres into it. */
export function crest(S, pts, wide, high, col = TILE, top = MORTAR, deep = .16) {
  const edge = pts.map((p, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const x = -(b[2] - a[2]) / l * wide / 2, z = (b[0] - a[0]) / l * wide / 2;
    const at = (k, y) => [p[0] + x * k, p[1] + y, p[2] + z * k];
    return { r: at(1, -deep), l: at(-1, -deep), R: at(.8, high), L: at(-.8, high) };
  });
  for (let i = 0; i + 1 < edge.length; i++) {
    const p = edge[i], q = edge[i + 1];
    S.quad(p.r, q.r, q.R, p.R, col); S.quad(q.l, p.l, p.L, q.L, col); S.quad(p.R, q.R, q.L, p.L, top);
  }
  const p = edge[0], q = edge.at(-1);
  S.quad(p.l, p.r, p.R, p.L, top); S.quad(q.r, q.l, q.L, q.R, top);
}

/** The four or two faces of a roof over a rectangle, and what its ridges need to know. */
function rectangle({ w, d, y, over, rise, lift, form, curveOf = curve, round: soft = 0 }) {
  const W = w / 2 + over, D = d / 2 + over, foot = y - over * DROP, cut = { gable: 0, half: .46, hip: 1 }[form], g = min(cut * D, W - .2);
  const hx = t => cut ? W - g * min(1, t / cut) : W, hz = t => D * (1 - t);
  const up = (u, t) => foot + rise * curveOf(t) + lift * abs(u) ** 3 * (1 - t) ** 2;
  const pull = (u, t) => 1 - soft * abs(u) ** 4 * (1 - t); // rounds the corners of thatch
  const long = form === 'half' ? [0, cut / 2, cut, .75, 1] : [0, .33, .66, 1], short = form === 'half' ? [0, cut / 2, cut] : long;
  const nx = max(6, 2 * round(W * 1.1)), nz = max(4, 2 * round(D * .8)), faces = [];
  for (const s of [1, -1]) {
    faces.push({ ts: long, cols: nx, s, front: true, p: (u, t) => [s * u * hx(t) * pull(u, t), up(u, t), s * hz(t) * pull(u, t)], inner: u => [s * u * (form === 'gable' ? W : w / 2), y, s * d / 2] });
    // a gable roof has no slope at its ends, only the edge
    faces.push({ ts: cut ? short : [], cols: cut ? nz : 2, s, front: false, p: (u, t) => [s * hx(t) * pull(u, t), up(cut ? u : 1, t), -s * u * hz(t) * pull(u, t)], inner: u => [s * (form === 'gable' ? W : w / 2), y, -s * u * d / 2] });
  }
  return { faces, long, cut, W, hx, hz, up, g };
}

/** Straight rows of round tiles down the long faces and, where there are any, the end faces. */
function tileRows(S, R) {
  const { cut, W, g, hx, hz, up } = R, D = hz(0);
  const lines = (half, reach, row, ts) => {
    const n = max(4, round(half * 2 / .44));
    for (let i = 0; i < n; i++) {
      const v = ((i + .5) / n * 2 - 1) * half, end = reach(abs(v));
      for (let k = 0; k + 1 < ts.length && ts[k] < end - .04; k++) for (const s of [1, -1]) {
        const at = (e, t) => row(s, v + e * .055, t);
        const t1 = min(ts[k + 1], end);
        S.quad(at(-1, ts[k]), at(1, ts[k]), at(1, t1), at(-1, t1), ROW);
      }
    }
  };
  lines(W, x => cut && x > W - g ? cut * (W - x) / g : 1, (s, x, t) => [s * x, up(min(1, abs(x) / hx(t)), t) + .045, s * hz(t)], R.long);
  if (cut) lines(D, z => min(cut, 1 - z / D), (s, z, t) => [s * hx(t), up(min(1, abs(z) / max(.01, hz(t))), t) + .045, -s * z], R.faces[1].ts);
}

/** The wall of planks in a gable and the barge boards along its edges. */
function gables(S, R, trim) {
  const { hx, hz, up, cut } = R, ts = R.long.filter(t => t >= cut);
  for (const s of [1, -1]) for (let k = 0; k + 1 < ts.length; k++) {
    const [a, b] = [ts[k], ts[k + 1]], x = s * (hx(a) - .02), out = s * (hx(a) + .03), p = (at, t, e, y = 0) => [at, up(1, t) + y, e * s * hz(t)];
    if (k === 0 && cut) S.quad(p(x, a, 1, -.3), p(x, a, -1, -.3), p(x, a, -1), p(x, a, 1), GABLE); // the end slope sags in its middle
    if (b < 1) S.quad(p(x, a, 1), p(x, a, -1), p(x, b, -1), p(x, b, 1), GABLE); else S.tri(p(x, a, 1), p(x, a, -1), p(x, b, 0), GABLE);
    S.quad(p(out, a, 1, -.2), p(out, b, 1, -.2), p(out, b, 1, .04), p(out, a, 1, .04), trim);
    S.quad(p(out, b, -1, -.2), p(out, a, -1, -.2), p(out, a, -1, .04), p(out, b, -1, .04), trim);
  }
}

/** Main ridge, the ridges down the gables and those along the hips. */
function ridges(S, R, size, tile) {
  const { hx, hz, up, cut } = R, end = hx(1), top = up(0, 1);
  crest(S, [-1, -.6, 0, .6, 1].map(k => [k * (end + .04), top + .16 * size * k * k, 0]), .24 * size, .3 * size, tile, MORTAR, .3);
  for (const s of [1, -1]) for (const e of [1, -1]) {
    if (cut < 1) crest(S, [.97, (cut + 1) / 2, cut || .06].map(t => [s * (hx(t) - .13), up(1, t), e * hz(t)]), .2 * size, .2 * size);
    if (cut) crest(S, [cut * .98, cut / 2, .03].map(t => [s * hx(t), up(1, t), e * hz(t)]), .2 * size, .18 * size);
  }
  return top + .5 * size;
}

/** Tiled roof over a rectangle. form: 'gable' (matbae), 'half' (paljak), 'hip' (ujingak). size scales the ridges of small roofs, trim: colour of the boards at the edge. */
export function tiledRoof(far, near, { w, d, y, over = .9, rise = (d / 2 + over) * .72, lift = .3, form = 'half', size = min(1, .45 + d / 6), tile = TILE, trim = RED }) {
  const R = rectangle({ w, d, y, over, rise, lift, form }), lip = LIP * (.5 + .5 * size);
  for (const f of R.faces) skin(far, f, tile);
  eaves(far, R.faces, lip, tile, trim, SOFFIT);
  if (R.cut < 1) gables(far, R, trim);
  if (near) {
    tileRows(near, R);
    for (const f of R.faces) if (f.front || R.cut) rafters(near, f, lip);
  }
  return ridges(far, R, size, tile);
}

/** Tent roof over a regular plan with a corner post at angle twist from +z; its hips meet under a jar shaped finial. */
export function tentRoof(far, near, { r, sides, twist = -PI / sides, y, over = .8, rise, lift = .25, tile = TILE, trim = RED }) {
  const reach = over / cos(PI / sides), out = r + reach, h = rise ?? out * .72, foot = y - over * DROP;
  const corner = (i, q) => { const a = i / sides * 2 * PI + twist; return [sin(a) * q, cos(a) * q]; };
  const along = (i, u, q, v) => { const a = corner(i, q), b = corner(i + 1, q), k = (u + 1) / 2; return [a[0] + (b[0] - a[0]) * k, v, a[1] + (b[1] - a[1]) * k]; };
  const up = (u, t) => foot + h * curve(t) + lift * abs(u) ** 3 * (1 - t) ** 2, last = .97, cols = sides > 4 ? 4 : 6;
  const faces = Array.from({ length: sides }, (_, i) => ({ ts: [0, .33, .66, last], cols, p: (u, t) => along(i, u, out * (1 - t), up(u, t)), inner: u => along(i, u, r, y) }));
  for (const f of faces) skin(far, f, tile);
  eaves(far, faces, LIP * .85, tile, trim, SOFFIT);
  for (const f of faces) {
    crest(far, [.95, .5, .02].map(t => f.p(-1, t)), .19, .17);
    if (!near) continue;
    rafters(near, f, LIP * .85);
    tentRows(near, f, 2 * out * sin(PI / sides));
  }
  const top = foot + h, k = min(.8, .3 + r * .2);
  turned(far, [[.3 * k, top - .12], [.3 * k, top + .12 * k], [.16 * k, top + .2 * k], [.25 * k, top + .38 * k], [.1 * k, top + .58 * k], [0, top + .85 * k]], 8, tint(tile, 1.15));
  return top + .85 * k;
}

// Tile rows of one face of a tent roof: parallel to the middle of the face, cut off by the hips.
function tentRows(S, face, width) {
  const n = max(3, round(width / .44)), w = .055 / width * 2;
  for (let i = 0; i < n; i++) {
    const v = (i + .5) / n * 2 - 1, end = min(.94, 1 - abs(v));
    for (let k = 0; k + 1 < face.ts.length && face.ts[k] < end - .05; k++) {
      const t0 = face.ts[k], t1 = min(end, face.ts[k + 1]);
      const at = (e, t) => add(face.p(max(-1, min(1, (v + e * w) / (1 - t))), t), .045);
      S.quad(at(-1, t0), at(1, t0), at(1, t1), at(-1, t1), ROW);
    }
  }
}

/** Thatched roof: a soft thick hip with round corners and a braided ridge. */
export function thatchRoof(far, { w, d, y, over = .7, rise = (d / 2 + over) * .75 }) {
  const R = rectangle({ w, d, y, over, rise, lift: 0, form: 'hip', curveOf: bulge, round: .1 });
  for (const f of R.faces) skin(far, f, STRAW);
  eaves(far, R.faces, .26, tint(STRAW, .75), tint(STRAW, .7), SOFFIT);
  const end = R.hx(1) + .1, top = R.up(0, 1);
  crest(far, [[-end, top - .06, 0], [0, top, 0], [end, top - .06, 0]], .42, .13, tint(STRAW, .85), tint(STRAW, 1.1));
  return top + .13;
}

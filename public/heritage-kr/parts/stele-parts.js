// Parts of Korean steles: the turtle that carries them (gwibu), the capital of coiled dragons (isu), the stone roof (gaseok), the slabs.
// Everything stands on the y axis of the frame, or at x, and looks to +z. Metres. Proportions are typical, the carving is only suggested.
import { mix, tint } from '../../nature/kit.js';
import { turned, worn } from '../stone.js';
const { PI, abs, cos, sin } = Math;

/** Plate cut to an outline [[x, y], ...], counter clockwise seen from +z and star shaped about its middle; z0 back, z1 front. */
export function plate(S, L, z0, z1, col, side = tint(col, .9)) {
  const n = L.length, mid = [0, 1].map(k => L.reduce((a, p) => a + p[k], 0) / n);
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[(i + 1) % n];
    S.tri([...mid, z1], [...a, z1], [...b, z1], col);
    S.tri([...mid, z0], [...b, z0], [...a, z0], col);
    S.quad([...a, z1], [...a, z0], [...b, z0], [...b, z1], side);
  }
  return S;
}

const arch = (x, y, w, h, rise, n) => [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [x + cos(a) * w / 2, y + h - rise + sin(a) * rise]; })];

/** Slab with a rounded top, foot at y. */
export const roundSlab = (S, x, y, h, w, thick, col, z = 0) => plate(S, arch(x, y, w, h, w * .32, 8), z - thick / 2, z + thick / 2, col);

/** Slab with a flat top and cut corners, as the anti foreign steles of 1871 have. */
export const cutSlab = (S, x, y, h, w, thick, col) => plate(S, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h - .1], [x + w / 2 - .1, y + h], [x - w / 2 + .1, y + h], [x - w / 2, y + h - .1]], -thick / 2, thick / 2, col);

/** Squared base stone reaching below the ground. */
export const plinth = (S, x, ground, top, w, d, col) => { S.box(x, ground - .4, 0, w, top - ground + .4 - .06, d, col); return S.box(x, top - .06, 0, w, .06, d, tint(col, 1.05), { taper: .92 }); };

/** Turtle base, its shell w wide, on a ground stone whose top is at y. Returns the height of the seat on its back. */
export function turtle(S, near, y, w, col, seed, dragon = true) {
  const l = w * 1.25, h = w * .46, shell = worn(col, seed, 3), skin = worn(col, seed, 4);
  turned(S, [[w * .5, y + .04], [w * .52, y + h * .3], [w * .42, y + h * .68], [w * .2, y + h * .92], [0, y + h]], 10, [tint(shell, .85), shell, shell, tint(shell, 1.05)], { sz: l / w });
  // neck and head: raised with an open mouth on the older ones, low and blunt on the later
  const z = l * .5, up = dragon ? h * 1.05 : h * .55;
  S.bar([0, y + h * .3, z * .8], [0, y + up, z * 1.18], w * .17, w * .12, 7, skin, 1);
  S.box(0, y + up - w * .06, z * 1.27, w * .27, w * .2, w * .36, skin, { taper: .78, bottom: true });
  S.box(0, y + up - w * .02, z * 1.27 + w * .19, w * .2, w * .07, w * .06, tint(skin, .55), { bottom: true });
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) S.box(i * w * .42, y - .05, j * l * .36, w * .22, h * .34, w * .3, skin, { taper: .75, yaw: i * j * .5 });
    near.box(i * w * .1, y + up + w * .08, z * 1.3, w * .06, w * .07, w * .08, tint(skin, .7));
    if (dragon) near.bar([i * w * .1, y + up + w * .12, z * 1.2], [i * w * .16, y + up + w * .22, z * 1.02], w * .035, .01, 4, skin);
  }
  S.box(0, y, -l * .52, w * .12, h * .2, w * .22, skin, { taper: .5 });
  // plates of the shell: rings of short ridges
  for (let i = 0; i < 10; i++) {
    const a = (i + .5) / 10 * 2 * PI, p = (r, v) => [sin(a) * r * w, y + v * h + .015, cos(a) * r * l];
    near.bar(p(.51, .36), p(.42, .69), .018, .018, 3, tint(shell, .72));
    near.bar(p(.42, .69), p(.22, .91), .016, .016, 3, tint(shell, .72));
  }
  const seat = y + h + .08;
  S.box(0, y + h * .55, 0, w * .82, seat - y - h * .55, w * .42, worn(col, seed, 5));
  return seat;
}

/** Capital of dragons coiled round a jewel, foot at y. */
export function dragons(S, near, y, w, thick, col, seed) {
  const h = w * .62, c = worn(col, seed, 7), n = 12, L = [[-w * .46, y], [w * .46, y]];
  for (let i = 0; i <= n; i++) { const a = i / n * PI, k = i % 2 ? .93 : 1.03; L.push([cos(a) * w * .56 * k, y + h * .3 + sin(a) * h * .7 * k]); }
  plate(S, L, -thick * .62, thick * .62, c);
  for (const face of [1, -1]) {
    const z = face * (thick * .62 + .015), dark = tint(c, .8), pale = tint(c, 1.12);
    for (const e of [-1, 1]) for (const r of [.4, .26]) {
      let last = null;
      for (let i = 0; i <= 4; i++) {
        const a = .15 + i / 4 * 1.25, p = [e * cos(a) * w * r * 1.15, y + h * .2 + sin(a) * h * r * 1.65, z];
        if (last) near.bar(last, p, w * .035, w * .035, 4, i % 2 ? pale : c);
        last = p;
      }
    }
    near.rock(0, y + h * .42, z, w * .07, w * .07, w * .05, pale, { rough: 0, sunk: .5, sides: 6, rows: 2, smooth: true });
    near.box(0, y + h * .1, z, w * .3, h * .2, .02, dark);
  }
  return y + h;
}

/** Stone roof: hipped, with raised corners and a ridge. y: underside at the middle. */
export function stoneRoof(S, y, w, d, h, col) {
  const lift = h * .22, lip = h * .22, a = w / 2, b = d / 2, r = a - b * .55, ridge = y + h;
  const rim = [[-a, b, 1], [0, b, 0], [a, b, 1], [a, 0, 0], [a, -b, 1], [0, -b, 0], [-a, -b, 1], [-a, 0, 0]];
  const low = rim.map(([x, z, k]) => [x * .96, y + k * lift, z * .96]), up = rim.map(([x, z, k]) => [x, y + lip + k * lift, z]);
  const L = [-r, ridge, 0], M = [0, ridge, 0], R = [r, ridge, 0], dark = tint(col, .92);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; S.quad(low[i], low[j], up[j], up[i], dark); S.tri([0, y, 0], low[j], low[i], tint(col, .7)); }
  S.quad(up[0], up[1], M, L, col); S.quad(up[1], up[2], R, M, col); S.quad(up[4], up[5], M, R, col); S.quad(up[5], up[6], L, M, col);
  for (const [p, q, e] of [[2, 3, R], [3, 4, R], [6, 7, L], [7, 0, L]]) S.tri(up[p], up[q], e, tint(col, .97));
  S.box(0, ridge - .05, 0, r * 2 + .08, h * .2 + .05, d * .16, tint(col, 1.06));
  for (const e of [-1, 1]) S.box(e * r, ridge, 0, d * .16, h * .34, d * .2, tint(col, 1.06), { taper: .7 });
  return ridge + h * .34;
}

/** Natural standing stone with a flattened face: outline of a rough hand, h high. */
export function roughSlab(S, x, y, h, w, thick, col, wobble) {
  const n = 13, L = [];
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + (i + .5) / n * 2 * PI, k = .9 + .16 * wobble(i);
    const u = cos(a), v = sin(a), box = 1 / Math.max(abs(u), abs(v)) ** .75;
    L.push([x + u * box * k * w / 2, y + h / 2 + v * box * k * h / 2]);
  }
  for (const p of L) if (p[1] < y + h * .3) p[1] = y;
  return plate(S, L, -thick / 2, thick / 2, col, mix(col, tint(col, .75), .7));
}

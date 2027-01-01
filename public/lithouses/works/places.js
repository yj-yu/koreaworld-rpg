// Places of the works: thatched houses by a brook, a tiled house with its courts, a water mill, a stone bridge of three arches, a sailing boat. Real sizes in metres;
// ESTIMATED: every measure, after how such buildings are made in general, except the number of rooms and houses that the table names.
import { dice } from '../../museums/forms.js';
const { cos, max, min, PI, sin } = Math;
const THATCH = [.66, .55, .35], MUD = [.76, .64, .47], WOOD = [.42, .31, .21], PAPER = [.93, .9, .82], STONE = [.57, .55, .51], TILE = [.25, .26, .28], WATER = [.36, .47, .5], PLASTER = [.88, .86, .8];

/** Rounded roof of straw over w x d with its eaves at y */
function thatch(F, y, w, d, rise) {
  const rows = [], n = 7, m = 28;
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = cos(t * PI / 2), ridge = .34 * (w - d);
    rows.push(Array.from({ length: m + 1 }, (_, j) => { const a = -(j % m) / m * 2 * PI, s = sin(a), c = cos(a), q = Math.hypot(s, c) / max(Math.abs(s), Math.abs(c)) * .55 + .45, X = s * q * ((w / 2 - ridge) * k ** .8) + Math.sign(s) * min(1, Math.abs(s) * 3) * ridge, Z = c * q * (d / 2) * k ** .8; return [-X, y + rise * sin(t * PI / 2) + (i ? .02 * dice(j % m, i) : 0), Z]; }));
  }
  const under = rows[0].map(([x, , z]) => [x * .93, y - .02, z * .9]), brim = rows[0].map(([x, , z]) => [x, y - .14, z]);
  F.as('cloth').skin([under, brim, ...rows], (i, j) => THATCH.map(v => v * (.72 + .3 * dice(j % m, i >> 1) + (i > 7 ? .1 : 0))), { ring: true });
  for (let i = 0; i < 5; i++) { const x = (i / 4 - .5) * w * .62; F.tube(Array.from({ length: 9 }, (_, k) => { const t = (k / 8 - .5) * 2, g = Math.asin(min(1, Math.abs(t) ** 1.25)); return [x, y + rise * cos(g) + .03, t * d * .5]; }), .018, [.5, .4, .24], { seg: 3 }); } // ropes of straw
}
const door = (F, x, y, z, w, h) => { F.as('wood').box(x, y, z, w, h, .05, WOOD).as('cloth').box(x, y + .05, z + .012, w - .1, h - .1, .05, PAPER).as('wood'); for (let i = 1; i < 4; i++) F.box(x + (i / 4 - .5) * (w - .1), y + .05, z + .03, .018, h - .1, .03, WOOD); for (let i = 1; i < 7; i++) F.box(x, y + .05 + i / 7 * (h - .1), z + .03, w - .1, .018, .03, WOOD); };

/** bays: [0 room, 1 kitchen, 2 open floor][] */
function cottage(F, x, z, ry, bays) {
  const bay = 2.3, d = 2.7, w = bays.length * bay, h = 2.2, b = .32;
  F.on({ x, z, ry }, () => {
    F.as('stone').box(0, -.5, .1, w + .9, b + .5, d + 1.1, STONE);
    F.as('clay').box(0, b, -d / 2, w, h, .16, MUD).box(-w / 2, b, 0, .16, h, d, MUD).box(w / 2, b, 0, .16, h, d, MUD);
    bays.forEach((kind, i) => {
      const cx = -w / 2 + (i + .5) * bay;
      if (kind < 2) F.as('clay').box(cx, b, d / 2, bay, h, .14, MUD); else F.as('wood').box(cx, b + .3, 0, bay, .1, d, WOOD);
      if (kind === 0) { door(F, cx - .1, b + .42, d / 2 + .05, .8, 1.45); F.as('wood').box(cx, b + .26, d / 2 + .38, bay, .07, .62, [.5, .38, .26]); }
      if (kind === 1) { F.as('wood').box(cx, b, d / 2 + .06, .95, 1.75, .06, WOOD); F.as('stone').box(cx + .75, b, d / 2 + .3, .5, .5, .4, STONE); }
    });
    for (let i = 0; i <= bays.length; i++) F.as('wood').box(-w / 2 + i * bay, b, d / 2 + .02, .16, h, .18, WOOD);
    thatch(F, b + h + .08, w + 1.7, d + 1.9, 1.25);
  });
}
function fence(F, P) { P.slice(1).forEach(([x, z], i) => { const [a, b] = P[i], n = Math.ceil(Math.hypot(x - a, z - b) / .16); for (let k = 0; k < n; k++) { const t = k / n; F.as('cloth').tube([[a + (x - a) * t, -.1, b + (z - b) * t], [a + (x - a) * t + .05 * (dice(k, 1) - .5), 1.15 + .25 * dice(k, i), b + (z - b) * t]], [.03, .008], [.45, .34, .22], { seg: 3, caps: false }); } }); }
const brook = (F, P, w) => F.as('jade').skin([w / 2, -w / 2].map(k => P.map(([x, z]) => [x, .012, z + k])), WATER);

export function hut(F) { cottage(F, 0, -.4, 0, [1, 0, 0]); fence(F, [[-4.6, 3], [-1, 3.4]]); fence(F, [[.6, 3.4], [4.6, 3], [5, -1.5]]); }
export function huts(F) {
  cottage(F, -.9, -2.2, 0, [1, 0, 0]); cottage(F, 4, .8, -PI / 2, [0, 0, 2]);
  fence(F, [[-5.3, -2], [-5.3, 2.6], [-2, 3]]);
  brook(F, Array.from({ length: 13 }, (_, i) => [-6.6 + i * 1.1, 4.9 + .35 * sin(i * .8)]), 1.1);
  for (let i = 0; i < 26; i++) F.as('stone').ball(-6.5 + 13 * dice(i, 1), .05, (i % 2 ? 4.15 : 5.7) + .35 * dice(i, 2), [.22, .14, .18], STONE.map(v => v * (.8 + .3 * dice(i, 3))), { seg: 6, rows: 3 });
}

/** Gabled or hipped roof of tiles over w x d, ridge along x */
function tiled(F, y, w, d, rise) {
  const [a, b, r] = [w / 2 + .6, d / 2 + .7, w / 2 - .3], n = Math.round(a / .16);
  for (const e of [-1, 1]) {
    const at = (x, t) => [e * x, y + rise * t ** 1.18 + .12 * (Math.abs(x) / a) ** 3 * (1 - t), e * b * (1 - t)], rows = [0, .33, .66, 1].map(t => Array.from({ length: 9 }, (_, i) => at((i / 4 - 1) * (a + (r - a) * t * .25), t)));
    F.as('stone').skin(rows, TILE);
    for (let i = -n; i <= n; i += 2) { const x = i / n * a * .97; F.tube([at(x, 0), at(x, .4), at(x, 1)], .05, TILE.map(v => v * 1.15), { seg: 4 }); }
  }
  for (const e of [-1, 1]) F.as('clay').on({ x: e * (w / 2 - .1), ry: e * PI / 2 }, () => F.tri([-d / 2, y, 0], [d / 2, y, 0], [0, y + rise * .92, 0], PLASTER));
  F.as('stone').box(0, y + rise - .05, 0, w + .5, .28, .26, TILE);
}
function wing(F, x, z, ry, n, doors) {
  const w = n * 2.4, d = 2.8, b = .45, h = 2.3;
  F.on({ x, z, ry }, () => {
    F.as('stone').box(0, -.4, 0, w + 1, b + .4, d + 1, STONE).as('clay').box(0, b, 0, w, h, d, PLASTER);
    for (let i = 0; i <= n; i++) F.as('wood').box(-w / 2 + i * 2.4, b, d / 2, .18, h, .16, WOOD);
    F.box(0, b + h - .2, d / 2, w, .2, .2, WOOD).box(0, b + .25, d / 2 + .02, w, .1, .12, WOOD);
    for (let i = 0; i < n; i++) if (doors[i]) door(F, -w / 2 + (i + .5) * 2.4, b + .4, d / 2 + .05, 1.5, 1.6);
    tiled(F, b + h, w, d, 1.25);
  });
}
export function hanok(F) {
  wing(F, 0, -4.4, 0, 5, [1, 1, 1, 1, 0]); wing(F, -4.7, .3, PI / 2, 2, [1, 0]); wing(F, 4.7, .3, -PI / 2, 2, [0, 1]); wing(F, 0, 4.6, 0, 5, [1, 1, 0, 1, 1]);
  for (const [x, z, w, d] of [[0, 8.6, 15, .4], [-7.6, 1.2, .4, 15], [7.6, 1.2, .4, 15]]) F.as('clay').box(x, 0, z, w, 1.3, d, [.7, .6, .47]).as('stone').box(x, 1.3, z, w + .15, .16, d + .25, TILE);
}

/** r: radius of the wheel */
export const WHEEL = { r: 1.45, wide: .8, x: 1.15, y: 1.5, z: 0 };
/** wheel(make): what is drawn inside it turns where the mesh knows how (garden.js) */
export function mill(F, { wheel = f => f() } = {}) {
  const { r, wide, x, y } = WHEEL;
  cottage(F, -1.5, -.2, 0, [1]);
  wheel(() => {
    for (const e of [-1, 1]) for (const [a, t] of [[r, .09], [r * .72, .06]]) F.as('wood').tube(Array.from({ length: 25 }, (_, i) => [x + e * wide / 2, y + a * sin(i / 24 * 2 * PI), a * cos(i / 24 * 2 * PI)]), t / 2, WOOD, { seg: 4, caps: false });
    for (let i = 0; i < 8; i++) F.on({ x, y, rx: i / 8 * 2 * PI }, () => { for (const e of [-1, 1]) F.box(e * wide / 2, 0, 0, .06, r, .09, WOOD); });
    for (let i = 0; i < 24; i++) F.on({ x, y, rx: i / 24 * 2 * PI }, () => F.box(0, r * .74, 0, wide, r * .3, .035, [.38, .29, .2]));
    F.tube([[x - .75, y, 0], [x + .75, y, 0]], .09, WOOD, { seg: 8 });
  });
  for (const e of [-1, 1]) for (const k of [-.45, .45]) F.as('wood').tube([[x + e * .66, -.3, k], [x + e * .66, y, 0]], .06, WOOD, { seg: 5 });
  F.box(x, y + r + .12, -1.75, .5, .05, 3.3, WOOD); for (const e of [-1, 1]) F.box(x + e * .25, y + r + .12, -1.75, .05, .24, 3.3, WOOD); // the trough that brings the water
  for (const e of [-1, 1]) F.tube([[x + e * .3, -.3, -3], [x + e * .22, y + r + .12, -3]], .05, WOOD, { seg: 5 });
  F.as('jade').box(x, y + r + .17, -1.75, .42, .12, 3.3, WATER);
  const fall = [[-.1, y + r + .28], [.18, y + r + .1], [.36, y + r - .35], [.42, y + r - .8]]; F.skin([-.2, .2].map(k => fall.map(([z, h]) => [x + k, h, z])), [.72, .8, .82]).skin([.2, -.2].map(k => fall.map(([z, h]) => [x + k, h, z])), [.72, .8, .82]);
  F.as('stone').box(x, -.3, .1, 1.7, .36, 3.5, STONE).as('jade').box(x, 0, .1, 1.25, .08, 3.1, WATER);
}

export function bridge(F) {
  const L = 13.5, top = x => 3.1 - 1.05 * (x / L) ** 2 * 4, P = [[-L, 0]], arch = [-7.6, 0, 7.6];
  for (const c of arch) { const [r, h] = c ? [2.7, 2.1] : [3, 2.55]; for (let i = 0; i <= 12; i++) { const a = PI - i / 12 * PI; P.push([c + r * cos(a), h * sin(a)]); } }
  P.push([L, 0]); for (let i = 0; i <= 14; i++) { const x = L - i / 14 * 2 * L; P.push([x, max(.25, top(x / 1.35) + (Math.abs(x) > 10 ? -.6 : 0))]); }
  F.as('stone').plate(P, 4, STONE.map(v => v * 1.05));
  for (const c of arch) { const [r, h] = c ? [2.7, 2.1] : [3, 2.55]; for (let i = 0; i < 13; i++) { const a = PI * (i + .5) / 13; for (const e of [-1, 1]) F.on({ x: c + (r + .22) * cos(a), y: (h + .22) * sin(a), z: e * 2.02, rz: a - PI / 2 }, () => F.box(0, -.24, 0, .58, .48, .08, STONE.map(v => v * (.8 + .25 * dice(i, c + 9))))); } }
  F.as('jade').box(0, -.02, 0, 2 * L + 1, .04, 9, WATER);
}

export function boat(F) {
  const n = 12, half = 3.6, rows = [[0, 0], [.55, .02], [.95, .25], [1.1, .85]], side = (e, k) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1, w = 1 - .62 * Math.abs(t) ** 2.6, up = .5 * Math.abs(t) ** 2.4; return [t * half * (1 + .1 * k), rows[k][1] + up, e * rows[k][0] * w]; });
  F.as('wood');
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const [a, b] = [side(e, k), side(e, k + 1)], c = [WOOD, [.5, .37, .25], [.56, .42, .29]][k]; F.skin(e > 0 ? [a, b] : [b, a], c).skin(e > 0 ? [b, a] : [a, b], c); }
  for (const e of [-1, 1]) { const [a, b] = [side(1, 3), side(-1, 3)].map(s => s[e < 0 ? 0 : n]); F.box(a[0], .45, 0, .08, 1, a[2] - b[2], WOOD); }
  for (const x of [-1.9, -.6, .7, 2]) F.box(x, .62, 0, .28, .06, 2, [.5, .37, .25]);
  F.tube([[.35, .1, 0], [.35, 5.6, 0]], [.09, .05], WOOD, { seg: 7 }).tube([[-3.5, 1.5, .1], [-4.4, .1, .35]], [.05, .04], WOOD, { seg: 5 });
  const sail = (u, v) => [.35 + (u - .3) * (2.7 - .5 * v), 1.35 + v * 3.9 + .35 * u * v, .12 + .3 * sin(u * PI) * (1 - .3 * v)], cloth = [.74, .62, .42];
  const grid = Array.from({ length: 9 }, (_, j) => Array.from({ length: 7 }, (_, i) => sail(i / 6, j / 8)));
  F.as('cloth').skin(grid, (j, i) => cloth.map(v => v * (.85 + .2 * dice(i, j)))).skin([...grid].reverse(), cloth);
  for (let j = 0; j <= 8; j++) F.as('wood').tube(grid[j], .022, WOOD, { seg: 4 }); // bamboo across the mat sail
  F.as('jade').box(0, -.01, 0, 10, .02, 5, WATER);
}

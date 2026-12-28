// White plastered timber frames of Korean houses that became chapels: posts on footing stones, rails that follow the bent logs they
// were cut from, openings set between them, and a hip and gable roof of tiles on top.
import { C, roof } from '../../gangwon/wonju-hanok.mjs';
import { lattice } from '../churches-east/parts-hanok.mjs';
import { sash } from '../works/parts-timber.mjs';

const { PI, max, min, round } = Math;
const quad = (f, a, c, y0, y1, z, hex, bucket) => f.poly([[a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z]], hex, bucket);

/** What fills an opening { x, w, y, h } of a wall. kind: 'glass' sliding sashes, 'lattice' papered leaves, 'door' leaves with a boarded foot, 'vent' a dark hole. */
function opening(f, o, wood) {
  const a = o.x - o.w / 2, c = o.x + o.w / 2, e = o.y + o.h, { kind = 'glass', leaves = 2, grid = [2, 2], bar = wood, lit = false } = o;
  if (kind === 'glass') return sash(f, a, c, o.y, e, { leaves, grid, bar, frame: wood, lit, deep: .08, glass: o.glass ?? '#3c474c', panel: o.panel ?? 0 });
  if (kind === 'vent') quad(f, a, c, o.y, e, .02, '#2a241f');
  else lattice(f, a, c, o.y, e, { leaves, cols: grid[0], rows: grid[1], wood: bar, paper: o.paper ?? '#6d5f50', lit, foot: kind === 'door' ? .42 : 0 });
  for (const [p, q, y0, y1] of [[a - .08, a, o.y - .06, e + .08], [c, c + .08, o.y - .06, e + .08], [a, c, e, e + .08], [a, c, o.y - .06, o.y]]) f.box(p, q, y0, y1, 0, .09, wood, { skip: 'nb' });
}

/**
 * One wall seen from outside, x from its left end. xs: posts. bays[i]: openings with x measured from the middle of the bay.
 * rails: heights of the cross timbers, wave: how far they wander, foot: [height, colour] of a rendered strip at the bottom, stone: footings (null for none).
 */
export function whiteWall(f, xs, y0, y1, bays, { wood = '#5a4030', white = '#e9e7df', post = .2, rails = [], wave = .05, foot = null, stone = '#b1aca0', thick = .15 } = {}) {
  quad(f, xs[0], xs.at(-1), y0, y1, 0, white); if (foot) f.box(xs[0], xs.at(-1), y0 - .1, y0 + foot[0], 0, .03, foot[1], { skip: 'nb' });
  for (const x of xs) { f.box(x - post / 2, x + post / 2, y0, y1, 0, .1, wood, { skip: 'nbt' }); if (stone) f.cyl(x, .02, y0 - .12, y0 + .1, post * 1.15, post * .75, 7, stone, { cap: true }); }
  f.box(xs[0] - .05, xs.at(-1) + .05, y1 - .2, y1, 0, .12, wood, { skip: 'n' });
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] + post / 2, c = xs[i + 1] - post / 2, m = (a + c) / 2, list = (bays[i] ?? []).map(o => ({ ...o, x: m + (o.x ?? 0) }));
    for (const y of rails) {
      const S = list.filter(o => y > o.y - .02 && y < o.y + o.h).sort((p, q) => p.x - q.x), runs = []; let from = a;
      for (const o of S) { runs.push([from, o.x - o.w / 2]); from = o.x + o.w / 2; } runs.push([from, c]);
      for (const [p, q] of runs) if (q - p > .12) {
        const n = q - p > 1.2 ? 3 : 1, d = Array.from({ length: n + 1 }, (_, j) => y + (j % n ? (f.rng() - .5) * 2 * wave : (f.rng() - .5) * wave * .6)), h = thick * (.85 + .3 * f.rng());
        for (let j = 0; j < n; j++) { const u = p + (q - p) * j / n, v = p + (q - p) * (j + 1) / n, col = f.v(wood, .06), low = col.map(t => t * .6); f.poly([[u, d[j] - h / 2, .06], [v, d[j + 1] - h / 2, .06], [v, d[j + 1] + h / 2, .06], [u, d[j] + h / 2, .06]], col); f.poly([[u, d[j] - h / 2, 0], [v, d[j + 1] - h / 2, 0], [v, d[j + 1] - h / 2, .06], [u, d[j] - h / 2, .06]], low); f.poly([[u, d[j] + h / 2, .06], [v, d[j + 1] + h / 2, .06], [v, d[j + 1] + h / 2, 0], [u, d[j] + h / 2, 0]], col); }
      }
    }
    for (const o of list) opening(f, o, o.wood ?? wood);
  }
}

/** Four walls round posts at px (along x) and pz (along z). sides: { front, right, back, left }, each a list of bays from left to right seen from outside. */
export function whiteHouse(k, px, pz, y0, y1, sides, look = {}) {
  const [x0, x1, z0, z1] = [px[0], px.at(-1), pz[0], pz.at(-1)], run = (P, from, s) => P.map(p => s * (p - from)).sort((a, b) => a - b);
  const F = { front: [k.at(x0, z1), run(px, x0, 1)], right: [k.at(x1, z1, PI / 2), run(pz, z1, -1)], back: [k.at(x1, z0, PI), run(px, x1, -1)], left: [k.at(x0, z0, -PI / 2), run(pz, z0, 1)] };
  for (const [name, [f, xs]] of Object.entries(F)) if (sides[name] !== null) whiteWall(f, xs, y0, y1, sides[name] ?? [], { ...look, ...(look[name] ?? {}) });
  return Object.fromEntries(Object.entries(F).map(([n, [f]]) => [n, f]));
}

/** Tiled hip and gable roof over walls X, Z (half sizes) that end at `top`, ridge along x. Colours come from C, which each place may tint. */
export function tiledRoof(k, X, Z, top, { over = 1, rise = 2, lift = .3, split = .45, ...o } = {}) {
  const EX = X + over, EZ = Z + over, eave = top + .4 - over * .3, gx = EX - split * EZ - .1;
  k.box(-gx, gx, eave + rise - .15, eave + rise + lift * .5, -.13, .13, C.ridge, { skip: 'bt' }); // courses that carry the bent ridge
  return roof(k, { EX, EZ, eave, rise, plate: top, wallX: X, wallZ: Z, split, lift, pitch: .44, rows: 3, rafters: .55, relief: true, ...o });
}

/** Sets the colours of the roof: wood of the barge boards and rafters, tips, tiles. */
export const tint = ({ wood, tip = '#d8d2c2', tile, tileHi, ridge, gable = wood, soffit = '#d9d3c4' }) => Object.assign(C, { red: wood, redDark: wood, green: wood, greenHi: tip, ochre: tip, timber: wood, timberDark: wood, board: gable, soffit, ...(tile && { tile, tileHi, ridge }) });

/** Low platform of cut or natural stones with a paved top. */
export function platform(k, x0, x1, z0, z1, y, { hex = '#a8a196', top = '#b5afa2', block = .8, deep = 3, rows = 1, faces = 'sew' } = {}) {
  k.box(x0, x1, -deep, y, z0, z1, '#857f74', { skip: 'bt' }); k.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], top);
  const S = { s: [k.at(x0, z1), x1 - x0], e: [k.at(x1, z1, PI / 2), z1 - z0], n: [k.at(x1, z0, PI), x1 - x0], w: [k.at(x0, z0, -PI / 2), z1 - z0] };
  for (const s of faces) { const [f, L] = S[s]; for (let r = 0; r < rows; r++) { const h = max(.2, y + .25) / rows, a = y - h * (r + 1), n = round(L / block); for (let i = 0, u = 0; i < n; i++) { const e = i === n - 1 ? L : min(L, L * (i + 1 + (f.rng() - .5) * .5) / n); f.box(u + .012, e - .012, a, a + h - .015, 0, .05 + f.rng() * .05, hex, { skip: 'nb', amt: .13 }); u = e; } } }
}

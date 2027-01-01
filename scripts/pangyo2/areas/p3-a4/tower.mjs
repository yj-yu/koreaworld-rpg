// One apartment tower of the A-4 block on an L or bar plan. World metres and metres above sea level, like site.mjs.
// Walls are drawn as full-height glass strips crossed by floor bands, so a storey costs a few triangles instead of one quad a window.
import { offset, parapet, fin, GLASS, GLOW } from '../../site.mjs';
import { prism, solar } from '../../facades.mjs';

export const STOREY = 2.9;
const WHITE = 0xe6e5e0, BAND = 0xdad9d3, GREY = 0x8b8e90, DARK = 0x4d5257, STONE = 0x9b958a, PANE = 0x3d5364, LAMP = 0x566a73;
/** Rectangle from two corners, clockwise seen from above. */
export const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Window strips [from, to] of one wall in metres, and the coloured strips between them. */
function plan(e, side) {
  const glass = [], tint = [], doors = [];
  if (side === 'south') { // also a long east wall. One home every 11 m: living room, two bedrooms
    const n = Math.max(1, Math.round(e.len / 11)), w = e.len / n;
    for (let i = 0; i < n; i++) { const s = i * w; glass.push([s + w * .06, s + w * .4], [s + w * .5, s + w * .68], [s + w * .76, s + w * .94]); tint.push([s + w * .41, s + w * .49]); doors.push(s); }
    doors.push(e.len);
  } else if (side === 'north') {
    const n = Math.max(1, Math.round(e.len / 5.5)), w = e.len / n;
    for (let i = 0; i < n; i++) glass.push([(i + .3) * w, (i + .3) * w + 1.7]);
  } else { glass.push([e.len * .5 - .7, e.len * .5 + .7]); tint.push([e.len * .5 + .9, Math.min(e.len - .3, e.len * .5 + 3.4)]); }
  return { glass, tint, doors };
}

/**
 * plan `ring` with collision boxes `parts`, `floors` storeys above `ground`. `accent` colours the strips,
 * `core` is the lift house on the roof, `door` the entrance [x, z] on a north wall.
 */
export function tower(a, { ring, parts, floors, ground: G, accent, core, door, sun }) {
  const y0 = G + .5, top = y0 + floors * STOREY;
  a.walls(ring, e => {
    const u = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), side = u[2] > .7 || (u[0] > .7 && e.len > 25) ? 'south' : u[2] < -.7 || e.len > 25 ? 'north' : 'end', { glass, tint, doors } = plan(e, side), n = e.len;
    const q = (s, t, lo, hi, o, hex, bucket = 0, b = a.b) => e.quad(b, s, t, a.up(lo), a.up(hi), o, hex, bucket);
    q(0, n, G - 3, top, 0, WHITE);
    q(0, n, G - 3, y0 + STOREY - .3, .16, STONE);
    for (const [s, t] of tint) q(s, t, y0 + STOREY, top, .2, accent);
    for (const [s, t] of glass) {
      q(s, t, y0 + STOREY, top - .3, .05, PANE, GLASS); q(s, t, y0 + .9, y0 + 2.3, .19, PANE, GLASS);
      for (let f = 1; f < floors; f++) if (a.rnd() < .28) q(s + .05, t - .05, y0 + f * STOREY + .85, y0 + (f + 1) * STOREY - .35, .08, LAMP, GLOW);
      q((s + t) / 2 - .04, (s + t) / 2 + .04, y0 + STOREY, top - .3, .1, 0xc9cccc, 0, a.d);
      if (side !== 'south') { q(s - .1, s, y0 + STOREY, top - .3, .1, GREY, 0, a.d); q(t, t + .1, y0 + STOREY, top - .3, .1, GREY, 0, a.d); }
    }
    for (let f = 1; f <= floors; f++) { // floor bands: balcony fronts to the south, sills on the other walls
      const y = y0 + f * STOREY, lo = y - .35, hi = f === floors ? y : y + (side === 'south' ? .55 : .85);
      if (side === 'south') { fin(a.b, e, 0, n, a.up(lo), a.up(hi), 0, .4, f === floors ? DARK : BAND); if (f < floors) q(0, n, y + 1.05, y + 1.11, .38, 0xaeb4b6, 0, a.d); }
      else { q(0, n, lo, hi, .13, f === floors ? DARK : WHITE); q(0, n, y - .04, y, .15, 0xb9b8b2, 0, a.d); }
    }
    for (const s of doors) { const m = Math.min(n - .15, Math.max(.15, s)); fin(a.b, e, m - .15, m + .15, a.up(y0 + STOREY), a.up(top), 0, .55, GREY); }
    if (side === 'south') for (const [s, t] of tint) for (let f = 1; f < floors; f++) q(s, t, y0 + f * STOREY + .7, y0 + f * STOREY + 1.7, .24, DARK, 0, a.d); // louvres of the air conditioner room
  });
  parapet(a.b, a.ring(offset(ring, .1)), a.up(top), 1.2, GREY, 0xa3a29c);
  prism(a, core, top, top + 5.2, WHITE, { roof: 0x8f918e });
  a.walls(core, e => { e.quad(a.b, 0, e.len, a.up(top + 4.2), a.up(top + 5.3), .12, accent); e.quad(a.d, e.len * .4, e.len * .6, a.up(top + 1.4), a.up(top + 3.2), .06, PANE, GLASS); });
  if (sun) solar(a, sun[1], sun[0], top, { rows: 2 });
  { // entrance porch in front of the wall, open to the outside
    const [x, z] = door, porch = box(x - 2.6, x + 2.6, z - 3.4, z); a.slab(porch, G + 3.5, DARK); a.slab(porch, G + 3.2, 0xc9c7c0, { down: true });
    a.walls(porch, (e, i) => { if (i !== 2) e.quad(a.b, 0, e.len, a.up(G + 3.2), a.up(G + 3.5), 0, DARK); if (i % 2) e.quad(a.b, 0, e.len, a.up(G - .5), a.up(G + 3.2), 0, STONE); });
    a.walls(box(x - 2, x + 2, z - .3, z), (e, i) => { if (!i) { e.quad(a.b, 0, e.len, a.up(G), a.up(G + 3.1), 0, 0x50636c, GLASS); e.quad(a.b, 1.1, e.len - 1.1, a.up(G + .1), a.up(G + 2.5), .03, 0x8d8570, GLOW); } });
  }
  for (const p of parts) a.mass(p, G - 3, top + 1.2, 0xb9bab7);
  a.mass(core, top, top + 5.2, WHITE, { wall: 10, open: true });
  return top + 5.2;
}

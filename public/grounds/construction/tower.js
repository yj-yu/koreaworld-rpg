// A block of flats as it goes up, 아파트: walls and slabs of concrete poured storey by storey, with the climbing formwork round the last two. Below it the windows are
// in and the walls painted, storey after storey, until the frame is done; then the formwork is gone and a lift for men and material runs up the front.
// ESTIMATED: storeys of 2.9 m, dwellings about 9 m wide, blind end walls, the way windows and paint follow, colours.
import { hash, mix, tint } from '../../nature/kit.js';
import { STOREY } from './rules.js';
import { CONCRETE, DARK, FRESH, ORANGE, RUST, STEEL, both, block, seat, stand } from './parts.js';
import { climbing, nets } from './wrap.js';

const LOW = 9;        // storeys whose balconies are seen from below
const HOME = 9;       // metres of a dwelling along the block
const DEEP = 1.3;     // metres of a balcony
const BEHIND = 9;     // storeys that the windows are behind the frame
const PAINTS = [[.78, .77, .72], [.74, .74, .71], [.79, .75, .68], [.72, .74, .75]];
const ACCENT = [[.5, .42, .34], [.38, .44, .5], [.46, .48, .44], [.58, .46, .36]];
const HOLE = [.24, .23, .22];
const GLASS = [.33, .39, .43];

export function* tower(site, f, env, out) {
  const { long, wide, floors, built, look } = site;
  const at = seat(site, f, env, long, wide, 6);
  if (!at) return;
  const { far, near } = out;
  const h = STOREY.tower;
  const top = built * h;
  const done = built === floors;
  const glazed = done ? floors : Math.max(0, built - BEHIND);
  const paint = PAINTS[look % 4];
  const wall = storey => (storey < glazed ? mix(paint, CONCRETE, done ? 0 : .35) : CONCRETE);
  stand(out, site, at.y);
  const body = wide - DEEP;
  const face = body - wide / 2; // of the rooms, behind the balconies; the back stands at -wide / 2
  // end walls without windows: painted below, bare above
  for (const e of [-1, 1]) {
    const cut = glazed * h;
    if (cut) far.box(e * (long / 2 - .15), -at.drop, 0, .3, at.drop + cut, wide, wall(0), { top: wall(0) });
    if (top > cut) far.box(e * (long / 2 - .15), cut || -at.drop, 0, .3, top - cut + (cut ? 0 : at.drop), wide, CONCRETE);
  }
  far.quad([-long / 2, top, wide / 2], [long / 2, top, wide / 2], [long / 2, top, -wide / 2], [-long / 2, top, -wide / 2], done ? tint(CONCRETE, .9) : FRESH);
  yield;
  // openings, in one piece as far as they look alike, with a slab before every storey
  for (const [a, b, col] of [[0, glazed, GLASS], [glazed, built, HOLE]]) {
    if (a === b) continue;
    const [y0, y1] = [a ? a * h : -at.drop, b * h];
    far.quad([-long / 2, y0, face], [long / 2, y0, face], [long / 2, y1, face], [-long / 2, y1, face], col);
    far.quad([long / 2, y0, -wide / 2], [-long / 2, y0, -wide / 2], [-long / 2, y1, -wide / 2], [long / 2, y1, -wide / 2], tint(col, 1.1));
  }
  for (let i = 0; i < built; i++) {
    const [y, col] = [i * h, wall(i)];
    // the balcony with its parapet, seen from the front and from below; at the back the wall under the windows
    far.quad([-long / 2, y - .15, wide / 2], [long / 2, y - .15, wide / 2], [long / 2, y + (i < glazed ? 1 : .12), wide / 2], [-long / 2, y + (i < glazed ? 1 : .12), wide / 2], col);
    if (i && i < LOW) far.quad([-long / 2, y - .15, face], [long / 2, y - .15, face], [long / 2, y - .15, wide / 2], [-long / 2, y - .15, wide / 2], tint(col, .8));
    far.quad([long / 2, y - .2, -wide / 2 - .04], [-long / 2, y - .2, -wide / 2 - .04], [-long / 2, y + 1.1, -wide / 2 - .04], [long / 2, y + 1.1, -wide / 2 - .04], col);
    if (i % 8 === 7) yield;
  }
  // walls between the dwellings, and the stairs at the back
  const homes = Math.max(2, Math.round(long / HOME));
  for (let i = 1; i < homes; i++) {
    const u = (i / homes - .5) * long;
    far.box(u, 0, (face + wide / 2) / 2, .25, top, DEEP + .02, wall(0));
  }
  far.box(0, -at.drop, -wide / 2 - .7, 3.2, at.drop + top + (done ? 3 : 0), 1.5, done ? ACCENT[look % 4] : CONCRETE);
  yield;
  if (done) lift(out, top, wide);
  else {
    climbing(out, long, wide, Math.max(0, top - 2 * h), top + 1, look);
    starters(near, long, wide, top);
  }
  nets(far, long, wide, Math.min(top, done ? 12 : top - 2 * h));
  for (let i = 0; i < Math.min(built, 3); i++) panes(near, long, face, homes, i * h, h, i < glazed, wall(i));
  block(out, f, 0, 0, long, wide + 1.5, at.y + top);
}

/** Windows of one storey, or the props that carry the slab above */
function panes(S, long, z, homes, y, h, glazed, col) {
  for (let i = 0; i < homes * 2; i++) {
    const u = ((i + .5) / (homes * 2) - .5) * long;
    if (glazed) S.box(u, y + .9, z + .05, .12, h - 1.2, .08, tint(col, 1.05));
    else S.bar([u, y + .1, z + .4], [u, y + h - .15, z + .4], .04, .04, 3, ORANGE);
  }
}

/** Bars that stick out of the walls for the next storey */
function starters(S, long, wide, top) {
  for (let i = 0; i < 20; i++) for (const e of [-1, 1]) {
    const u = ((i + .5) / 20 - .5) * (long - 1);
    S.bar([u, top, e * (wide / 2 - .6)], [u + .05 * hash(i, e + 2, 93), top + .9, e * (wide / 2 - .6)], .025, .025, 3, RUST);
  }
}

/** Mast and cage of the lift for the building work */
function lift({ far, near }, top, wide) {
  const z = wide / 2 + 1;
  far.box(0, 0, z, .7, top + 3, .7, ORANGE);
  far.box(1.3, 6, z, 1.7, 2.6, 2.6, STEEL, { bottom: true });
  for (let i = 0; i < 9; i++) near.box(0, top * (i + .5) / 9, z - .5, .5, .12, 1.4, DARK, { bottom: true });
  both(near, [-1.6, 0, z + 1.6], [2.4, 0, z + 1.6], [2.4, 1.9, z + 1.6], [-1.6, 1.9, z + 1.6], STEEL);
}

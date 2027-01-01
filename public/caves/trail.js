// The trail that visitors keep to: a grated deck with rails through natural caves, flights with one tread for every step of the plan, a gravelled floor between
// rails for ore carts and timber sets in a mine.
import { dice } from './builder.js';
import { DECK, partAt, roof, rockAt } from './rock.js';
const { floor, max, min } = Math;
const STEEL = [.33, .35, .36], PLATE = [.25, .26, .265], WOOD = [.33, .24, .15], RAILS = [.3, .22, .17];
const RAIL = 1.05, POST = 2;

const inFlight = (R, s) => R.flights[R.P[floor(max(0, min(R.L - .01, s)))]].find(f => s >= f.s - .01 && s < f.s + f.len - .01);
export const railed = (R, s) => rockAt(R, s) !== 'mine' || partAt(R, s).k === 'stair';

// The handrail runs straight between posts even above a stepped flight.
// A low rope or an unrailed track cannot support a visitor.
const postBefore = s => floor(s / POST) * POST;
export function railTop(R, s) {
  const a = postBefore(s), b = min(a + POST, R.L);
  if (!railed(R, a) || R.h(a) <= 1.8 || a === b) return -Infinity;
  return RAIL + R.y(a) + (R.y(b) - R.y(a)) * (s - a) / (b - a);
}

// Match the endpoints passed to B.bar, including bends between the posts.
export function railPoint(R, s, side) {
  const a = postBefore(s), b = min(a + POST, R.L), t = b > a ? (s - a) / (b - a) : 0;
  const [x, z] = R.side(a, side * DECK), [xx, zz] = R.side(b, side * DECK);
  return [x + (xx - x) * t, z + (zz - z) * t];
}

/** Cross strip of the deck from metre a to b at the heights of the trail */
function plank(B, R, a, b, drop, col) {
  const q = (s, u, y) => { const [x, z] = R.side(s, u); return [x, y, z]; }, ya = R.y(a) - drop, yb = R.y(b) - drop;
  B.face(q(a, -DECK, ya), q(b, -DECK, yb), q(b, DECK, yb), q(a, DECK, ya), col);
  for (const e of [-1, 1]) {
    const f = [q(a, e * DECK, ya), q(b, e * DECK, yb), q(b, e * DECK, yb - .14), q(a, e * DECK, ya - .14)];
    B.face(...(e > 0 ? f.reverse() : f), STEEL);
  }
}

export function* buildTrail(B, R, from, to) {
  B.as(2);
  for (let s = from; s < to;) {
    const f = inFlight(R, s);
    if (f) { const end = min(to, f.s + f.len); treads(B, R, f, s, end); s = max(end, s + .02); yield; continue; }
    const next = R.flights[R.P[floor(s)]].find(q => q.s > s)?.s ?? Infinity, end = min(to, floor(s) + 2, next, max(s + .05, nextPart(R, s)));
    if (railed(R, s)) plank(B, R, s, end, .03, PLATE);
    s = end;
  }
  for (let s = Math.ceil(from / POST) * POST; s < to; s += POST) {
    if (railed(R, s)) rails(B, R, s, min(R.L, s + POST));
    else track(B, R, s, min(R.L, s + POST));
    if (s % 16 === 0) yield;
  }
  B.as(0);
}
const nextPart = (R, s) => { const p = R.P[floor(s)]; return R.starts[p] + R.parts[p].len; };

/** The steps of one flight whose front lies between two metres */
function treads(B, R, f, a, b) {
  const run = f.len / f.n;
  for (let i = 0; i < f.n; i++) {
    const s = f.s + i * run;
    if (s < a - 1e-6 || s >= b - 1e-6) continue;
    const [x, z] = R.side(s + run / 2, 0), y = R.y(f.s) + f.rise * (f.rise > 0 ? i + 1 : i);
    B.box(x, y - .05, z, DECK * 2, .05, run * .94, R.yaw(s + run / 2), PLATE);
  }
  for (const e of [-1, 1]) {
    const p = s => { const [x, z] = R.side(s, e * DECK); return [x, R.y(s) - .12, z]; };
    for (let s = a; s < b - .01; s += 3) B.bar(p(s), p(min(b, s + 3)), .05, STEEL);
  }
}

function rails(B, R, a, b) {
  for (const e of [-1, 1]) {
    const [ax, az] = R.side(a, e * DECK), [bx, bz] = R.side(b, e * DECK), ya = R.y(a), yb = R.y(b);
    if (R.h(a) > 1.8) {
      B.box(ax, ya - .05, az, .045, RAIL + .05, .045, R.yaw(a), STEEL);
      for (const h of [RAIL, RAIL * .52]) B.bar([ax, ya + h, az], [bx, yb + h, bz], h === RAIL ? .024 : .014, STEEL);
    } else B.bar([ax, ya + .45, az], [bx, yb + .45, bz], .016, [.6, .5, .2]); // a rope through the crawl
  }
}

/** Rails, sleepers and here and there a timber set */
function track(B, R, a, b) {
  const y = R.y(a), yaw = R.yaw(a);
  for (const e of [-1, 1]) { const [ax, az] = R.side(a, e * .3), [bx, bz] = R.side(b, e * .3); B.bar([ax, y + .03, az], [bx, R.y(b) + .03, bz], .025, RAILS); }
  for (const t of [0, .66, 1.33]) { const [x, z] = R.side(a + t, 0); B.box(x, y - .04, z, 1, .05, .16, yaw, WOOD); }
  if (a % 6 || R.w(a) > 5 || dice(a, 7) < .3) return;
  const half = R.w(a) / 2 - .16, top = roof(R, a, half * .8) - .22, at = u => R.side(a, u), [lx, lz] = at(half), [rx, rz] = at(-half);
  B.as(0);
  for (const [x, z] of [[lx, lz], [rx, rz]]) B.box(x, y - .05, z, .18, top + .05, .18, yaw, WOOD);
  B.bar([lx, y + top, lz], [rx, y + top, rz], .11, WOOD).as(2);
}

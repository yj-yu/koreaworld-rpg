// The way up to an end of the bridge: a landing on a concrete base, then flights of steps. They run straight on to the ground when it is near, else they
// fold back beside each other like the steel stairs that such bridges have. Strips [t, height] in the frame of the bridge, all of them walked on.
const { abs, ceil, max, min } = Math;
const LAND = 3.2;   // metres of landing behind the end of the deck
export const STAIR_RAIL = 1.07; // height above a flight or landing
const SLOPE = .58;  // 30 degrees
const RUN = 6.2;    // metres of one folded flight
const TURN = 1.4;   // and of the platform where they turn
const FAR = 15;     // straight steps go no farther than this

/** e: end (-1, 1), y: height of the deck there, under(t, side): ground.
 *  -> { land: [t0, t1], y, flights: [{ side, w, p: [[t, y], [t, y]], flat, wall: t of the closed end }], posts: [[t, side, y]] } */
export function layStairs(b, e, y, under) {
  const half = b.len / 2, w = max(1.5, b.w), t0 = half, t1 = half + LAND, at = (t, s = 0) => under(e * t, s);
  const out = { e, y, land: [e * t0, e * t1], flights: [], posts: [] };
  const flight = (side, a, ya, c, yc) => out.flights.push({ side, w, p: [[e * a, ya], [e * c, yc]] });
  // straight on, down or up, until the steps meet the ground
  for (let d = .3; d <= FAR; d += .3) {
    const g = at(t1 + d), drop = y - g;
    if (abs(drop) <= d * SLOPE) { if (abs(drop) > .12) flight(0, t1, y, t1 + d, g + .04); return out; }
  }
  if (at(t1) > y) return out; // a cutting: the ground stands over the landing on every side, and its slope is the way
  // folded beside the landing: lanes 0 and 1 in turn, a small platform at every turn
  out.flights.push({ side: 0, w, flat: true, p: [[e * t1, y], [e * (t1 + TURN), y]] });
  let h = y, lane = 0, from = t1 + TURN, to = from + RUN;
  for (let i = 0; i < 24; i++) {
    const side = lane * (w + .25), foot = max(at(from, side), at(to, side)), g = max(at(to, side), foot - 3);
    const down = min(RUN * SLOPE, h - g);
    flight(side, from, h, to, h - down);
    h -= down;
    if (h - at(to, side) < .5) break;
    const next = 1 - lane, mid = (w + .25) / 2, edge = to > from ? [to, to + TURN] : [to - TURN, to];
    out.flights.push({ side: mid, w: 2 * w + .25, flat: true, wall: e * (to > from ? edge[1] : edge[0]), p: [[e * edge[0], h], [e * edge[1], h]] });
    for (const s of [-w / 2, w * 1.5 + .25]) out.posts.push([e * (to > from ? edge[1] : edge[0]), s, h]);
    lane = next; [from, to] = [to, from];
  }
  return out;
}

/** Steps of a flight, for its shape */
export const treads = ({ p: [[t0, y0], [t1, y1]] }) => max(1, ceil(abs(y1 - y0) / .18));

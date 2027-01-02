// Where an exhibit stands in the world, and the gangway to it: pure numbers from places.js and the ground of the game.
const { PI, abs, cos, max, min, sin } = Math;
const RAD = PI / 180, STEEP = 1.7; // metres along for one metre up

export const yawOf = heading => PI - heading * RAD;
/** World place of [port, ahead] metres in a frame { x, z, yaw } */
export const world = (f, a, b) => [f.x + cos(f.yaw) * a + sin(f.yaw) * b, f.z - sin(f.yaw) * a + cos(f.yaw) * b];

/** Frame of an exhibit: a ship in the water lies with its water line at the sea, everything else on the highest ground under it */
export function frameOf(e, x0, z0, H) {
  const f = { x: x0 + e.at[0], z: z0 + e.at[1], yaw: yawOf(e.heading), y: 0 };
  if (e.on === 'sea') return f;
  const l = (e.hull || e.length) / 2 * .9, w = (e.beam || e.gauge || 2) / 2;
  let top = -Infinity;
  for (const b of [-l, -l / 2, 0, l / 2, l]) for (const a of [-w, w]) top = max(top, H(...world(f, a, b)));
  f.y = top + (e.lift || 0);
  return f;
}

/** Gangway on board: frame with its foot on the quay and +z towards the ship. top: how much higher the deck is than the foot. null without dry ground in reach */
export function gangway(e, f, edge, H, wet) {
  const { z, side, gap } = e.gate, [ex, ez] = world(f, side * edge.x, z), ox = side * cos(f.yaw), oz = -side * sin(f.yaw);
  let long = gap;
  for (let i = 0; i < 24; i++) {
    const x = ex + ox * long, y = ez + oz * long, h = H(x, y), top = f.y + edge.y - h;
    if (!wet(x, y) && long >= abs(top) * STEEP - .01) return { x, z: y, y: h, yaw: Math.atan2(-ox, -oz), long, top, quay: min(e.gate.quay || 0, max(0, long - abs(top) * STEEP)) };
    long += wet(x, y) ? 1 : max(.5, abs(top) * STEEP - long);
    if (long > gap + 24) return null;
  }
  return null;
}
/** Walkable ramp and its rails in the frame of a gangway; the chain is a part of its own */
export const HALF = .62;
export function rampSolids({ long, top, quay = 0 }) {
  // The solid solver clamps the slope before its first point. This apron
  // stays level until the edge of the quay, just like the painted planks.
  const rise = [quay, .04, long, top], rail = s => ({ low: Math.min(0, top) - .5, top: max(0, top) + 1, rise: [quay, 1, long, top + 1], pts: s > 0 ? [[HALF, 0], [HALF + .06, 0], [HALF + .06, long], [HALF, long]] : [[-HALF - .06, 0], [-HALF, 0], [-HALF, long], [-HALF - .06, long]], in: true, see: true });
  return [{ low: Math.min(0, top) - 1, top: max(.04, top), rise, pts: [[-HALF, -.3], [HALF, -.3], [HALF, long + .35], [-HALF, long + .35]] }, rail(1), rail(-1)];
}
export const chainSolid = () => [{ low: -.5, top: 1.05, pts: [[-HALF, .25], [HALF, .25], [HALF, .4], [-HALF, .4]], in: true, see: true, guard: .6 }];
/** The gangway itself: planks with battens, two rails, the chain across its foot while it is shut */
export function buildRamp(S, { long, top, quay = 0 }, steel, plank, shut) {
  const at = z => .04 + (top - .04) * max(0, min(1, (z - quay) / (long - quay)));
  for (const [a, b] of quay ? [[0, quay], [quay, long]] : [[0, long]]) {
    const p = a || -.3, q = b === long ? b + .35 : b;
    for (const s of [-1, 1]) {
      S.bar([s * HALF, at(a) - .1, a], [s * HALF, at(b) - .1, q], .07, .07, 5, steel, 2);
      for (const h of [.5, 1]) S.bar([s * HALF, at(a) + h, a], [s * HALF, at(b) + h, b], .024, .024, 5, steel, 2);
    }
    S.quad([HALF, at(p), p], [-HALF, at(p), p], [-HALF, at(q), q], [HALF, at(q), q], plank);
    S.quad([-HALF, at(p) - .08, p], [HALF, at(p) - .08, p], [HALF, at(q) - .08, q], [-HALF, at(q) - .08, q], steel);
  }
  for (let i = 0, k = Math.max(2, Math.round(long / 1.6)); i <= k; i++) {
    const z = long * i / k;
    for (const s of [-1, 1]) S.bar([s * HALF, at(z) - .1, z], [s * HALF, at(z) + 1, z], .028, .028, 5, steel);
  }
  for (let i = 1, n = Math.ceil(long / .42); i < n; i++) {
    const z = long * i / n;
    S.box(0, at(z), z, HALF * 1.9, .025, .05, steel);
  }
  if (shut) for (const h of [.45, .8]) S.bar([-HALF, h, .32], [HALF, h, .32], .02, .02, 5, [.72, .16, .12]);
}

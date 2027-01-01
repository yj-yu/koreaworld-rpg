// Where an exhibit stands in the world, and the gangway to it: pure numbers from places.js and the ground of the game.
const { PI, abs, cos, max, sin } = Math;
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
    if (!wet(x, y) && long >= abs(top) * STEEP - .01) return { x, z: y, y: h, yaw: Math.atan2(-ox, -oz), long, top };
    long += wet(x, y) ? 1 : max(.5, abs(top) * STEEP - long);
    if (long > gap + 24) return null;
  }
  return null;
}
/** Walkable ramp and its rails in the frame of a gangway; the chain is a part of its own */
export const HALF = .62;
export function rampSolids({ long, top }) {
  const rise = [0, .04, long, top], rail = s => ({ low: Math.min(0, top) - .5, top: max(0, top) + 1, rise: [0, 1, long, top + 1], pts: s > 0 ? [[HALF, 0], [HALF + .06, 0], [HALF + .06, long], [HALF, long]] : [[-HALF - .06, 0], [-HALF, 0], [-HALF, long], [-HALF - .06, long]], in: true, see: true });
  return [{ low: Math.min(0, top) - 1, top: max(.04, top), rise, pts: [[-HALF, -.3], [HALF, -.3], [HALF, long + .35], [-HALF, long + .35]] }, rail(1), rail(-1)];
}
export const chainSolid = () => [{ low: -.5, top: 1.05, pts: [[-HALF, .25], [HALF, .25], [HALF, .4], [-HALF, .4]], in: true, see: true, guard: .6 }];
/** The gangway itself: planks with battens, two rails, the chain across its foot while it is shut */
export function buildRamp(S, { long, top }, steel, plank, shut) {
  const at = t => top * t + .02 * (1 - t), n = Math.ceil(long / .42);
  for (const s of [-1, 1]) {
    S.bar([s * HALF, -.1, 0], [s * HALF, at(1) - .1, long + .3], .07, .07, 5, steel, 2);
    for (const h of [.5, 1]) S.bar([s * HALF, h, 0], [s * HALF, at(1) + h, long], .024, .024, 5, steel, 2);
    for (let i = 0, k = Math.max(2, Math.round(long / 1.6)); i <= k; i++) S.bar([s * HALF, at(i / k) - .1, long * i / k], [s * HALF, at(i / k) + 1, long * i / k], .028, .028, 5, steel);
  }
  S.quad([HALF, at(0), -.3], [-HALF, at(0), -.3], [-HALF, at(1), long + .35], [HALF, at(1), long + .35], plank);
  S.quad([-HALF, at(0) - .08, -.3], [HALF, at(0) - .08, -.3], [HALF, at(1) - .08, long + .35], [-HALF, at(1) - .08, long + .35], steel);
  for (let i = 1; i < n; i++) S.box(0, at(i / n), long * i / n, HALF * 1.9, .025, .05, steel);
  if (shut) for (const h of [.45, .8]) S.bar([-HALF, h, .32], [HALF, h, .32], .02, .02, 5, [.72, .16, .12]);
}

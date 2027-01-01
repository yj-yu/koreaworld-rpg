// Finds the edge of an inland water and measures the bank there, on the ground and cover the game has loaded. Pure, reads env only.
// How the game lays water (public/app-ext/korea-stream.js, src/streamer.js): ground and cover are points 10 m apart. The bed of a river lies some 3 m below its
// banks and its surface .25 m above that bed; all of the bed of a lake lies 1.15 m below its surface. The bank is the slope between two points.
const WATER = 3;
const STEP = 10;
const BED = .25;
const LAKE_BED = 1.15;
const LOW_SHORE = 2.3; // metres from the bed of a lake to the ground at its edge
const FAR = 400;       // metres looked across the water
const TIDE = .9;       // a lower surface belongs to the sea or a river mouth, which are left to the harbours
const STEEP = 7;       // metres from the water to the top of the bank
const RAYS = Array.from({ length: 16 }, (_, k) => [Math.sin(k * Math.PI / 8), Math.cos(k * Math.PI / 8)]);

const wet = (env, x, z) => env.cover(x, z) === WATER;

/** Shore points on the two middle lines of a square of the land, on the dry side: [[x, z], ...] */
export function shores(env, x0, z0, size) {
  const out = [];
  const half = size / 2;
  // Most samples are dry. Allocate a point only at an actual crossing,
  // in the same horizontal-then-vertical order used for the seeded draw.
  for (let axis = 0; axis < 2; axis++) {
    let lastX, lastZ, wasWet;
    for (let t = 0; t <= size; t += STEP) {
      const x = x0 + (axis ? half : t);
      const z = z0 + (axis ? t : half);
      const nowWet = wet(env, x, z);
      if (t && wasWet !== nowWet) out.push(nowWet ? [lastX, lastZ] : [x, z]);
      lastX = x;
      lastZ = z;
      wasWet = nowWet;
    }
  }
  return out;
}

/** Direction to the water as sculpt() turns +z, or null in a cove or on a spit where it lies on all sides */
function towards(env, x, z) {
  let dx = 0;
  let dz = 0;
  let n = 0;
  for (const [a, b] of RAYS) {
    for (const r of [8, 14, 20]) {
      if (!wet(env, x + a * r, z + b * r)) continue;
      dx += a;
      dz += b;
      n++;
    }
  }
  return n > 2 && Math.hypot(dx, dz) > .45 * n ? Math.atan2(dx, dz) : null;
}

/** Height of the lowest dry ground point of the game that has water beside it, near (x, z) */
function lowestShore(env, x, z) {
  let low = Infinity;
  const at = v => Math.round(v / STEP) * STEP;
  for (let a = -2; a <= 2; a++) {
    for (let b = -2; b <= 2; b++) {
      const [px, pz] = [at(x) + a * STEP, at(z) + b * STEP];
      if (wet(env, px, pz)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => wet(env, px + p * STEP, pz + q * STEP))) low = Math.min(low, env.H(px, pz));
    }
  }
  return low;
}

/**
 * { lake, level } from the shape of the bed: that of a lake is quite level and its shore was brought down to the water, a river is cut some 3 m deep.
 * point(d): place d metres over the edge
 */
function surface(env, point, width) {
  const H = d => env.H(...point(d));
  const middle = Math.min(width / 2, 50);
  const beds = [.8, 1, 1.2].map(k => H(middle * k));
  if (Math.max(...beds) - Math.min(...beds) < .03 && lowestShore(env, ...point(0)) - beds[1] < LOW_SHORE) return { lake: true, level: beds[1] + LAKE_BED };
  return { lake: false, level: (H(Math.min(8, width / 2)) + H(Math.min(13, width / 2))) / 2 + BED };
}

/**
 * The bank next to a shore point: { x, z (where the ground dips into the water), yaw (to the water), level, width, lake, crest, rise } or null.
 * crest: v of the first level ground behind the bank, 0 or less; rise: its height over the water. at(u, v): u metres along the shore, v towards the water.
 */
export function bankAt(env, x, z) {
  const yaw = towards(env, x, z);
  if (yaw === null) return null;
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  const ray = d => [x + s * d, z + c * d];
  let edge = -8;
  if (wet(env, ...ray(edge))) return null;
  while (edge < 24 && !wet(env, ...ray(edge))) edge++;
  if (edge >= 24) return null;
  let width = 4;
  while (width < FAR && (wet(env, ...ray(edge + width)) || wet(env, ...ray(edge + width + 6)))) width += 4;
  const { lake, level } = surface(env, d => ray(edge + d), width);
  if (!(level > TIDE)) return null;
  const H = d => env.H(...ray(d));
  let line = edge - 8;
  while (line < edge + 12 && H(line) > level) line += .5;
  if (line >= edge + 12 || line === edge - 8) return null;
  let top = line;
  while (top > line - 26 && !(H(top) - level > .3 && Math.abs(H(top - 3) - H(top)) < .3)) top--;
  if (top <= line - 26 || H(top) - level > STEEP) return null;
  const [ox, oz] = ray(line);
  const at = (u, v) => [ox + c * u + s * v, oz - s * u + c * v];
  return { x: ox, z: oz, yaw, level, width: Math.max(2, width - 2 * (line - edge)), lake, crest: top - line, rise: H(top) - level, at };
}

/** v of the water line u metres along the shore, or null where it lies more than 8 m off */
export function lineAt(env, bank, u) {
  const H = v => env.H(...bank.at(u, v));
  if (H(-8) <= bank.level) return null;
  for (let v = -8; v <= 8; v += .5) if (H(v) <= bank.level) return v;
  return null;
}

/** Whether a rectangle of the bank is level ground of one of the kinds of cover, looked at every 8 m */
export function levelGround(env, bank, [u0, u1], [v0, v1], covers, uneven = 1) {
  let low = Infinity;
  let high = -Infinity;
  for (let u = u0; u <= u1; u += 8) {
    for (let v = v0; v <= v1; v += 6) {
      const p = bank.at(u, v);
      if (!covers.has(env.cover(...p))) return false;
      const h = env.H(...p);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
  }
  return high - low < uneven;
}

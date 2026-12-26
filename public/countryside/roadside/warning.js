// Yellow warning triangles where the road leaves the open: deer where woods come down to it, tractors where it runs through fields.
// Source: black figures on warning signs by annex 6 of the enforcement rules of the Road Traffic Act. Yellow ground and red border as such signs look in Korea.
// ESTIMATED: which stretch has a sign, side of 0.9 m, plate at 1.9 m. A tractor is no official figure; farming counties put up such boards of their own.
import { beside, towards } from './lines.js';
import { BLACK, LAYER, RED, WHITE, YELLOW, letters, oblong, plate, post } from './signs.js';
import { PICTURES, picture } from './pictures.js';

const WOOD = 1;
const FIELD = 11;
const SIDE = .9;
const FOOT = 1.9; // metres under the plate
const H = SIDE * Math.sqrt(3) / 2;
const TRIANGLE = [[-SIDE / 2, FOOT], [SIDE / 2, FOOT], [0, FOOT + H]];

export const SIGNS = {
  deer: { words: '야생동물 주의', size: [.42, .4] },
  tractor: { words: '농기계 주의', size: [.42, .38] },
  stones: { words: '낙석 주의', size: [.4, .36] },
};

/** How many of six places beside a station have this land cover */
function covered(env, road, p, cover) {
  let n = 0;
  for (const side of [-1, 1]) {
    for (const off of [14, 26, 40]) {
      const q = beside(p, road.half + off, side);
      n += env.cover(q.x, q.z) === cover;
    }
  }
  return n;
}

/** Place of a sign for drivers going way (1 or -1) along the road: at their right hand, or null where it would not stand free */
export function signPlace(env, road, i, way, off = 1.1) {
  const p = road.S[i];
  const q = beside(p, road.half + off, way);
  return env.free(q.x, q.z, .4) ? { x: q.x, z: q.z, yaw: towards(p, way) } : null;
}

export function find(env, s, region, draw) {
  const [road] = s.roads;
  const i = road.at[Math.floor(draw(20) * road.at.length)];
  const p = road.S[i];
  const sign = covered(env, road, p, WOOD) >= 4 ? 'deer' : covered(env, road, p, FIELD) >= 5 ? 'tractor' : null;
  const place = sign && signPlace(env, road, i, draw(21) < .5 ? 1 : -1);
  return place && { ...place, r: .8, sign };
}

/** A warning triangle on its post with a plate of words under it; at: { x, z, yaw } */
export function triangle(env, out, at, sign) {
  const { far, near } = out;
  const y = env.H(at.x, at.z);
  const { words, size } = SIGNS[sign];
  far.at(at.x, y, at.z, at.yaw);
  near.at(at.x, y, at.z, at.yaw);
  post(far, FOOT + H * .7);
  const z = .045 + LAYER * 2;
  plate(far, TRIANGLE, z, YELLOW, { border: RED, inner: .78 });
  picture(near, PICTURES[sign], 0, FOOT + H * .34, z + LAYER, ...size, BLACK);
  plate(far, oblong(.9, .28, 0, FOOT - .2), z, WHITE);
  letters(out, words, at, { b: z, half: .41, y: y + FOOT - .27, h: .15 });
  out.solid(at.x, at.z, .08, y + FOOT + H);
}

export function* build(site, env, out) {
  if (env.free(site.x, site.z, .4)) triangle(env, out, site, site.sign);
}

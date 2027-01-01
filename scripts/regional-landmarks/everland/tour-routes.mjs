// The roads of the two safaris: one closed line each, along the tracks of OpenStreetMap (ODbL), in metres on the frame of plan.mjs, and their heights.
import { groundOf, hypot, max, min, smooth } from './kit.mjs';
import { place } from './plan.mjs';

export const AT = [560, 262]; // both parts are one model, and this is its anchor
export const SAFARI = { half: 2.5 }, VALLEY = { half: 2.6 }; // half the width of the road
export const SUNK = .95; // how deep the amphibious vehicle sits in the water (ESTIMATE)

// ways 614628742, 614628751, 614628761 and 614628754: past the bears and tigers to the lions at the east end and back by the north side.
// ESTIMATED: the last corner in front of the station (building 614628741), from 614628754 back to 614628742 without crossing its long narrow platform.
const SAFARI_LINE = [
  [330.6, 257], [331.4, 268], [336, 280], [350.2, 296.8], [398, 301.4], [443.5, 305.6], [488.5, 318.3], [515, 324.1], [528.6, 327.1], [578.9, 337.5], [587.4, 336.4], [594.9, 327.3], [597.8, 306],
  [606, 299.8], [631.2, 300.6], [639.7, 305.1], [651.6, 326.6], [659.7, 334.1], [681, 340], [698.1, 339.8], [710.2, 333.9], [712.5, 326.8], [711.5, 317.3], [701.7, 310.8], [690.4, 309.2],
  [676, 303.6], [658.5, 300.4], [644.5, 294.4], [632, 291.4], [606, 289.4], [597.4, 282.6], [588, 270.1], [580.2, 266.8], [569.8, 264.4], [557.6, 261.5], [546.1, 266.1], [539.3, 274.5],
  [536.5, 292], [532.9, 303.2], [521.9, 312.1], [511.4, 312.6], [503.1, 306.4], [497.4, 290.1], [494.7, 274], [487.2, 264.9], [477.6, 266.5], [463.6, 269.2], [450.1, 267.2], [436.3, 267.6],
  [425.7, 273.4], [412.5, 277.4], [395, 274.5], [381.4, 269.9], [372.5, 261.1], [352, 248.4], [343, 244.6], [335, 246.6],
];

// way 614628744 round the big field and the small one, then the waterway 614628743. ESTIMATED: the road back up from the end of the water.
const VALLEY_LINE = [
  [637.5, 179.9], [626, 177.6], [611.4, 173.7], [599.9, 172.4], [584.7, 175.8], [566.8, 182.6], [556.8, 194.7], [553.8, 208.1], [560.1, 218.9], [578.2, 232.9], [591, 238.6], [604.3, 241.3],
  [616.2, 240], [633.7, 229.8], [644, 222.3], [654.6, 219.2], [660.6, 221.9], [665.2, 230.6], [668.6, 238.8], [674.4, 242.3], [682.1, 242.5], [691.9, 233.8], [701.3, 227.9], [709, 228.3],
  [714.5, 234.2], [713.8, 244.6], [707.8, 254.2], [702.4, 259.4], [692.8, 259.4], [680.3, 254.4], [660.2, 248.2], [643.5, 247.1], [636.9, 251.1], [631.4, 262], [628.4, 272], [632, 281],
  [642, 284.6], [655, 283], [668, 277.2], [680, 276.6], [690, 281.4], [699, 291], [711, 300.4], [724, 307.6], [738, 311], [748, 308.6], [757, 300.8], [766, 299.8], [778, 305.4],
  [790, 305.6], [802, 303.4], [810, 296], [809, 284], [798, 277], [782, 272], [764, 264], [751, 254], [742, 240], [733.1, 226.4], [728.4, 219.2], [714.5, 209.6], [703.6, 208.3], [694.7, 213.5],
  [686.9, 216.2], [680.7, 214.4], [675.9, 203.9], [666.7, 193.5], [656.3, 186.2],
];
// Where the vehicle goes into the water and comes out. The mapped water reaches 45 m further east, but the ground of the game climbs 4 m there.
const WET = [[628.4, 272], [748, 308.6]];

const STEP = 2;
/** Direction across a closed line at point i, to the right */
export function across(P, i) {
  const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], l = hypot(c[0] - a[0], c[2] - a[2]) || 1;
  return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l];
}
/**
 * Points [x, y, z] from the anchor, y the surface of the road.
 * wet: { from, to, level } for the points in the water. There the road goes down a ramp, so that the vehicle floats with its hull SUNK metres deep.
 */
function route(line, half, ends) {
  const { lat, lon } = place(...AT), g = groundOf(lat, lon);
  const P = smooth(line.map(([x, z]) => [x - AT[0], 0, z - AT[1]]), STEP, true), n = P.length;
  // the road lies on the highest ground across its width
  const G = P.map(([x, , z], i) => { const [u, v] = across(P, i); return max(...[-1, -.5, 0, .5, 1].map(k => g(x + u * half * k, z + v * half * k))) + .14; });
  const nearest = ([x, z]) => P.reduce((b, p, i) => { const d = hypot(p[0] + AT[0] - x, p[2] + AT[1] - z); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
  let wet = null;
  if (ends) { const [from, to] = ends.map(nearest); wet = { from, to, level: max(...G.slice(from, to + 1)) + .1 }; }
  const floats = i => wet && i >= wet.from && i <= wet.to;
  let y = G.map((h, i) => (floats(i) ? wet.level : h));
  for (let k = 0; k < 40; k++) y = y.map((v, i) => (floats(i) ? v : max(G[i], (y[(i + n - 1) % n] + 2 * v + y[(i + 1) % n]) / 4)));
  if (wet) y = y.map((v, i) => { if (!floats(i)) return v; const t = min(1, min(i - wet.from, wet.to - i) / 7); return wet.level - SUNK * t * t * (3 - 2 * t); });
  return { P: P.map((p, i) => [p[0], y[i], p[2]]), wet, g, half };
}
let safari, valley;
export const safariRoad = () => safari ||= route(SAFARI_LINE, SAFARI.half);
export const valleyRoad = () => valley ||= route(VALLEY_LINE, VALLEY.half, WET);

/** Metres from a point of the frame of the park to the middle of a road */
export const fromRoad = ({ P }, x, z) => P.reduce((d, p) => min(d, hypot(p[0] + AT[0] - x, p[2] + AT[1] - z)), 1e9);

// Height of the tidal flats at a point, for whoever walks there. The same sums as the ground shader (`flatAt` block in data/shaders/streamer-shaders/terrain.1.glsl):
// creeks and pools lie under the feet where they are seen. Pure numbers, no three.js.
//   The noise of the shader works in 32 bit floats and its value depends on their rounding, so every step here is rounded the same way.
const { fround: f, floor, abs, max, min } = Math;
const P1 = f(127.1);
const P2 = f(311.7);
const P3 = f(34.23);
const fract = v => f(v - floor(v));

/** trH of the shader: 0 to 1 for whole numbers, the same every 1,024 */
function cell(x, y) {
  let a = fract(f((((x % 1024) + 1024) % 1024) * P1));
  let b = fract(f((((y % 1024) + 1024) % 1024) * P2));
  const d = f(f(a * f(a + P3)) + f(b * f(b + P3)));
  a = f(a + d);
  b = f(b + d);
  return fract(f(a * b));
}
/** trN of the shader */
export function noise(x, y) {
  const i = floor(x);
  const j = floor(y);
  let u = x - i;
  let v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const left = cell(i, j), below = cell(i, j + 1);
  const top = left + (cell(i + 1, j) - left) * u;
  const low = below + (cell(i + 1, j + 1) - below) * u;
  return top + (low - top) * v;
}
const step = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * flat: [0 at the shore to 1 at the lowest water, share of mud, creeks, a flat at all] as sea.js keeps it. x, z: place in the world.
 * Returns { up, creek, mud, firm }: height as a share of the range of the tide, 0 to 1 in a creek, share of mud, whether there is a flat here
 */
export function groundOf([out, mud, creeks, there], x, z) {
  const firm = there * (1 - step(.96, 1, out));
  if (firm < .001) return { up: 0, creek: 0, mud, firm: 0 };
  const n = (k, c = 0, d = c) => noise(x * k + c, z * k + d);
  const big = n(.0057, 3.1);
  const mid = n(.037, 8.7);
  const low = step(.02, .2, out);
  const bx = n(.0131);
  const bz = n(.0131, 5.7);
  const r1 = abs(2 * n(.0041, bx * .8, bz * .8) - 1);
  const r2 = abs(2 * n(.0173, bz * 1.3 + 2.9, bx * 1.3 + 2.9) - 1);
  const creek = max(1 - step(.01, .05 + .09 * out, r1), .6 * (1 - step(0, .07, r2)) * step(.35, .6, big)) * creeks * low;
  return { up: 1 - out + ((big - .5) * .2 + (mid - .5) * .08) * low - .26 * creek, creek, mud, firm };
}

/** Deepest water one can still stand and walk in, metres */
export const WADE = .6;
/**
 * What a walker meets. share: level of the tide 0 to 1, range: metres from the lowest to the highest water.
 * Returns { dry, depth, soft, sink, slow } with metres above the water, metres of water, softness 0 to 1, metres the feet go in, share of the usual speed
 */
export function footing(ground, share, range) {
  const over = (ground.up - share) * range;
  const depth = max(0, -over);
  // Mud is softest where it was under water a moment ago and in the creeks. The highest mud has a crust.
  const soft = step(.25, .65, ground.mud) * max(.35, 1 - .55 * step(.4, 2.5, over), ground.creek);
  const sink = .015 + .11 * soft;
  // Walking in calf deep mud goes at half the speed, and knee deep water slows as much (estimated)
  return { dry: over, depth, soft, sink, slow: (1 - .48 * soft) * (1 - .5 * min(1, depth / WADE)) };
}

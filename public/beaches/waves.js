// The waves that the ground shader draws (the `sea` parts of data/shaders/streamer-shaders/terrain.*.glsl), worked out again for one place, so that a surfer
// rides a crest that can be seen. A crest runs in with the run-up on the sand: its phase is time * .13 + a slow noise along the shore + a term that grows
// with the distance d from the shore. The noise rounds to 32 bits as the graphics card does.
const { floor, max, min } = Math;
const f = Math.fround;

export const BEAT = .13; // waves a second
const FULL = 1024;
const TILE = 8192;
const mod = (a, b) => a - b * floor(a / b);
const fract = v => v - floor(v);

/** trH of the shader */
export function lattice(i, j) {
  let x = fract(f(f(mod(i, FULL)) * f(127.1)));
  let y = fract(f(f(mod(j, FULL)) * f(311.7)));
  const d = f(f(x * f(x + f(34.23))) + f(y * f(y + f(34.23))));
  x = f(x + d);
  y = f(y + d);
  return fract(f(x * y));
}
/** trN of the shader */
export function noise(x, z) {
  const i = floor(x);
  const j = floor(z);
  let [u, v] = [x - i, z - j];
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const low = lattice(i, j) + (lattice(i + 1, j) - lattice(i, j)) * u;
  const high = lattice(i, j + 1) + (lattice(i + 1, j + 1) - lattice(i, j + 1)) * u;
  return low + (high - low) * v;
}
/** r03 of the shader for a world coordinate. The shader measures from the 8192 m tile near the camera; which tile makes no difference */
const along = (w, k) => {
  const t = floor(w / TILE + .5);
  return (w - t * TILE) * k + mod(t * mod(TILE * k, FULL), FULL);
};

/** Phase of a stretch of shore, without the time */
export function shiftAt(x, z) {
  const at = (k, add) => noise(along(x, k) + add, along(z, k) + add);
  return 2.2 * at(.0137, 2.3) + .7 * at(.061, 9.1);
}

/** Waves passed at d metres from the shore: a crest stands where this is a whole number */
export const phase = (beat, d) => beat + d / (11 + .06 * d);
/** Metres from the shore where the phase of a wave stands: the way back from phase(). Infinity where the wave is not in the shallows yet */
export function crestAt(beat, n) {
  const q = n - beat;
  return q <= 0 ? 0 : q >= 1 / .06 * .98 ? Infinity : 11 * q / (1 - .06 * q);
}
/** The next wave to come in at d metres: its number and the seconds until its crest is there */
export function nextWave(beat, d) {
  const p = phase(beat, d);
  const n = floor(p) + 1;
  return { n, wait: (n - p) / BEAT };
}
/** Metres a second at which a crest runs towards the shore */
export const speedAt = d => BEAT * (11 + .06 * d) ** 2 / 11;

/** Metres from the shore where the waves begin to break. surge: that of the sea map, 0 to 1, times the height of the coast */
export const breaking = surge => max(.5, surge * 34);

const smooth = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Metres that the last wave runs up the sand at this moment, without the unevenness of its edge */
export function swash(beat, surge) {
  const s = fract(beat);
  const reach = 1.2 + 5 * surge;
  return reach * (smooth(0, .24, s) * (1 - smooth(.22, 1, s)) - .4);
}

const N = 512;
/** Reads the picture of public/nature/sea.js as the shader does: { d: metres to the shore (land below 0), surge } or null where there is none */
export function seaAt(x, z, sea = globalThis.__koopSea) {
  const u = sea?.uSea?.value;
  const data = sea?.tSea?.value?.image?.data;
  if (!u || !data || !(u[3] > 0)) return null;
  const a = (x - u[0]) * u[2];
  const b = (z - u[1]) * u[2];
  if (a < 1 || b < 1 || a > N - 2 || b > N - 2) return null;
  const [i, j] = [floor(a), floor(b)];
  const [s, t] = [a - i, b - j];
  const read = c => {
    const at = (p, q) => data[((j + q) * N + i + p) * 4 + c] / 255;
    return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
  };
  return { d: read(0) * 127.5 - 24, surge: read(1) * min(1, u[7]) };
}

/** Whether the tide has left a point of the sea dry, as the shader decides it from the map of the flats (public/nature/tidal-flats.js) */
export function bareAt(x, z, sea = globalThis.__koopSea) {
  const u = sea?.uSea?.value;
  const data = sea?.tSea?.value?.image?.data;
  if (!u || !data || !(u[3] > 0) || u[19] < .5) return false;
  const i = floor((x - u[0]) * u[2] / 2);
  const j = floor((z - u[1]) * u[2] / 2);
  if (i < 15 || j < 15 || i > 240 || j > 240) return false;
  const o = ((N + j) * N + 256 + i) * 4;
  return data[o + 3] > 127 && 1 - data[o] / 255 > u[16];
}

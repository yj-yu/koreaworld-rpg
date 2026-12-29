// The round picture in the eyepiece as light on a square of pixels. All painters work in seconds of arc from the middle, to the east and to the north; the field turns
//   that into the view of an astronomer's telescope, upside down against the horizon.
import { RAD } from './almanac.js';

const { sin, cos, sqrt, exp, min, max, ceil, floor, round } = Math;

/** n: pixels, minutes: width of the field in minutes of arc, zenith: position angle of the zenith */
export function createField(n, minutes, zenith) {
  const light = new Float32Array(n * n * 3);
  const scale = n * .98 / (minutes * 60); // pixels for a second of arc
  const [s, c] = [sin(zenith * RAD), cos(zenith * RAD)];
  const half = n / 2;
  const F = {
    n, minutes, scale, light,
    /** east and north -> pixel */
    toPixel(e, k, out = [0, 0]) {
      out[0] = half + (e * c - k * s) * scale;
      out[1] = half + (e * s + k * c) * scale;
      return out;
    },
    /** pixel -> east and north */
    toSky(x, y, out = [0, 0]) {
      const a = (x - half) / scale;
      const b = (y - half) / scale;
      out[0] = a * c + b * s;
      out[1] = b * c - a * s;
      return out;
    },
    add(x, y, r, g, b) {
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      const i = (y * n + x) * 3;
      light[i] += r;
      light[i + 1] += g;
      light[i + 2] += b;
    },
    /** A point of light with a soft edge of w pixels */
    star(e, k, power, [r, g, b] = [1, 1, 1], w = .75) {
      const [x, y] = F.toPixel(e, k);
      const reach = ceil(w * (2.2 + min(2.5, sqrt(power))));
      for (let j = floor(y) - reach; j <= floor(y) + reach; j++) {
        for (let i = floor(x) - reach; i <= floor(x) + reach; i++) {
          const q = ((i + .5 - x) ** 2 + (j + .5 - y) ** 2) / (w * w);
          if (q * w * w > reach * reach) continue;
          const v = power * (exp(-q) + .02 / (1 + q) * max(0, 1 - q * w * w / (reach * reach)));
          F.add(i, j, v * r, v * g, v * b);
        }
      }
    },
    /** Every pixel within `radius` seconds of the middle, row by row: f(e, k) adds its light with add() */
    * sweep(radius, f, rows = 6) {
      const reach = min(half, radius * scale + 1);
      const at = [0, 0];
      for (let y = floor(half - reach), k = 0; y < half + reach; y++, k++) {
        if (k % rows === 0) yield;
        for (let x = floor(half - reach); x < half + reach; x++) {
          F.toSky(x + .5, y + .5, at);
          f(at[0], at[1], x, y);
        }
      }
    },
    /** Bytes for a texture: the glow of the sky, the soft edge of the field stop, bright light rounded off */
    * develop(sky = 0) {
      const out = new Uint8Array(n * n * 4);
      const edge = half - 3;
      for (let y = 0; y < n; y++) {
        if (y % 24 === 0) yield;
        for (let x = 0; x < n; x++) {
          const i = y * n + x;
          const stop = max(0, min(1, (edge - sqrt((x + .5 - half) ** 2 + (y + .5 - half) ** 2)) / 2.5));
          const tint = [.9, .95, 1.1];
          for (let k = 0; k < 3; k++) {
            const v = (light[i * 3 + k] + (sky + .0012) * tint[k]) * stop;
            out[((n - 1 - y) * n + x) * 4 + k] = round(255 * min(1, 1 - exp(-1.6 * v)) ** (1 / 2.2));
          }
          out[((n - 1 - y) * n + x) * 4 + 3] = 255;
        }
      }
      return out;
    },
  };
  return F;
}

/** Repeatable numbers from 0 to 1 */
export function seeded(text) {
  let a = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => {
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const lattice = (i, j) => { const q = sin(i * 127.1 + j * 311.7) * 43758.5453; return q - floor(q); };
/** Smooth noise from 0 to 1 */
export function noise(x, y) {
  const [i, j] = [floor(x), floor(y)];
  const [u, v] = [x - i, y - j];
  const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return (lattice(i, j) * (1 - a) + lattice(i + 1, j) * a) * (1 - b) + (lattice(i, j + 1) * (1 - a) + lattice(i + 1, j + 1) * a) * b;
}
export const cloud = (x, y) => noise(x, y) * .5 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .2;

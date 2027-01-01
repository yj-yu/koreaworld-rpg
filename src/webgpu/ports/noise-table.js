// The shaders of the ground, the roads and the walls are full of one soft noise, trN(p) and gdN(p): up to some fifty times for a pixel. Each
// asks for four random numbers and works all of them out. The numbers repeat every 1024 steps, so here they lie in a picture and
// the graphics card reads the four with one textureGather. WebGL 2 has no such read and keeps working them out.
import { sampler, texture, wgslFn } from 'three/tsl';
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat, RepeatWrapping } from 'three/webgpu';

export const SIDE = 1024;
export const NOISE = new Set(['trN', 'gdN']);
// A shader may read 16 pictures, and those for shadows, sky and light come on top of its own. The paved squares name 11 and are
// full. The ground (9) and the roads (6) have room for the table.
export const ROOM = 10;

// trH and gdH of data/shaders/streamer-shaders, with 32 bits like the graphics card.
const f = Math.fround, part = v => f(v - Math.floor(v));
export function hash(x, y) {
  const a = part(f(x * f(127.1))), b = part(f(y * f(311.7))), d = f(f(a * f(a + f(34.23))) + f(b * f(b + f(34.23))));
  return part(f(f(a + d) * f(b + d)));
}
let table;
function picture() {
  const data = new Uint16Array(SIDE * SIDE);
  for (let y = 0, i = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) data[i++] = DataUtils.toHalfFloat(hash(x, y));
  const t = new DataTexture(data, SIDE, SIDE, RedFormat, HalfFloatType);
  // Nothing is blended by the card, but Three gives a picture without a filter no sampler, and the gather needs one.
  t.name = 'noise'; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true;
  return texture(t);
}
// The place asked for is the corner where the four texels meet. Its answer goes round from the lower left: the next row first.
const read = wgslFn(`fn noiseRead(t: texture_2d<f32>, s: sampler, p: vec2<f32>) -> f32 {
  let i = floor(p); let f = p - i; let k = f * f * (3. - 2. * f);
  let four = textureGather(0, t, s, (i + 1.) / ${SIDE}.);
  let row = mix(four.wz, four.xy, k.y);
  return mix(row.x, row.y, k.x);
}`);
export const noise = p => { table ||= picture(); return read(table, sampler(table), p); };

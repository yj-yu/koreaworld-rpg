// The three uniforms of the ground shader (the `paddy` parts of data/shaders/streamer-shaders/terrain.0.glsl and terrain.1.glsl), 46 vectors in all, no texture.
//   uPad[0]     first block of the map in x and z, 1: paddies on, 1: blocks beyond the map are guessed
//   uPad[1]     share of level blocks with rice, of barley and of ryegrass beyond the map, and what ../dryfield/index.js says of the rest
//   uPad[2]...  12 vectors with the looks of the dry fields (../dryfield/palette.js)
//   uPadMap     SIDE by SIDE blocks round the player, 16 bits each (blocks.js)
//   uPadLook    27 looks of 8 bytes: for each crop its eight draws and their mean: root of red, green and blue, water, rows, straw, height, clods
// src/streamer.js makes them, all zero, which leaves every ground as it was.
import { DRAWS } from './calendar.js';
import { groundOf } from './look.js';

export const SIDE = 12;
export const LOOKS = DRAWS + 1;
const byte = v => Math.round(255 * Math.max(0, Math.min(1, v)));
const word = (a, b, c, d) => (byte(a) | byte(b) << 8 | byte(c) << 16 | byte(d) << 24) >>> 0;

/** First block of the map round x (or z), in blocks of `cell` metres */
export const firstBlock = (x, cell) => Math.round(x / cell) - SIDE / 2;

function mean(looks) {
  const of = f => looks.reduce((n, l) => n + f(l), 0) / looks.length;
  return {
    colour: [0, 1, 2].map(k => of(l => l.colour[k])), water: of(l => l.water), rows: of(l => l.rows), swath: of(l => l.swath), tall: of(l => l.tall), clods: of(l => l.clods),
  };
}

/** Writes the stands of standsOf() into uPadLook */
export function writeLooks(out, stands) {
  stands.forEach((crop, c) => {
    const looks = crop.map(groundOf);
    [...looks, mean(looks)].forEach((l, k) => {
      const at = (c * LOOKS + k) * 2;
      out[at] = word(...l.colour.map(Math.sqrt), l.water);
      out[at + 1] = word(l.rows, l.swath, l.tall, l.clods);
    });
  });
}

/** Reads one look back, as the shader does */
export function readLook(data, crop, draw) {
  const at = ((crop - 1) * LOOKS + draw) * 2;
  const [a, b] = [data[at], data[at + 1]];
  const part = (w, k) => (w >>> 8 * k & 255) / 255;
  return { colour: [0, 1, 2].map(k => part(a, k) ** 2), water: part(a, 3), rows: part(b, 0), swath: part(b, 1), tall: part(b, 2), clods: part(b, 3) };
}

/** Writes the codes of SIDE by SIDE blocks, z by z. Answers whether anything changed */
export function writeMap(out, codes) {
  let changed = false;
  for (let k = 0; k < codes.length; k += 2) {
    const v = (codes[k] | codes[k + 1] << 16) >>> 0;
    if (out[k >> 1] !== v) changed = true;
    out[k >> 1] = v;
  }
  return changed;
}

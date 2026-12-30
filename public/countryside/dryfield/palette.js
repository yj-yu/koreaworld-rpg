// The looks of the dry fields for the ground shader: two sets of twelve in uPad[2] to uPad[13], behind the two vectors of the paddies. One set belongs to one mix of
// regions.js, so that a county border can run through the view without the fields on either side changing.
// A look is two whole numbers of 24 bits, which a highp float holds exactly:
//   root of red, green and blue, 8 bits each   |   height of the plants, contrast of the ridges, film in sight, distance of the rows (to FAR metres), 6 bits each
import { SLOTS } from './regions.js';

export const SETS = 2;
export const FROM = 8; // floats before the first look
export const LENGTH = FROM + SETS * SLOTS * 2;
export const FAR = 2.4;
const NEARER = 260; // metres a new mix has to be nearer than one that is in use

/** The nearest distance of rows that the shader knows: plants keep to it */
export const knownPitch = pitch => Math.round(63 * pitch / FAR) / 63 * FAR;

const bits = (v, n) => Math.round((2 ** n - 1) * Math.max(0, Math.min(1, v)));

export function writeLook(out, set, slot, { colour, tall, ridge, film, pitch }) {
  const at = FROM + (set * SLOTS + slot) * 2;
  const [r, g, b] = colour.map(v => bits(Math.sqrt(v), 8));
  out[at] = r | g << 8 | b << 16;
  out[at + 1] = bits(tall, 6) | bits(ridge, 6) << 6 | bits(film, 6) << 12 | bits(pitch / FAR, 6) << 18;
}

/** Reads a look back as the shader does */
export function readLook(data, set, slot) {
  const at = FROM + (set * SLOTS + slot) * 2;
  const [a, b] = [data[at], data[at + 1]];
  const six = k => (b >> 6 * k & 63) / 63;
  return { colour: [0, 1, 2].map(k => ((a >> 8 * k & 255) / 255) ** 2), tall: six(0), ridge: six(1), film: six(2), pitch: six(3) * FAR };
}

/**
 * Which mixes hold the two sets. held: [name or null, name or null] so far, near: Map of the mixes in sight -> metres to their nearest block.
 * A mix keeps its place for as long as it is in sight and no two others are clearly nearer.
 */
export function chooseSets(held, near) {
  const cost = name => near.get(name) - (held.includes(name) ? NEARER : 0);
  const best = [...near.keys()].sort((a, b) => cost(a) - cost(b)).slice(0, SETS);
  const out = held.map(name => (best.includes(name) ? name : null));
  for (const name of best) if (!out.includes(name)) out[out.indexOf(null)] = name;
  return out;
}

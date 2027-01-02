// Pens of the zoos outside Seoul as outlines [x, z, x, z, ...] for public/props/block-yards.js, which would lay park paths, seats, lamps and stalls in them.
import { decodeZoo } from './format.js';

export const penYards = data => data.zoos.flatMap(z => decodeZoo(z).pens.map(p => p.outline.flat()));

/** Asked for once, with the first tile outside Seoul; without the file nothing is kept clear */
export async function loadPenYards() {
  const r = await fetch(new URL('data/country/zoos.json', document.baseURI));
  return r.ok ? penYards(await r.json()) : [];
}

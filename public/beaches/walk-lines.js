// The sand of the beaches as walks for the street crowd: public/npc/npc.js gives the lines to promChains (regional-crowd.js), which lets citizens stroll along the
// back of the beach and near the water, many on summer evenings and few in winter (promSeason there).
// ESTIMATED: where they walk. Most keep to the firm sand near the water; on a wide beach others pass behind the rows of parasols (plan.js: 15 to 27 m from the water).
import { hash } from '../nature/kit.js';
import { frame, read } from './places.js';

const OWN = new Set(['ilsan']); // has a walk of its own in public/props/promenades.json, like those of public/beach/
const STEP = 30;
const STRAY = 1.6; // metres: people do not walk in a line
const WET = [4.5, 8, 11.5]; // metres from the water
const DRY = [30, 34.5];
const ROWS = 44; // metres of sand from which on there is room behind the rows

/** [{ P: [[x, z], ...], water: 1 (the sea is to the right of the way), beach: 1, lanes: [metres to the sea side] }] */
export function walkLines(beaches) {
  return beaches.filter(b => !OWN.has(b.id) && b.long > 90 && !b.has('pebble')).map(b => {
    const ways = b.wide < ROWS ? WET : [...WET, ...DRY];
    const back = ways.at(-1) + 2;
    const n = Math.ceil(b.long / STEP);
    return { P: Array.from({ length: n + 1 }, (_, i) => { const f = frame(b, b.long * i / n); const d = back + (hash(b.index, i, 3) - .5) * 2 * STRAY; return [f.x + f.nx * d, f.z + f.nz * d]; }), water: 1, beach: 1, lanes: ways.map(d => back - d) };
  });
}

export const load = async () => walkLines(read(await fetch(new URL('data/country/beaches.json', document.baseURI)).then(r => r.json())));

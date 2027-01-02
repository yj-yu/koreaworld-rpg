// Outlines [x, z, x, z, ...] of the buildings of the Han river parks that have a shape of their own (public/data/hangang-park-houses.json) and are no longer
// in the chunks, with 2 m before the door: what is planted or set up in the parks keeps clear of them (build-han-park-trees.mjs, nature/han-park.mjs).
import fs from 'node:fs';
export const PARK_HOUSES = JSON.parse(fs.readFileSync(new URL('../../public/data/hangang-park-houses.json', import.meta.url), 'utf8')).houses
  .map(([x, z, ux, uz, a, b]) => [[-a, -b - 2], [a, -b - 2], [a, b], [-a, b]].flatMap(([s, t]) => [x + ux * s - uz * t, z + uz * s + ux * t]));

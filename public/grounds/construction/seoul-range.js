// When the building sites of Seoul are fetched: metres from the middle of each redevelopment zone at which its cranes, and what stands on its ground, begin to load.
// A catalog for followParks (../../lib/park-range.js). The sites themselves: seoul.js
import { ZONES } from './seoul-zones.js';

const FAR = 480 + 65 + 60;  // reach of skyline.js, a jib, and room to prepare
const NEAR = 210 + 35 + 60; // reach of theme.js, half a piece of hoarding, and room to prepare

export const SEOUL_SITES = Object.fromEntries(Object.entries(ZONES).flatMap(([zone, [x, z, r]]) => [
  ['seoul-site-far-' + zone, [r + FAR, () => import('./seoul.js').then(m => m.skyline(zone)), { x, z }]],
  ['seoul-site-' + zone, [r + NEAR, () => import('./seoul.js').then(m => m.yard(zone)), { x, z }]],
]));

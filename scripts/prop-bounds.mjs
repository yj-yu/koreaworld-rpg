// Only coarse bounds go into the client. Keep the full outlines in their
// original public modules, using the same anchors as each layer's near test.
import { EXPO_SITES } from '../public/props/expo-site-data.js';
import { WETLANDS } from '../public/props/wetlands-data.js';
import { SKYWALKS } from '../public/props/skywalks-data.js';
import { CIVIC_SQUARES } from '../public/props/civic-squares-data.js';
import { TERMINAL_BAYS } from '../public/props/terminal-bays-data.js';
import { JEJU_HARBOUR } from '../public/props/jeju-harbour-data.js';
import { MOUNTAIN_SITES } from '../public/props/mountain-sites-data.js';
import { anchors } from '../public/props/mountain-sites.js';
import { districtPropBounds } from './prop-district-bounds.mjs';

function bounds(coords) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < coords.length; i += 2) {
    x0 = Math.min(x0, coords[i]);
    x1 = Math.max(x1, coords[i]);
    z0 = Math.min(z0, coords[i + 1]);
    z1 = Math.max(z1, coords[i + 1]);
  }
  if (![x0, z0, x1, z1].every(Number.isFinite)) throw Error('Invalid regional prop bounds');
  // Cover the largest view radius (1500 m), tile edges and approach time.
  const pad = 3000;
  return [Math.floor(x0 - pad), Math.floor(z0 - pad), Math.ceil(x1 + pad), Math.ceil(z1 + pad)];
}
const polygon = row => bounds(row[1]);
const points = list => bounds(list.flatMap(([x, z]) => [x, z]));

export const propBounds = {
  ...districtPropBounds(bounds),
  'expo-site.js': EXPO_SITES.map(polygon),
  'wetlands.js': WETLANDS.map(r => bounds([...r[1], ...r[2], ...r[9]].flat())),
  'skywalks.js': SKYWALKS.map(r => points([r[2], r[4]])),
  'civic-squares.js': CIVIC_SQUARES.map(polygon),
  'terminal-bays.js': TERMINAL_BAYS.map(polygon),
  'mountain-sites.js': MOUNTAIN_SITES.map(r => points(anchors(r))),
  'jeju-harbour.js': [points([...JEJU_HARBOUR.berths, ...JEJU_HARBOUR.terms])],
};

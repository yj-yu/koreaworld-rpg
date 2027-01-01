// Safari World and Lost Valley as one model, so that together they cost one draw. The ropeways (ropeways.mjs) and the vehicles (tour-vehicles.mjs) are parts
// of the rides; here is only the clear ground under the ropes. The animals: public/countryside/animals/safari/.
import { FIELDS } from '../../../public/countryside/animals/safari/places.js';
import { latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { builder } from './kit.mjs';
import { STATION, lostValley, stationTop } from './lost-valley.mjs';
import { circle, place } from './plan.mjs';
import { underRopes } from './ropeways.mjs';
import { ROCKS } from './safari-layout.mjs';
import { safariWorld } from './safari-world.mjs';
import { AT, safariRoad, valleyRoad } from './tour-routes.mjs';

const at = place(...AT), near = ([x, z]) => [+(x - AT[0]).toFixed(1), +(z - AT[1]).toFixed(1)];
// Outlines 614628767 and 614628768 of OpenStreetMap together, without the houses at the west end and the Amazon Express.
const OUTLINE = [[345, 251], [388, 247], [470, 249], [528, 257], [540, 244], [548, 226], [544, 190], [556, 174], [600, 166], [644, 171], [700, 197], [735, 211], [748, 240], [762, 255], [814, 271], [822, 288], [812, 310], [752, 321], [736, 345], [672, 346], [586, 364], [486, 331], [400, 312], [345, 312]];
/** Clear circles over the roads and the fields: the wood stays everywhere else */
const clearings = () => [
  ...[safariRoad(), valleyRoad()].flatMap(({ P }) => P.filter((_, i) => i % 5 === 0).map(([x, , z]) => [+x.toFixed(1), +z.toFixed(1), 7])),
  ...underRopes(), ...FIELDS.map(f => [...near(f.at), Math.round(f.r * .8)]), ...ROCKS.map(r => [...near(r.at), Math.ceil(r.r + 1)]),
];
/** Grass over the whole outline, in world metres: the land cover of the game has paved ground here, the satellite picture shows grass and wood */
const lawn = () => { const [X, Z] = latLonToXZ(at.lat, at.lon); return OUTLINE.map(near).map(([x, z]) => [Math.round((X + x) * 10) / 10, Math.round((Z + z) * 10) / 10]); };
export const safaris = {
  build() { const b = builder(2013); safariWorld(b); lostValley(b); return b; },
  site: () => ({
    id: 'everland-safaris', name: '에버랜드 사파리월드와 로스트밸리', en: 'Everland Safari World and Lost Valley', ...at, maxTris: 24000,
    footprint: OUTLINE.map(near), trees: clearings(), lawn: lawn(),
    coll: [{ pts: STATION.map(p => p.map(v => +v.toFixed(2))), h: +stationTop().toFixed(2) }, ...ROCKS.map(({ at: p, r, h }) => { const [x, z] = near(p); return { pts: circle(r * .82, 7, x, z).map(q => q.map(v => +v.toFixed(2))), h: +(safariRoad().g(x, z) + h).toFixed(2) }; })],
    notes: 'Original procedural model by scripts/regional-landmarks/everland/safaris.mjs, safari-world.mjs and lost-valley.mjs, ropeways by ropeways.mjs, vehicles by tour-vehicles.mjs in the same folder. Course of the roads, the waterway, the outlines and the station: OpenStreetMap (ODbL) ways 614628742, 614628751, 614628754, 614628761, 614628743, 614628744, 614628757, 614628767, 614628768. Lost Valley of 2013 with an amphibious vehicle for forty: https://news.samsungcnt.com/en/?p=1548. Ropeways: ways 474098693 and 1394470096; Human Sky of 1988 with two seats on a chair and three pylons: https://www.remontees-mecaniques.net/bdd/reportage-6299.html; Sky Cruise with five pylons: reportage-6294 there. Estimates: places and heights of the pylons, gauge, sag, landings, the number of cars (half of the real ones), and that the cars stay on the rope in the stations; heights, gates, fences, rocks, pools, shelters, platforms, colours, the last corner of the bus road, the way back from the water, and where the water ends, 45 m before the mapped one because the ground of the game climbs there. No logos or lettering.',
  }),
};

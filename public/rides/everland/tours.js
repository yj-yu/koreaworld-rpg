// The slow rides that show the park: the bus through Safari World, the amphibious vehicle of Lost Valley and the two ropeways.
// Entries as in ways.js and list.js. The animals beside the roads: public/countryside/animals/safari/.
import { rows } from './turning.js';
import { AMPHIBIAN, BUS, CABIN, CHAIR, rowZ } from './tour-sizes.js';
import { STILL, about } from './turns.js';

const benches = V => part => rows(part, Array.from({ length: V.rows }, (_, i) => rowZ(V, i)), [-V.outer, -V.inner, V.inner, V.outer], V.seat);
// two benches of four that look at each other
const cabin = part => [1, -1].flatMap(s => [-.6, -.2, .2, .6].map(x => ({ part, p: [x, CABIN.seat, -s * .52], q: s > 0 ? STILL : about(Math.PI) })));

/** `spread`: the cars hang evenly over the whole round, so all of them are on their way at once */
export const TOUR_WAYS = {
  safaribus: { at: 'everland-safaris', cars: 1, runs: 2, seats: benches(BUS) },
  boatvalley: { at: 'everland-safaris', cars: 1, runs: 2, seats: benches(AMPHIBIAN) },
  skycruise: { at: 'everland-safaris', cars: 11, spread: true, seats: cabin },
  humansky: { at: 'everland-safaris', cars: 20, spread: true, seats: part => rows(part, [0], [-.27, .27], CHAIR.seat) },
};
/** From the first cabin on, everything in the file belongs to a ropeway: mesh.js */
export const HUNG = 'skycruise';
/** Ropes, pylons and landings stand still, but are kept with the moving parts: so they cost no draw of their own. p: metres from the anchor of `at` */
export const FIXED = [{ name: 'ropes-skycruise', at: 'everland-safaris', p: [-560, 0, -210] }, { name: 'ropes-humansky', at: 'everland-safaris', p: [-356, 0, -285] }];
export const TOURS = [
  { name: '사파리월드', kinds: ['safaribus', 'safaribus#1'], gate: 'start', r: 11, icon: '🦁' },
  { name: '로스트밸리', kinds: ['boatvalley', 'boatvalley#1'], gate: 'start', r: 11, icon: '🦒' },
  { name: '스카이크루즈', kinds: ['skycruise'], gate: 'start', r: 9, icon: '🚡' },
  { name: '휴먼스카이', kinds: ['humansky'], gate: 'start', r: 9, icon: '🚡' },
];

// The tracks of the map: roller coasters in one or more pieces, the coaster and slide on the mountain, the pedal monorail, luge tracks and the sliding centre.
// Pieces are named here by the first digits of their id. Where one can sit in a coaster of the game already (Everland, public/models/heroes) none is made.
import { readGrounds } from '../source.mjs';
import { placesOf } from './places.mjs';
import { far, join } from './way.mjs';

// type: how it is built, see public/grounds/rides/coaster/. high: metres of the lift of a coaster, ESTIMATED from the length of its track and the speed its loops need. braking: metres of brakes, if more than usual
const TRACKS = [
  { type: 'coaster', high: 34, pieces: ['5387df97', '72a84c23'] },
  { type: 'coaster', high: 30, pieces: ['cff58ae4', 'e958b78d'] },
  { type: 'coaster', high: 50, braking: 44, pieces: ['51ca8c13', 'bcc76553', 'eac39543'] },
  { type: 'small', pieces: ['c37e9085'] },              // one of a children's park, driven all the way
  { type: 'alpine', pieces: ['9a9ff97d'] },             // rails near the ground, down a mountain
  { type: 'tube', pieces: ['32956a13'] },               // a slide in a steel tube beside it
  { type: 'pedal', pieces: ['7a46d3d3'] },              // cars with pedals on one beam
];
/** Tracks of the map that are not built, and why */
export const LEFT = {
  '15f06542': 'game', '16f8aa6e': 'game', '3199e90d': 'game', '50eb25b2': 'game', '72ade29a': 'game', '79a8c488': 'game', '9d5a387b': 'game',
  d205994c: 'game', d4ae9a5e: 'game', ef80530c: 'game', fd2726fc: 'game', fd2ffbc7: 'game', // models of Everland
  f7ac5929: 'open', // 180 m that do not come back, in a park for karts: not a coaster
  df4c7d20: 'train', // a bridge of a road train
};

const short = id => id.slice(0, 8);

/** [{ id, type, points, closed }] */
export function readTracks() {
  const { items } = readGrounds('coasters');
  const by = new Map(items.map(i => [short(i.id), i]));
  return TRACKS.map(({ pieces, ...built }) => {
    const parts = pieces.map(p => by.get(p));
    if (parts.some(p => !p)) throw new Error('a piece of a track is not in the map any more: ' + pieces);
    const points = join(parts.map(p => p.points));
    const closed = far(points[0], points.at(-1)) < 8;
    return { ...built, id: parts[0].id, closed, points: far(points[0], points.at(-1)) < .5 ? points.slice(0, -1) : points };
  });
}

/** Every mapped coaster and bridge is built, a bridge of a luge, or left out for a reason */
export function countTracks() {
  const { items } = readGrounds('coasters');
  const built = new Set(TRACKS.flatMap(t => t.pieces));
  const why = i => (built.has(short(i.id)) ? 'built' : LEFT[short(i.id)] || (i.tags.attraction === 'summer_toboggan' ? 'bridge of a luge' : 'not decided'));
  return items.reduce((c, i) => ({ ...c, [why(i)]: (c[why(i)] || 0) + 1 }), {});
}

const key = p => p.map(v => Math.round(v * 2)).join();

/** The luge tracks: pieces between junctions. bridge: it is one in the map */
export function readLuges() {
  const bridges = new Set(readGrounds('coasters').items.filter(i => i.kind === 'bridge' && i.tags.attraction === 'summer_toboggan').map(i => [key(i.points[0]), key(i.points.at(-1))].sort().join('/')));
  return readGrounds('courses').items.map(({ id, points }) => ({ id, points, bridge: bridges.has([key(points[0]), key(points.at(-1))].sort().join('/')) }));
}

/** The track of the sliding centre and the way from its lower start */
export const readIce = () => placesOf('ice').map(({ id, points }) => ({ id, points }));

// Guideposts and what is there to read. MEASURED: place, the ways that leave from a guidepost, names. ESTIMATED: the form of the boards and their size.
import { NOTE } from '../../../../public/grounds/points/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { onBuilding } from '../clear.mjs';
import { toWay, turned } from './turn.mjs';
import { wordsOf } from './words.mjs';

const FOREST = 1;
const AREA = 5000; // metres: the posts of one square of the land are of one type, as one office has put them up
const MOST = 4;    // arms on a post
const OFFICE = new Set(['office', 'visitor_centre', 'cinema', 'terminal', 'waterfall']);
const BY_TYPE = {
  history: 'heritage', nature: 'nature', plants: 'nature', wildlife: 'nature', geography: 'nature', climate: 'nature', geology: 'nature', map: 'map', hiking: 'trail', notice: 'board', board: 'board',
  welcome_sign: 'board', tourism: 'map', information: 'board',
};
const SIZES = { board: [1.5, .5, 2], map: [2, .7, 2.3], heritage: [1.3, .5, 1.5], nature: [.9, .5, .95], trail: [1.4, .5, 2.2], marker: [.2, .2, 1.3] };

function formOf({ tags, cover, name = '', seed }) {
  const { information, board_type: type } = tags;
  if (information === 'route_marker' || information === 'marker') return 'marker';
  if (information === 'map' || /안내도|지도|map/i.test(name)) return 'map';
  if (BY_TYPE[type]) return BY_TYPE[type];
  if (tags.historic || /유적|문화재|문화유산|사적|고분|서원|향교|산성|석탑|사지/.test(name)) return 'heritage';
  if (cover === FOREST) return seed(1) < .5 ? 'trail' : seed(1) < .8 ? 'map' : 'nature';
  return seed(1) < .55 ? 'board' : seed(1) < .8 ? 'map' : 'nature';
}

function guide(item, { room }) {
  const { x, z, tags, arms, name, seed } = item;
  if (room.course(x, z, 25)) return { why: 'drawn by the marked courses of the national parks' };
  const at = room.fit(x, z, .3, 3);
  if (!at) return { why: 'no room' };
  const all = [];
  for (let i = 0; i < arms.length && all.length < MOST; i += 2) all.push(arms[i]);
  if (!all.length) return { why: 'no way beside it' };
  const type = tags.material === 'wood' ? 0 : Math.floor(hash(Math.floor(x / AREA), Math.floor(z / AREA), 97) * 4);
  return { kind: 'guide', x: at[0], z: at[1], yaw: toWay(item, at), wide: .3, deep: .3, high: 2.3, look: type + 4 * Math.floor(seed(4) * 8), notes: NOTE.size, more: all, name: wordsOf(name) };
}

export function information(item, places) {
  const { x, z, points, tags, name, seed } = item;
  const { room } = places;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (OFFICE.has(tags.information) || tags.building || /안내소|센터|쉼터/.test(name || '')) return { why: 'an office' };
  if (/에어건/.test(name || '')) return { why: 'not a sign' };
  if (tags.board_type === 'public_transport') return { why: 'at a stop of the game' };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  if (points.length > 2) return { why: 'the outline of a place' };
  if (tags.information === 'guidepost' || tags.information === 'guidepost,_map') return guide(item, places);
  if (room.course(x, z, 12)) return { why: 'drawn by the marked courses of the national parks' };
  if (room.heritage(x, z, 25)) return { why: 'at a registered heritage with a board of its own' };
  const kind = formOf(item);
  const [wide, deep, high] = SIZES[kind];
  const { yaw, told } = turned(item, toWay);
  const at = room.fit(x, z, kind === 'marker' ? .25 : [yaw, wide, deep], 3);
  if (!at) return { why: 'no room' };
  return { kind, x: at[0], z: at[1], yaw, wide, deep, high, look: Math.floor(seed(9) * 64), notes: NOTE.size + (told ? NOTE.told : 0), name: wordsOf(name) };
}

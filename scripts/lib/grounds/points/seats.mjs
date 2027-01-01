// Benches. MEASURED: place, a back and the material where they have a tag, the length of those mapped as a line or outline. ESTIMATED: the rest; 0.6 m for each seat
import { packPoints } from '../../../../public/grounds/format.js';
import { NOTE } from '../../../../public/grounds/points/format.js';
import { onBuilding, onRoad } from '../clear.mjs';
import { area, lengthOf, smallestRect } from '../shapes.mjs';
import { outlook, turned } from './turn.mjs';

const FOREST = 1;
const SEAT = .6;
const LONGEST = { point: 6, strip: 60, outline: 9 };
const MATERIAL = { wood: 0, plastic: 1, mixed: 0, metal: 2, steel: 2, aluminium: 2, stone: 3, concrete: 3 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Material in the first two bits, shade above */
function lookOf(tags, seed, stone) {
  const material = stone ? 3 : MATERIAL[tags.material] ?? (seed(3) < .8 ? 0 : seed(3) < .9 ? 1 : 2);
  return material + 4 * Math.floor(seed(4) * 8);
}

function form({ tags, cover, seed }) {
  const stone = MATERIAL[tags.material] === 3;
  if (tags.backrest === 'yes') return 'bench';
  if (stone) return 'block';
  if (tags.backrest === 'no') return !tags.material && seed(1) < .15 ? 'block' : 'stool';
  return seed(1) < (cover === FOREST ? .5 : .72) ? 'bench' : seed(1) < .9 ? 'stool' : 'block';
}

/** Along a line of the map */
function strip({ points, tags, seed }, { room }) {
  if (lengthOf(points) > LONGEST.strip) return { why: 'the outline of a place' };
  const [x, z] = [0, 1].map(k => Math.round((Math.min(...points.map(p => p[k])) + Math.max(...points.map(p => p[k]))) * 5) / 10);
  if (points.some(p => onBuilding(...p, .1) || onRoad(...p, .1)) || room.clash(x, z, .5)) return { why: 'no room' };
  return { kind: 'strip', x, z, wide: lengthOf(points), deep: .45, high: .45, look: lookOf(tags, seed), notes: 0, more: packPoints(points, x, z) };
}

/** Round trees where the outline is as wide as long, else a long block */
function outlined({ points, tags, seed }, { room }) {
  const box = smallestRect(points);
  if (!box || box.long > LONGEST.outline || box.long < .8) return { why: 'the outline of a place' };
  const round = box.wide > 1.5 && box.wide > box.long * .75;
  const [wide, deep] = round ? [box.wide, box.wide] : [box.long, clamp(box.wide, .4, 1.2)];
  const at = room.fit(box.x, box.z, round ? wide / 2 : [box.yaw, wide, deep], 1.5);
  if (!at) return { why: 'no room' };
  return { kind: round ? 'round' : tags.backrest === 'yes' ? 'bench' : 'block', x: at[0], z: at[1], yaw: box.yaw, wide, deep: tags.backrest === 'yes' ? .6 : deep, high: .45, look: lookOf(tags, seed, true), notes: 0 };
}

export function bench(item, { room }) {
  const { x, z, points, tags, seed } = item;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  if (room.river(x, z, 4)) return { why: 'drawn by the river parks' };
  if (points.length === 2 || (points.length > 2 && Math.abs(area(points)) < .1)) return strip(item, { room });
  if (points.length > 2) return outlined(item, { room });
  const kind = form(item);
  const { yaw, told } = turned(item, outlook);
  const seats = Number(tags.seats);
  const wide = clamp((seats || (kind === 'block' ? 2.5 : 2.8)) * SEAT, .8, LONGEST.point);
  const deep = kind === 'bench' ? .6 : .45;
  const at = room.fit(x, z, [yaw, wide, deep], 2.4);
  if (!at) return { why: 'no room' };
  return { kind, x: at[0], z: at[1], yaw, wide, deep, high: .45, look: lookOf(tags, seed, kind === 'block'), notes: (seats ? 0 : NOTE.size) + (told ? NOTE.told : 0) };
}

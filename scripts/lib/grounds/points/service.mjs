// Bins, bicycle racks, charging bays, post boxes and machines. MEASURED: place, how many bicycles or cars where the map says so, the outline of some bicycle parks.
import { readFileSync } from 'node:fs';
import { NOTE } from '../../../../public/grounds/points/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { onBuilding } from '../clear.mjs';
import { smallestRect } from '../shapes.mjs';
import { places } from './place.mjs';
import { toWay, turned } from './turn.mjs';

const RACK = { apart: .75, deep: 1.9, longest: 9, usual: 8 }; // metres between two stands: one bicycle on each side of them. ESTIMATED: how many
const BAY = [2.6, 5.4];  // metres of a charging bay: 2.5 by 5 m (주차장법 시행규칙, article 3) with its lines
const BINS = { apart: 6, area: 1500 }; // metres round a bin that is one of a row in the map: one or two boxes stand for all; metres of an area with bins of one type
const MACHINES = { parking_tickets: 'paystation' };
const INDOORS = new Set(['public_transport_tickets', 'fuel', 'newspapers', 'trading_cards', 'parcel_pickup', 'flowers', 'cigarettes']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seen = (item, room) => room.taken(item.x, item.z) || (onBuilding(item.x, item.z) ? 'the building stands' : null);

/** A thing with a front, set free of the path and turned to it */
function facing(item, room, kind, [wide, deep, high], reach = 3) {
  const { yaw, told } = turned(item, toWay);
  const at = room.fit(item.x, item.z, [yaw, wide, deep], reach);
  if (!at) return { why: 'no room' };
  return { kind, x: at[0], z: at[1], yaw, wide, deep, high, look: Math.floor(item.seed(9) * 64), notes: NOTE.size + (told ? NOTE.told : 0) };
}

export function bin(item, { room, near }) {
  const why = seen(item, room);
  if (why) return { why };
  if (item.tags.landuse) return { why: 'a works' };
  if (near.bin(item.x, item.z, BINS.apart)) return { why: 'one of a row of bins' };
  const type = Math.floor(hash(Math.floor(item.x / BINS.area), Math.floor(item.z / BINS.area), 95) * 4);
  const made = { wood: 0, plastic: 2, metal: 1 }[item.tags.material] ?? type;
  const thing = facing(item, room, 'bin', [.6, .45, 1]);
  return thing.why ? thing : { ...thing, look: made + 4 * (thing.look >> 2) };
}

export const postbox = (item, { room }) => {
  const why = seen(item, room);
  return why ? { why } : facing(item, room, 'postbox', [.5, .45, 1.35]);
};

export function machine(item, { room }) {
  const why = seen(item, room);
  if (why) return { why };
  if (INDOORS.has(item.tags.vending)) return { why: 'indoors or part of a shop' };
  const kind = MACHINES[item.tags.vending] || 'vending';
  return facing(item, room, kind, kind === 'vending' ? [1.1, .8, 1.85] : [.5, .4, 1.6]);
}

/** A row of stands, or several one behind the other where the outline of the map has room for them */
export function rack(item, { room }) {
  const { points, tags, seed } = item;
  const why = seen(item, room);
  if (why) return { why };
  if (tags.building || ['building', 'lockers', 'shed'].includes(tags.bicycle_parking)) return { why: 'a building' };
  const box = points.length > 2 ? smallestRect(points) : null;
  const capacity = Number(tags.capacity);
  const stands = capacity ? Math.ceil(capacity / 2) : RACK.usual * (.6 + .6 * seed(2));
  const make = (x, z, yaw, wide, reach) => {
    const at = room.fit(x, z, [yaw, wide, RACK.deep], reach);
    return at && { kind: 'rack', x: at[0], z: at[1], yaw, wide, deep: RACK.deep, high: .8, look: Math.floor(seed(9) * 64), notes: capacity || box ? 0 : NOTE.size };
  };
  if (box && box.long > 60) return { why: 'the outline of a place' };
  if (!box || box.long < 2.5) {
    const { yaw } = turned(item, toWay);
    const wide = clamp(stands * RACK.apart, 1.5, RACK.longest);
    return make(item.x, item.z, yaw, wide, 4) || make(item.x, item.z, yaw, Math.min(wide, 3), 6) || { why: 'no room' };
  }
  const [n, m] = [Math.ceil(box.long / RACK.longest), Math.max(1, Math.floor(box.wide / (RACK.deep + 1.6)))];
  const wide = Math.min(RACK.longest, box.long / n) - .3;
  const [s, c] = [Math.sin(box.yaw), Math.cos(box.yaw)];
  const all = [];
  for (let i = 0; i < Math.min(n, 4); i++) {
    for (let j = 0; j < Math.min(m, 3); j++) {
      const [u, v] = [((i + .5) / n - .5) * box.long, ((j + .5) / m - .5) * box.wide];
      const row = make(box.x + c * u + s * v, box.z - s * u + c * v, box.yaw, Math.max(1.5, wide), 1);
      if (row) all.push(row);
    }
  }
  return all.length ? { all } : { why: 'no room' };
}

/** Filling stations and charging bays that the game has at the roadside (public/traffic-ext/fuel-stations.js) */
export function readStations() {
  return places(['fuel-stations.bin', 'fuel-osm.bin'].flatMap(name => {
    const b = readFileSync(new URL('../../../../public/data/' + name, import.meta.url));
    return Array.from({ length: b.readUInt32LE(8) }, (_, i) => [b.readInt32LE(12 + i * 11) / 10, b.readInt32LE(16 + i * 11) / 10]);
  }));
}

export function charger(item, { room, stations }) {
  const { x, z, points, tags, seed } = item;
  const why = seen(item, room);
  if (why) return { why };
  if (stations(x, z, 70)) return { why: 'the game has a station there' };
  if (tags.building || /kg|kW/i.test(tags.capacity || '') && /kg/.test(tags.capacity)) return { why: 'a building' };
  const box = points.length > 2 ? smallestRect(points) : null;
  if (box && box.long > 45) return { why: 'the outline of a place' };
  const told = Number(tags.capacity);
  const { yaw } = turned(item, toWay);
  for (let n = clamp(told || 1 + Math.floor(seed(2) * 3), 1, 4); n > 0; n--) {
    const size = [yaw, n * BAY[0], BAY[1] + 1];
    const at = room.fit(box?.x ?? x, box?.z ?? z, size, 6);
    if (at) return { kind: 'charger', x: at[0], z: at[1], yaw, wide: size[1], deep: size[2], high: 1.8, look: Math.floor(seed(9) * 64), notes: told ? 0 : NOTE.size };
  }
  return { why: 'no room' };
}

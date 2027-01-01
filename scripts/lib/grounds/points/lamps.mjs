// The lamps of the map. Most of them stand along main roads, where the game places a row of its own (src/props/streetlight-placement.js: classes 0 to 2, and 3 from 7 m
// on), so only those are kept that stand elsewhere: in parks, on squares and harbours, beside paths and lanes.
import { NOTE } from '../../../../public/grounds/points/format.js';
import { C3_LIT_W } from '../../../../src/props/streetlight-placement.js';
import { hash } from '../../../../public/nature/kit.js';
import { isWet } from '../../country/town-ground.mjs';
import { roadsRound } from '../../country/ground.mjs';
import { onBuilding } from '../clear.mjs';
import { turned } from './turn.mjs';

const ROW = 8;       // metres from the edge of a lit road to the farthest lamp of its row
const WIDE_ROW = 15; // the same where the map says that the lamp belongs to a main road, which is wider there than in the game
const LANE = 10;     // metres to a lane that may have a utility pole with a lamp
const TWIN = 3;      // metres between two places of one lamp
const AREA = 1200;   // metres: lamps in one square of the land are of one type
const MAIN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
const HIGH = { path: 4, lane: 5.5, square: 7 }; // metres. ESTIMATED: park lamps of 3.5 to 4.5 m, lamps of lanes and car parks of 5 to 8 m

export function lamp(item, { room, near }) {
  const { x, z, tags, way, seed } = item;
  const taken = room.taken(x, z);
  if (taken) return { why: taken };
  if (tags.support === 'utility_pole') return { why: 'on a utility pole, which the game places itself' };
  if (tags.support === 'wall_mounted') return { why: 'on a wall' };
  if (onBuilding(x, z)) return { why: 'the building stands' };
  let lane = false;
  for (const q of roadsRound(x, z, WIDE_ROW)) {
    if (q.bridge && q.d < 1) return { why: 'on a bridge' };
    const lit = q.c <= 2 || (q.c === 3 && q.half * 2 >= C3_LIT_W);
    if (lit && !q.bridge && q.d < (MAIN.has(way?.kind) ? WIDE_ROW : ROW)) return { why: 'the row of the game stands there' };
    lane ||= q.c <= 6 && q.d < LANE;
  }
  if (isWet(x, z)) return { why: 'in the water of the game' };
  if (near.lamp(x, z, TWIN)) return { why: 'mapped twice' };
  const at = room.fit(x, z, .3, 2.4);
  if (!at) return { why: 'no room' };
  const { yaw, told } = turned({ ...item, x: at[0], z: at[1], way: way && { ...way, x: x + way.x - at[0], z: z + way.z - at[1] } });
  const walked = !way || way.walk || way.d > 12;
  const place = walked ? 'path' : way.kind === 'service' ? 'square' : 'lane';
  const height = Number(tags.height);
  const high = height >= 2.5 && height <= 12 ? height : HIGH[place];
  const type = Math.floor(hash(Math.floor(x / AREA), Math.floor(z / AREA), 93) * 4);
  const twin = tags.direction?.includes(';') || (place === 'square' && seed(2) < .3);
  return {
    kind: 'lamp', x: at[0], z: at[1], yaw, wide: .3, deep: .3, high, look: type + (twin ? 4 : 0),
    notes: (height ? 0 : NOTE.size) + (told ? NOTE.told : 0) + (lane ? NOTE.lane : 0) + (high > 5 ? NOTE.high : 0),
  };
}

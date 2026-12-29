// Where a single thing can stand: the room of the standing things (../standing/room.mjs), and off what the other groups of grounds, the registered heritage, the marked
// courses of the national parks and the river parks of the game have there already.
import { readFileSync, readdirSync } from 'node:fs';
import * as construction from '../../../../public/grounds/construction/format.js';
import { decodeDam, footprint } from '../../../../public/grounds/dams/format.js';
import * as pits from '../../../../public/grounds/pits/format.js';
import { decode as decodePlot } from '../../../../public/grounds/plots/format.js';
import { ringOf } from '../../../../public/grounds/plots/real.js';
import * as rides from '../../../../public/grounds/rides/format.js';
import { decode as decodeShore } from '../../../../public/grounds/shore/format.js';
import { decodeThing as decodeStanding } from '../../../../public/grounds/standing/format.js';
import * as training from '../../../../public/grounds/training/format.js';
import { O } from '../../korea-cells.mjs';
import { rows } from '../barriers/drawn.mjs';
import { inside } from '../shapes.mjs';
import { createRoom } from '../standing/room.mjs';
import { createSquares } from '../standing/squares.mjs';

const DATA = new URL('../../../../public/', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, DATA)));
const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const rect = (s, [long, wide]) => ringOf({ x: s.x, z: s.z, yaw: s.yaw || 0, long, wide });

/** The islands of Japan that lie within the box of the map: Tsushima, Iki, Hirado, Goto */
export function abroad(x, z) {
  const [lon, lat] = [O.lon + x / O.kx, O.lat - z / O.kz];
  return (lat < 34.9 && lon > 129.05) || (lat < 34.05 && lon > 127.6);
}

/** Outlines on which another group has laid its ground */
export function outlines() {
  return [
    ...rows('plots', decodePlot).map(ringOf),
    ...rows('construction', construction.decode).filter(s => !construction.LINES.has(s.kind)).map(s => rect(s, construction.footprint(s))),
    ...rows('pits', pits.unpack).map(s => rect(s, pits.boxOf(s))),
    ...rows('training', training.unpack).map(s => rect(s, training.boxOf(s))),
    ...rows('shore', decodeShore).map(s => s.stations && [...s.stations.flatMap(p => [p[0], p[1]]), ...s.stations.toReversed().flatMap(p => [p[2], p[3]])]),
    ...rows('dams', decodeDam).map(footprint),
    ...rows('rides', rides.unpack).map(s => (s.kind === 'pool' ? s.points.flatMap(p => [p.x, p.z]) : s.points ? null : rect(s, rides.boxOf(s)))),
  ].filter(Boolean).map(pairs);
}

/** near(x, z, r): one of the places [x, z] of a list lies within r metres */
export function places(list) {
  const squares = createSquares();
  for (const p of list) squares.put(p, p[0], p[1], p[0], p[1]);
  return (x, z, r) => [...squares.near(x, z, r)].some(p => Math.hypot(p[0] - x, p[1] - z) < r);
}

function heritage() {
  const { tile } = json('data/heritage-kr/index.json');
  return readdirSync(new URL('data/heritage-kr/', DATA)).filter(n => /^s_/.test(n)).flatMap(name => {
    const [gx, gz] = name.match(/-?\d+/g).map(Number);
    return json('data/heritage-kr/' + name).map(row => [gx * tile + row[1], gz * tile + row[2]]);
  });
}

export function createPlaces() {
  const room = createRoom();
  for (const s of rows('standing', decodeStanding)) room.put(s.x, s.z, Math.min(s.r, Math.hypot(s.wide, s.deep || .3) / 2));
  const grounds = createSquares();
  for (const P of outlines()) {
    const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
    grounds.put(P, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  }
  const other = (x, z) => [...grounds.near(x, z, 0)].some(P => inside(x, z, P));
  const courses = json('data/nature/mountain-courses.json');
  return {
    ...room,
    heritage: places(heritage()),
    course: places([...courses.posts, ...courses.heads, ...courses.summits]),
    river: places(json('props/river-parks.json').rivers.flatMap(r => r.benches)),
    /** Why the game has the place itself, or null */
    taken: (x, z) => (abroad(x, z) ? 'abroad' : room.taken(x, z) || (other(x, z) ? 'on the ground of another group' : null)),
    /** The place nearest to one, at most reach metres away, at which a circle or a rectangle [yaw, wide, deep] is free */
    fit(x, z, size, reach) {
      const fits = typeof size === 'number' ? (a, b) => room.free(a, b, size) : (a, b) => room.freeRect(a, b, ...size);
      return room.settle(x, z, (a, b) => fits(a, b) && !other(a, b), reach);
    },
  };
}

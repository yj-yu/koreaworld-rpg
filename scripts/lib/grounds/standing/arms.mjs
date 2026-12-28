// The arms of car parks and the frames that keep high vehicles out, across their way. Those near Seoul have their own layers: public/props-ext/lift-gates.js and
// height-bars.js. ESTIMATED: how wide the way is, the booth, the side the box stands on (the right one, if there is room).
import { readFileSync } from 'node:fs';
import { NOTE } from '../../../../public/grounds/standing/format.js';
import { crossed, lie, placer, postFree } from './across.mjs';

const json = name => JSON.parse(readFileSync(new URL('../../../../public/data/' + name, import.meta.url)));
const pairs = L => Array.from({ length: L.length / 2 }, (_, i) => [L[2 * i], L[2 * i + 1]]);
const SAME = 12;       // metres between two mapped places of one thing
const LONGEST = 7;     // metres of one arm
const BOOTH = [1.9, .9]; // metres from the box to the middle of the booth, across and back
const TOLL = new Set(['motorway', 'trunk']);

export function createArms() {
  const [arms, bars] = [pairs(json('lift-gates.json').s), json('height-bars.json').s];
  const known = (list, x, z) => list.some(p => Math.hypot(p[0] - x, p[1] - z) < SAME);

  function arm({ x, z, way, seed }, { room }) {
    const taken = room.taken(x, z) || (known(arms, x, z) ? 'drawn by the layer of Seoul' : null);
    if (taken) return { why: taken };
    if (!way || way.d > 1.5) return { why: 'no way through it' };
    if (TOLL.has(way.kind)) return { why: 'a toll lane' };
    const at = lie(x + way.x, z + way.z, way, Math.min(LONGEST, Math.max(3, way.wide)), LONGEST);
    if (!at) return { why: 'the road is too wide' };
    if (room.clash(at.x, at.z, .8)) return { why: 'beside another' };
    for (const turn of [0, Math.PI]) {
      const place = placer(at.x, at.z, at.yaw + turn);
      const post = at.wide / 2 + .35;
      if (![place(post), place(post + .25, -.2)].every(p => postFree(...p)) || room.walls.near(...place(post), .4).length) continue;
      const booth = seed(1) < .3 && room.free(...place(post + BOOTH[0], -BOOTH[1]), 1.4);
      return { kind: 'arm', x: at.x, z: at.z, yaw: at.yaw + turn, wide: at.wide, high: 1, deep: .3, look: Math.floor(seed(9) * 16), notes: NOTE.size + (crossed(at) ? NOTE.open : 0) + (booth ? NOTE.booth : 0) };
    }
    return { why: 'no room for its box' };
  }

  function limit({ x, z, tags, way, seed }, { room }) {
    const taken = room.taken(x, z) || (known(bars, x, z) ? 'drawn by the layer of Seoul' : null);
    if (taken) return { why: taken };
    const high = Number(tags.maxheight);
    if (!(high >= 1.8 && high <= 6)) return { why: 'no height in the map' };
    if (!way?.on || way.walk) return { why: 'no way through it' };
    const at = lie(x + way.x, z + way.z, way, way.wide + .4, 14);
    if (!at) return { why: 'the road is too wide' };
    const place = placer(at.x, at.z, at.yaw);
    if (![-1, 1].every(e => postFree(...place(e * (at.wide / 2 + .1))))) return { why: 'no room for its posts' };
    if (room.clash(at.x, at.z, .5)) return { why: 'beside another' };
    return { kind: 'limit', x: at.x, z: at.z, yaw: at.yaw, wide: at.wide, high, deep: .2, look: Math.floor(seed(9) * 16), notes: NOTE.size };
  }
  return { arm, limit };
}

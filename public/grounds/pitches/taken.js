// Outlines of the real pitches and tracks for the layers that guess what lies on open ground: public/props/school-yards.js lays no yard there,
// public/props/block-yards.js no car park. They are read once per tile from the same files as the pitches themselves (the browser keeps them).
import { TILE, decodeTile, tileName, tileOf } from '../format.js';
import { fetchFile } from '../store.js';
import { decodePitch } from './format.js';
import { FAN } from './sizes.js';

const REACH = 130; // metres: no pitch reaches farther from its middle
const FAIL = 20000; // ms until a tile that did not come is asked for again

/** A pitch as a ring [x, z, x, z ...] */
export function outlineOf(p) {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const [a, b] = [p.long / 2, p.wide / 2];
  let ring = [[-a, -b], [a, -b], [a, b], [-a, b]];
  if (p.kind === 'baseball') {
    const v = FAN.middle * p.radius;
    ring = [[0, v], ...Array.from({ length: 7 }, (_, i) => -Math.PI * (3 - i / 3) / 4).map(t => [p.radius * Math.cos(t), v + p.radius * Math.sin(t)])];
  }
  return ring.flatMap(([u, v]) => [p.x + c * u + s * v, p.z - s * u + c * v]);
}

export function createTaken({ get = fetchFile, clock = Date.now } = {}) {
  let index = null;
  const tiles = new Map();

  const ask = (key, make) => {
    const old = tiles.get(key);
    if (old && !(old.failed && clock() - old.failed > FAIL)) return old;
    const entry = { rings: null, failed: 0 };
    tiles.set(key, entry);
    make().then(rings => { entry.rings = rings; }, () => {
      entry.rings = [];
      entry.failed = clock();
    });
    return entry;
  };

  const read = async (gx, gz) => {
    index ||= get('index.json').catch(e => {
      index = null;
      throw e;
    });
    const all = (await index).groups.pitches || [];
    if (!all.some((v, i) => !(i % 2) && v === gx && all[i + 1] === gz)) return [];
    return decodeTile(await get(tileName('pitches', gx, gz))).map(row => {
      const p = decodePitch(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
      return { x: p.x, z: p.z, ring: outlineOf(p) };
    });
  };

  /** Rings that may reach into the square, or null while they are on their way. Without a connection there are none */
  function inside(x0, z0, x1, z1) {
    const out = [];
    let ready = true;
    for (let i = tileOf(x0 - REACH); i <= tileOf(x1 + REACH); i++) {
      for (let j = tileOf(z0 - REACH); j <= tileOf(z1 + REACH); j++) {
        const { rings } = ask(i + ',' + j, () => read(i, j));
        if (!rings) ready = false;
        else for (const q of rings) if (q.x > x0 - REACH && q.x < x1 + REACH && q.z > z0 - REACH && q.z < z1 + REACH) out.push(q.ring);
      }
    }
    return ready ? out : null;
  }

  return {
    inside,
    /** For the generators of createStreetProps: waits for the tiles round the chunk tx, tz. edge: metres beyond the chunk */
    * round({ tx, tz }, edge = 110) {
      let rings;
      while (!(rings = inside(tx * 500 - edge, tz * 500 - edge, tx * 500 + 500 + edge, tz * 500 + 500 + edge))) yield 'wait';
      return rings;
    },
  };
}

/** One for the whole game */
export const TAKEN = createTaken();

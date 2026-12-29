// Page side: loads the footway pack of a chunk, checks it against the road tile that is really in use, and picks what the
// builder needs. A pack that fails or does not fit leaves the default pavement, as before.
import { crossings, crossingAt } from '../overpasses/directory.js';
import { decodeWalks } from './codec.js';
import { packOf, slotKey, slotRange, slotRoads } from './slot.js';
const KEEP = 96; // cells: as many as the regional chunk cache holds

// roadPack(name): the decoded road tile { u8, dv } of public/korea/r_<name>.bin, shared with the road reader.
export function createWalkSurvey({ assetUrl, tileFiles, roadPack }) {
  const good = r => { if (!r.ok) throw Error('Missing footway pack'); return r; };
  let overpasses;
  const list = tileFiles(1, async (_, signal) => {
    const index = await good(await fetch(assetUrl('data/regional-footways/index.json'), { signal })).json();
    overpasses = crossings(index.overpasses);
    return new Set(index.packs);
  });
  const files = tileFiles(6, async (k, signal) => decodeWalks(await good(await fetch(assetUrl(`data/regional-footways/${k}.bin`), { signal })).arrayBuffer()));
  const cells = new Map();
  return {
    async ready(tx, tz) {
      const at = tx + ',' + tz, name = packOf(tx, tz);
      if (cells.has(at) || !(await list('all'))?.has(name)) return;
      const [walks, roads] = await Promise.all([files(name), roadPack(name)]);
      if (!walks || !roads?.dv) return; // asked for again with a later build
      cells.set(at, handOver(walks.get((tz & 31) << 5 | tx & 31), roads, tx, tz));
      if (cells.size > KEEP) cells.delete(cells.keys().next().value);
    },
    overpass: (tx, tz) => crossingAt(overpasses, tx, tz),
    of: (tx, tz) => cells.get(tx + ',' + tz) || null,
  };
}

export function handOver(cell, { u8, dv }, tx, tz) {
  if (!cell) return null;
  const [a, b] = slotRange(dv, tx, tz);
  if (slotKey(u8, a, b) !== cell.key) return null; // the roads changed after the survey was matched
  const sides = new Map(cell.roads.map(r => [r.i, r.sides]));
  return slotRoads(dv, a, b, tx, tz, i => sides.has(i)).map(({ i, w, P }) => ({ w, P, sides: sides.get(i) }));
}

// Page side: loads the footway pack of a chunk, checks it against the road tile that is really in use, and picks what the
// builder needs. A pack that fails or does not fit leaves the default pavement, as before.
import { crossings, crossingAt } from '../overpasses/directory.js';
import { cellKey } from '../overpasses/axis.js';
import { indexWalks } from './codec.js';
import { packOf, slotKey, slotRange, slotRoads } from './slot.js';
const WINDOW = 3 * 3;
const KEEP = 96; // cells: as many as the regional chunk cache holds

// A single surveyed cell needs neither an index nor a retained binary buffer.
function pagePack(buffer) {
  const bytes = new Uint8Array(buffer);
  const index = indexWalks(bytes);
  if (bytes[4] === 1) {
    const id = index.keys().next().value;
    return { id, cell: index.get(id), get: getSingle };
  }
  index.version = Symbol();
  return index;
}
function getSingle(slot) {
  if (slot === this.id) return this.cell;
}

// roadPack(name): the decoded road tile { u8, dv } of public/korea/r_<name>.bin, shared with the road reader.
export function createWalkSurvey({ assetUrl, tileFiles, roadPack }) {
  const good = r => { if (!r.ok) throw Error('Missing footway pack'); return r; };
  let overpasses;
  const list = tileFiles(1, async (_, signal) => {
    const index = await good(await fetch(assetUrl('data/regional-footways/index.json'), { signal })).json();
    overpasses = crossings(index.overpasses);
    return new Set(index.packs);
  });
  const files = tileFiles(6, async (k, signal) => pagePack(await good(await fetch(assetUrl(`data/regional-footways/${k}.bin`), { signal })).arrayBuffer()));
  const cells = new Map();
  let recent;
  return {
    async ready(tx, tz) {
      const at = cellKey(tx, tz);
      if (cells.has(at)) return;
      const name = packOf(tx, tz);
      const catalog = list.peek?.('all') || await list('all');
      if (!catalog?.has(name)) return;
      // A resident file still needs an LRU touch. Only the road
      // lookup may be pending when the survey is already present.
      let walks, roads;
      if (files.peek?.(name)) {
        walks = await files(name);
        roads = await roadPack(name);
      } else {
        [walks, roads] = await Promise.all([files(name), roadPack(name)]);
      }
      if (!walks || !roads?.dv) return; // asked for again with a later build
      if (cells.has(at)) return; // Another caller finished the same cell while the files were pending.
      remember(at, tx, tz, walks, roads);
    },
    overpass: (tx, tz) => crossingAt(overpasses, tx, tz),
    of(tx, tz, restore = false) {
      const at = cellKey(tx, tz);
      let result = cells.get(at);
      // The raw chunk caches can outlive our decoded window. At a near
      // worker handoff, recheck resident sources only. Never fetch or wait
      // here, even if the original assembly failed to load either pack.
      if (restore && result === undefined) {
        const name = packOf(tx, tz);
        const walks = files.peek?.(name);
        const roads = walks && roadPack.peek?.(name);
        if (roads?.dv) {
          remember(at, tx, tz, walks, roads);
          result = cells.get(at);
        }
      }
      return result?.value || result || null;
    },
  };

  function remember(at, tx, tz, walks, roads) {
    // Keep up to one neighbouring 3 by 3 window for re-entry only.
    // A new survey file or changed road bytes invalidate the old result.
    const saved = recent?.get(at);
    if (saved) recent.delete(at);
    if (saved && saved.version === walks.version &&
        saved.key === slotKey(roads.u8, ...slotRange(roads.dv, tx, tz))) {
      cells.set(at, saved);
    } else {
      const cell = walks.get((tz & 31) << 5 | tx & 31);
      const value = handOver(cell, roads, tx, tz);
      cells.set(at, value && walks.version ? { version: walks.version, key: cell.key, value } : value);
    }
    if (cells.size > KEEP) {
      const id = cells.keys().next().value, entry = cells.get(id);
      cells.delete(id);
      if (entry?.version) {
        if (!recent) recent = new Map();
        recent.set(id, entry);
        if (recent.size > WINDOW) recent.delete(recent.keys().next().value);
      }
    }
  }
}

export function handOver(cell, { u8, dv }, tx, tz) {
  if (!cell) return null;
  const [a, b] = slotRange(dv, tx, tz);
  if (slotKey(u8, a, b) !== cell.key) return null; // the roads changed after the survey was matched
  const sides = new Map(cell.roads.map(r => [r.i, r.sides]));
  return slotRoads(dv, a, b, tx, tz, i => sides.has(i)).map(({ i, w, P }) => ({ w, P, sides: sides.get(i) }));
}

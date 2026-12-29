// Offline only. Read the same ground lanes that can carry a pavement,
// including the game's flags for decks, tunnels and routed ramps. Keep a
// small cache of decompressed road packs, never the building or shop tiles.
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { CELL, packOf, slotRange, slotRoads } from '../../public/structs/footways/slot.js';
import { walkable } from '../lib/regional-footways/roads.mjs';
import { segD } from '../lib/korea-cells.mjs';

export function careRoads() {
  const packs = new Map();
  function cell(tx, tz) {
    const id = packOf(tx, tz);
    if (!packs.has(id)) {
      const file = new URL('../../public/korea/r_' + id + '.bin', import.meta.url);
      const raw = existsSync(file) ? inflateRawSync(readFileSync(file)) : null;
      if (packs.size >= 48) packs.delete(packs.keys().next().value);
      packs.set(id, raw && new DataView(raw.buffer, raw.byteOffset, raw.byteLength));
    }
    const view = packs.get(id);
    return view ? slotRoads(view, ...slotRange(view, tx, tz), tx, tz) : [];
  }
  // Include roads extending up to 160 m past their home cell.
  const tx = x => Math.floor((x - 230) / CELL);
  const end = x => Math.floor((x + 230) / CELL);
  return (x, z) => {
    const lines = [];
    for (let i = tx(x); i <= end(x); i++) for (let j = tx(z); j <= end(z); j++) {
      for (const road of cell(i, j)) {
        const { P, c, flags, w } = road;
        for (let k = 1; k < P.length; k++) {
          const [ax, az] = P[k - 1], [bx, bz] = P[k];
          if (segD(x, z, ax, az, bx, bz) - w / 2 >= 70) continue;
          lines.push({ ax, az, bx, bz, c, half: w / 2, flags, bridge: flags & 1, walkable: walkable(road) });
        }
      }
    }
    return lines;
  };
}

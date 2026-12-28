// The tide at an estuary barrage: its gates can only let the river out while the sea stands lower than the lake (public/nature/tides.js, 14 ports).
// ESTIMATED: the lake is kept half a metre under the mean level of the sea, and the gates are fully drawn once the sea stands 3.5 m under it.
import { between, level, tidePorts } from '../nature/tides.js';

const LAKE = -.5; // m
const FULL = 3;

export async function createTide([lat, lon]) {
  const ports = await tidePorts(file => fetch(new URL('../data/' + file, import.meta.url)).then(r => r.json()));
  if (!ports) return { ebb: () => 0 }; // the gates stay shut
  const parts = between(ports, lat, lon);
  return { ebb: ms => ebbOf(level(parts, ms)) };
}
/** 0 while the sea is higher than the lake, 1 at a very low tide */
export const ebbOf = sea => Math.max(0, Math.min(1, (LAKE - sea) / FULL));

// Surveyed signals and lamp-free cells to the tiles of the game, in an order that does not depend on the survey's own.
import { CELL, encodeSignals, tileOf } from '../../../public/traffic-ext/signal-survey/codec.js';

export function packTiles(junctions, empty) {
  const tiles = new Map(), tile = id => tiles.get(id) || tiles.set(id, { junctions: [], empty: [] }).get(id);
  for (const J of junctions) {
    const arms = J.arms.map(a => ({ heading: Math.atan2(a.ux, a.uz), dist: Math.hypot(a.x - J.x, a.z - J.z), arrow: a.arrow }));
    // The tile holds 15 arms. The few junctions with more lose arms without an arrow.
    arms.sort((a, b) => b.arrow - a.arrow || a.heading - b.heading || a.dist - b.dist);
    tile(tileOf(J.x, J.z)).junctions.push({ x: J.x, z: J.z, walk: J.walk > 0, cross: J.cross, flash: J.flash, arms });
  }
  for (const [i, j] of empty) tile(tileOf(i * CELL, j * CELL)).empty.push([i, j]);
  return new Map([...tiles].sort(([a], [b]) => a < b ? -1 : 1).map(([id, t]) => {
    t.junctions.sort((a, b) => a.x - b.x || a.z - b.z);
    return [id + '.bin', Buffer.from(encodeSignals(id, t))];
  }));
}

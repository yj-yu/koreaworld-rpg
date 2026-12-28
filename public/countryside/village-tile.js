// Keep distant yards packed in the original bytes. The small offset table
// lets multiple themes query the same 16 km tile without walking yard data.
import { TILE, STEP, HEADER, YARD, decodeVillage } from './village-format.js';

const KEEP = 48;

export function villageTile(gx, gz, bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = view.getUint16(0, true);
  if (2 + length * HEADER > view.byteLength) throw Error('Truncated village headers');
  const offsets = new Uint32Array(length);
  let at = 2;
  for (let i = 0; i < length; i++) {
    offsets[i] = at;
    at += HEADER + YARD * view.getUint8(at + HEADER - 1);
  }
  if (at !== view.byteLength) throw Error('Unexpected village tile length');
  const cache = new Map();
  const baseX = gx * TILE, baseZ = gz * TILE;

  // Keep original order for ties. Check each axis before the exact circle
  // test, as several themes can query the same tile in a single frame.
  function collect(x, z, radius, out) {
    for (let i = 0; i < length; i++) {
      const pos = offsets[i];
      const reach = radius + view.getUint8(pos + 4) * 2;
      const cx = baseX + view.getUint16(pos, true) * STEP;
      if (Math.abs(cx - x) >= reach) continue;
      const cz = baseZ + view.getUint16(pos + 2, true) * STEP;
      if (Math.abs(cz - z) >= reach || !(Math.hypot(cx - x, cz - z) < reach)) continue;
      let village = cache.get(pos);
      if (!village) {
        village = decodeVillage(view, pos, cx, cz);
        if (cache.size >= KEEP) cache.delete(cache.keys().next().value);
        cache.set(pos, village);
      }
      out.push(village);
    }
  }
  return { length, collect, get resident() { return cache.size; } };
}

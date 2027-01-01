// Keep distant yards packed in the original bytes. The small offset table
// lets multiple themes query the same 16 km tile without walking yard data.
import { TILE, STEP, HEADER, YARD, decodeVillage } from './village-format.js';

const KEEP = 48;
const WINDOW = 2200;

export function villageTile(gx, gz, bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = view.getUint16(0, true);
  if (2 + length * HEADER > view.byteLength) throw Error('Truncated village headers');
  // Use the same four bytes per record. Short tiles can hold both the
  // full offset table and a local shortlist in that budget.
  const compact = view.byteLength <= 65536 && length >= 24;
  const offsets = compact ? new Uint16Array(length * 2) : new Uint32Array(length);
  let at = 2;
  for (let i = 0; i < length; i++) {
    offsets[i] = at;
    at += HEADER + YARD * view.getUint8(at + HEADER - 1);
  }
  if (at !== view.byteLength) throw Error('Unexpected village tile length');
  const cache = new Map();
  const baseX = gx * TILE, baseZ = gz * TILE;
  let anchorX = Infinity, anchorZ = Infinity, end = length;

  // Several themes sample the same walk with different radii. Reuse
  // candidates only when the whole query fits inside the old square.
  // Include village extents even when their centres lie outside it.
  function focus(x, z) {
    anchorX = x;
    anchorZ = z;
    end = length;
    for (let i = 0; i < length; i++) {
      const pos = offsets[i];
      const limit = WINDOW + view.getUint8(pos + 4) * 2;
      if (Math.abs(baseX + view.getUint16(pos, true) * STEP - x) > limit) continue;
      if (Math.abs(baseZ + view.getUint16(pos + 2, true) * STEP - z) > limit) continue;
      offsets[end++] = pos;
    }
  }

  // Keep original order for ties. Check each axis before the exact circle
  // test, as several themes can query the same tile in a single frame.
  function collect(x, z, radius, out) {
    const local = compact && radius >= 0 && radius <= WINDOW;
    if (local && (Math.abs(x - anchorX) > WINDOW - radius ||
                  Math.abs(z - anchorZ) > WINDOW - radius)) focus(x, z);
    const stop = local ? end : length;
    for (let i = local ? length : 0; i < stop; i++) {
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

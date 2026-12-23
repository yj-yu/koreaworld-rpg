// A skyline block has no lot number. Keep the few hand-placed centres keyed
// by chunk and building index so later skyline passes can find them again.
import assert from 'node:assert/strict';
import { normalizeHlodYaw, QUANT } from '../../src/chunk-format.js';
import { minAreaRect } from '../../src/footprint-metrics.js';

export function centre(pts) {
  let x = 0, z = 0;
  for (let i = 0; i < pts.length; i += 2) { x += pts[i]; z += pts[i + 1]; }
  return [2 * x / pts.length, 2 * z / pts.length];
}

export function proxyShape(pts) {
  const r = minAreaRect(pts), clamp = v => Math.max(4, Math.min(120, v));
  return { w: clamp(r.w), d: clamp(r.d), yaw: r.yaw };
}

// Require all six geometry fields and the use class of the automatic box.
// Colour can change when the wall palette is baked. Nearby towers of the
// same height, or a custom box on the same parcel, must survive.
export function automaticBox(b, lot) {
  if (lot.pts.length < 6 || b.kind !== lot.k || b.h !== Math.fround(lot.h)) return false;
  const [x, z] = centre(lot.pts);
  if (b.cx !== Math.fround(x) || b.cz !== Math.fround(z)) return false;
  const { w, d, yaw } = proxyShape(lot.pts);
  const q = normalizeHlodYaw(w, d, yaw);
  return b.w === Math.fround(q.w) && b.d === Math.fround(q.d) && b.yaw === q.yaw;
}

export function markFittedBlock(hlod, blocks, key, lot, cx, cz) {
  const [x, z] = centre(lot.pts);
  if (Math.hypot(x - cx, z - cz) < .6) return;
  (hlod.centres ??= {})[key] = [cx, cz].map(v => Math.round(v * 100) / 100);
  const duplicates = blocks.filter(b => automaticBox(b, lot));
  assert.ok(duplicates.length <= 1, 'ambiguous skyline for ' + key);
  if (duplicates.length) blocks.splice(blocks.indexOf(duplicates[0]), 1);
}

// Setbacks translate or trim a footprint. Move only its own generated proxy,
// leaving its colour and the order and count of all blocks intact.
export function moveSkyline(blocks, changes) {
  const edits = new Map();
  for (const { from, to } of changes) {
    if (from.h < 40) continue;
    const [x, z] = centre(from.pts);
    const matches = blocks.filter(b => b.h === Math.fround(from.h) && b.kind === from.k &&
      Math.hypot(b.cx - x, b.cz - z) < .002);
    if (!matches.length) continue;
    // Translate exactly as the chunk writer and decoder do. Adding two
    // decimal offsets in Float32 can land on the neighbouring float.
    const pts = Float32Array.from(to, v => Math.round(v * QUANT) / QUANT);
    const [cx, cz] = centre(pts);
    const [b] = matches;
    assert.ok(matches.length === 1 && !edits.has(b), 'ambiguous skyline move');
    edits.set(b, { cx, cz, ...proxyShape(pts) });
  }
  for (const [b, edit] of edits) Object.assign(b, edit);
  return edits.size;
}

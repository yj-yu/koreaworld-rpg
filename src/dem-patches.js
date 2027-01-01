// [BLDG-C] Baked DEM patches around named regional hills (scripts/bake-dem-patches.mjs -> public/data/dem-patches.bin), used by
// src/korea-stream.js buildTerrain only where a terrarium sample is missing (blocked or offline network), so those hills keep their shape
// instead of the 2 km overview mean (gpu-a shots-1215-c Mokpo Yudalsan: 16 to 18 m ground on a 199 m hill). Same z14 samples as the runtime.
// Format (little-endian): 'DEMP' u32, version u16, count u16; per patch x0 f32, z0 f32, n u16, cell u16, name length u8 + UTF-8, n*n int16 (0.1 m).
export const PATCH_R = 1500, PATCH_CELL = 30, PATCH_FEATHER = 300, DEMP_MAGIC = 0x504d4544;
export function encodeDemPatches(ps) {
  const names = ps.map(p => new TextEncoder().encode(p.name || ''));
  let len = 8; ps.forEach((p, i) => { len += 13 + names[i].length; len += len & 1; len += p.n * p.n * 2; });
  const buf = new ArrayBuffer(len), dv = new DataView(buf), u8 = new Uint8Array(buf);
  dv.setUint32(0, DEMP_MAGIC, true); dv.setUint16(4, 1, true); dv.setUint16(6, ps.length, true);
  let o = 8;
  ps.forEach((p, i) => {
    dv.setFloat32(o, p.x0, true); dv.setFloat32(o + 4, p.z0, true); dv.setUint16(o + 8, p.n, true); dv.setUint16(o + 10, p.cell, true); dv.setUint8(o + 12, names[i].length);
    u8.set(names[i], o + 13); o += 13 + names[i].length; o += o & 1;
    for (let k = 0; k < p.n * p.n; k++, o += 2) dv.setInt16(o, p.h[k], true);
  });
  return buf;
}
export function decodeDemPatches(buf) {
  if (!buf || buf.byteLength < 8) return [];
  const dv = new DataView(buf), out = [];
  if (dv.getUint32(0, true) !== DEMP_MAGIC || dv.getUint16(4, true) !== 1) return [];
  let o = 8;
  // Reject a torn response as a unit. Caching the first few hills would
  // prevent a later build from ever requesting the missing ones.
  for (let c = dv.getUint16(6, true); c > 0; c--) {
    if (o + 13 > buf.byteLength) return [];
    const x0 = dv.getFloat32(o, true), z0 = dv.getFloat32(o + 4, true), n = dv.getUint16(o + 8, true), cell = dv.getUint16(o + 10, true), nl = dv.getUint8(o + 12);
    if (!Number.isFinite(x0 + z0) || n < 2 || !cell || o + 13 + nl > buf.byteLength) return [];
    const name = new TextDecoder().decode(new Uint8Array(buf, o + 13, nl)); o += 13 + nl; o += o & 1;
    if (o + n * n * 2 > buf.byteLength) return [];
    const h = new Int16Array(n * n); for (let k = 0; k < n * n; k++) h[k] = dv.getInt16(o + k * 2, true); o += n * n * 2;
    out.push({ name, x0, z0, n, cell, h, x1: x0 + (n - 1) * cell, z1: z0 + (n - 1) * cell });
  }
  return o === buf.byteLength ? out : [];
}
// [height m, weight 0..1] at world x, z (weight falls to 0 over the outer feather in metres), or null outside every patch
export function patchHeight(ps, x, z, feather = PATCH_FEATHER) {
  for (const p of ps || []) {
    if (x < p.x0 || z < p.z0 || x > p.x1 || z > p.z1) continue;
    const fi = (x - p.x0) / p.cell, fj = (z - p.z0) / p.cell, i = Math.min(p.n - 2, Math.floor(fi)), j = Math.min(p.n - 2, Math.floor(fj)), u = fi - i, v = fj - j, H = p.h, n = p.n, q = j * n + i;
    const h = ((H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + n] * (1 - u) + H[q + n + 1] * u) * v) * 0.1;
    return [h, Math.max(0, Math.min(1, Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z) / feather))];
  }
  return null;
}

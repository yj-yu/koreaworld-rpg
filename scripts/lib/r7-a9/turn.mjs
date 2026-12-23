/** Turn a finished model about y so that local +z points along (sin, cos). */
export function turnModel(L, sin, cos) {
  const l = Math.hypot(sin, cos), s = sin / l, c = cos / l;
  for (const k of [L.b, L.d]) for (const q of k.buckets) for (const a of [q.pos, q.norm]) for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = -x * s + z * c; }
  return L;
}
/** The same turn for plan points [x, z]. */
export const turnPts = (pts, sin, cos) => { const l = Math.hypot(sin, cos), s = sin / l, c = cos / l; return pts.map(([x, z]) => [+(x * c + z * s).toFixed(2), +(-x * s + z * c).toFixed(2)]); };

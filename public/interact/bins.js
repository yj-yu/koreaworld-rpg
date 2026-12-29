// Where rubbish goes: the openings of the litter bins that are drawn, for the player (loose.js) and for citizens (npc/street-scenes.js).
// Measured on the models, in their own metres; the front looks along z.
export const BINS = { 'park-litter-bin-illustrative-service-hinges': [[-.15, .84, .20], [.15, .84, .20]], 'recycling-bins': [[-1.2, 1.05, .2], [-.4, 1.05, .2], [.4, 1.05, .2], [1.2, 1.05, .2]] };

// find(name): the instanced mesh of that name or null. Openings within `near` metres: { x, y, z, fx, fz }, fx, fz: the way the front looks.
export function openings(find, x, z, near, out = []) {
  for (const name in BINS) {
    const m = find(name), a = m?.count && m.instanceMatrix?.array; if (!a) continue;
    for (let i = 0; i < m.count; i++) {
      const o = i * 16, X = a[o + 12], Z = a[o + 14]; if (!(Math.abs(X - x) < near && Math.abs(Z - z) < near)) continue;
      const l = Math.hypot(a[o + 8], a[o + 10]) || 1;
      for (const [u, v, w] of BINS[name]) out.push({ x: X + a[o] * u + a[o + 4] * v + a[o + 8] * w, y: a[o + 13] + a[o + 1] * u + a[o + 5] * v + a[o + 9] * w, z: Z + a[o + 2] * u + a[o + 6] * v + a[o + 10] * w, fx: a[o + 8] / l, fz: a[o + 10] / l });
    }
  }
  // Only the streamed bins with a visible opening. No tile fetch or
  // scan of other nature sites. Keep the slot reference so a cached
  // target also notices if the scene drops it during a throw.
  const bins = globalThis.__game?.scene?.userData?.nature?.bins;
  if (bins) for (const slots of bins.values()) {
    for (const b of slots) {
      if (!b.hidden && Math.abs(b.x - x) < near && Math.abs(b.z - z) < near) out.push(b);
    }
  }
  return out;
}

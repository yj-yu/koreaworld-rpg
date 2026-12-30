export const RENDER_RADIUS = 1500;

// Keep one-based links in compact typed arrays. Different kilometre
// tiles can share a bucket. Check the original coordinates before
// visiting a candidate so collisions never change the result or order.
export function fuelGrid({s, n}, stride) {
  const Link = n <= 65535 ? Uint16Array : Uint32Array;
  const length = 2 ** Math.ceil(Math.log2(Math.max(4, n * 4)));
  const heads = new Link(length), next = new Link(n);
  const bucket = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & (length - 1);
  for (let i = n - 1; i >= 0; i--) {
    const k = bucket(Math.floor(s[i * stride] / 1000), Math.floor(s[i * stride + 1] / 1000));
    next[i] = heads[k];
    heads[k] = i + 1;
  }

  function nearby(x, z, visit, radius = 2000) {
    const right = Math.floor((x + radius) / 1000), bottom = Math.floor((z + radius) / 1000);
    for (let a = Math.floor((x - radius) / 1000); a <= right; a++) {
      for (let b = Math.floor((z - radius) / 1000); b <= bottom; b++) {
        for (let id = heads[bucket(a, b)]; id; id = next[id - 1]) {
          const i = id - 1;
          if (Math.floor(s[i * stride] / 1000) === a &&
              Math.floor(s[i * stride + 1] / 1000) === b) visit(i);
        }
      }
    }
  }

  function nearest(x, z, inner = -1, outer = 1e9) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    let best = -1, distance = outer;
    function consider(i) {
      const offset = i * stride;
      if (s[offset + 6]) return; // charging bay
      const dx = s[offset] - x, dz = s[offset + 1] - z;
      if (Math.abs(dx) > distance || Math.abs(dz) > distance) return;
      const d = Math.hypot(dx, dz);
      if (d > inner && (d < distance || (d === distance && i < best))) {
        best = i;
        distance = d;
      }
    }
    // A tow requires a different forecourt, strictly inside both limits.
    // Its full 3.5 km search fits in at most eight rows and columns.
    const bounded = outer <= 3500;
    if (Math.abs(x) < 1e9 && Math.abs(z) < 1e9) nearby(x, z, consider, bounded ? outer : 2000);
    if (!bounded && distance >= 2000) for (let i = 0; i < n; i++) consider(i);
    return best < 0 ? null : {x: s[best * stride], z: s[best * stride + 1], d: distance};
  }

  // Navigation is allowed to suggest an estimated destination beyond
  // the drawn area. Inside it, trust only sites admitted by the terrain
  // and capacity checks. Neither the renderer nor a tow uses this lookup.
  function direction(x, z, ev, visible) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 1e9 || Math.abs(z) > 1e9) return null;
    let best = -1, distance = 3000, estimated = false;
    function consider(i, remote = false) {
      const offset = i * stride;
      if (!!s[offset + 6] !== ev) return;
      const dx = s[offset] - x, dz = s[offset + 1] - z;
      if (Math.abs(dx) > distance || Math.abs(dz) > distance) return;
      const d = Math.hypot(dx, dz);
      if (remote && d < RENDER_RADIUS) return;
      if (d < distance || (d === distance && estimated === remote && i < best)) {
        best = i;
        distance = d;
        estimated = remote;
      }
    }
    // The render selection can lag the player's movement. Compare
    // current distances, not the previous frame's sorting keys.
    for (let k = 0; k < visible.length; k++) consider(visible[k][1]);
    if (distance > RENDER_RADIUS) nearby(x, z, i => consider(i, true), distance);
    if (best < 0) return null;
    const offset = best * stride;
    return { x: s[offset], z: s[offset + 1], d: distance, bays: s[offset + 6], estimated };
  }

  return {nearby, nearest, direction};
}

// Places where a regional track on the ground meets a road of the game: on the level, or under a bridge of the road.
// A bank may not rise there. Road tunnels pass below and do not count.
import { cellMap } from '../regional-decks/road-net.mjs';
const { hypot, ceil, max } = Math;
const CELL = 60, TUNNEL = 64;

export function meet(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}

// tracks: [[x, z, state], ...] each, state 1 on a bridge. roads: { pts: [x, z, ...], fl, w10 } of the national packs.
// Returns { x, z, w, deck }, w the width of the road.
export function crossings(tracks, roads) {
  const cells = cellMap(CELL);
  tracks.forEach(p => {
    for (let i = 1; i < p.length; i++) {
      if (p[i][2] === 1 || p[i - 1][2] === 1) continue;
      const s = [p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]], n = max(1, ceil(hypot(s[2] - s[0], s[3] - s[1]) / CELL * 2)), seen = new Set();
      for (let k = 0; k <= n; k++) { const x = s[0] + (s[2] - s[0]) * k / n, z = s[1] + (s[3] - s[1]) * k / n, c = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!seen.has(c)) { seen.add(c); cells.add(x, z, s); } }
    }
  });
  const out = [], done = new Set();
  for (const r of roads) {
    if (r.fl & TUNNEL) continue;
    for (let i = 2; i < r.pts.length; i += 2) {
      const [cx, cz, dx, dz] = r.pts.slice(i - 2, i + 2), l = hypot(dx - cx, dz - cz), n = max(1, ceil(l / CELL)), tried = new Set();
      for (let k = 0; k <= n; k++) for (const s of cells.near(cx + (dx - cx) * k / n, cz + (dz - cz) * k / n)) {
        if (tried.has(s)) continue;
        tried.add(s);
        const t = meet(...s, cx, cz, dx, dz); if (t == null) continue;
        const x = s[0] + (s[2] - s[0]) * t, z = s[1] + (s[3] - s[1]) * t, id = Math.round(x) + ',' + Math.round(z);
        if (!done.has(id)) { done.add(id); out.push({ x, z, w: r.w10 / 10, deck: !!(r.fl & 1) }); }
      }
    }
  }
  return out;
}

// Several tracks and lanes at one crossing become one entry. r: the road, its walks and a metre to spare.
export function joinNear(list) {
  const all = list.map(c => ({ x: c.x, z: c.z, r: max(6, c.w / 2 + 3) })).sort((a, b) => a.x - b.x || a.z - b.z), out = [];
  for (const c of all) {
    let q = null;
    for (let i = out.length - 1; i >= 0 && c.x - out[i].x < 5; i--) if (hypot(c.x - out[i].x, c.z - out[i].z) < 5) { q = out[i]; break; }
    if (q) q.r = max(q.r, c.r + hypot(c.x - q.x, c.z - q.z)); else out.push(c);
  }
  const cell = c => Math.floor(c.x / 4000);
  return out.sort((a, b) => cell(a) - cell(b) || a.z - b.z || a.x - b.x);
}

// Crowns of old trees. The streamer keeps one pool of trunks and crowns for each of its tree forms, with the leaves of the season, the wind
// and the simpler forms far away. Trees planted here join those pools, so they cost no draw call, and they leave with their site.
const { cos, sin } = Math;

/** Column major matrix of one tree: height h, width w as a share of the height, turned by yaw, its top moved by (lx, lz) shares of h. */
export function treeMatrix([, x, y, z, h, w = 1, yaw = 0, lx = 0, lz = 0]) {
  const c = cos(yaw) * h * w, s = sin(yaw) * h * w;
  return [c, 0, -s, 0, lx * h, h, lz * h, 0, s, 0, c, 0, x, y, z, 1];
}

/** crowns: [[pool, x, y, z, height, width, yaw, lean x, lean z], ...]. Returns the functions that take them away again.
    crowns.reach: metres to which a long row keeps its full models (optional) */
export function plantCrowns(streamer, crowns) {
  if (!streamer?.addTrees) return [];
  const pools = new Map();
  for (const c of crowns) { if (!pools.has(c[0])) pools.set(c[0], []); pools.get(c[0]).push(c); }
  return [...pools].map(([pool, list]) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const [, x, y, z, h, w = 1] of list) {
      const r = h * w * .5;
      [x - r, y, z - r].forEach((v, i) => { lo[i] = Math.min(lo[i], v); });
      [x + r, y + h, z + r].forEach((v, i) => { hi[i] = Math.max(hi[i], v); });
    }
    const middle = lo.map((v, i) => (v + hi[i]) / 2), radius = Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2 + 4;
    return streamer.addTrees(pool, new Float32Array(list.flatMap(treeMatrix)), [...middle, radius], crowns.reach);
  });
}

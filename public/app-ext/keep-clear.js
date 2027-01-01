// Ground that people need free on a pavement: the stairs of the subway exits and the yellow guide strips. Loose things that shops put out (boards,
// banners, crates, parcels, rubbish bags) ask here before they are drawn. The collider knows neither: the stairs open below the pavement and the
// strips are paint.
//   Stairs: every Seoul exit (app-ext/subway.js scene.userData.mxSeoul), the canopy and the step in front of the mouth, which opens to local -z.
//   Guide strip: the pavement shader (data/shaders/streamer-shaders/road.1.1.glsl isTac) draws it 2.2 to 2.5 m behind the kerb.
//   Warning and guide tiles at crossings: the rows of props-ext/road-covers.js (kinds 3 and 4).
// Shop boards left on these tiles are common in Seoul, but the law forbids to block them (장애인등편의법 제17조): they are kept free here.
const { abs, cos, sin, floor, PI } = Math;
export const STRIP = [2.2, 2.5];
const MID = (STRIP[0] + STRIP[1]) / 2, HALF = (STRIP[1] - STRIP[0]) / 2;
const DIR = Array.from({ length: 16 }, (_, k) => [cos(k * PI / 8), sin(k * PI / 8)]);

// on the canopy or stairs of one of the exits [{ x, z, yaw }]; r: half the size of the thing
export const inStairs = (exits, x, z, r = .3) => exits.some(e => {
  const u = x - e.x, v = z - e.z, c = cos(e.yaw), s = sin(e.yaw), a = u * s + v * c;
  return abs(u * c - v * s) < 1.75 + r && a > -4.2 - r && a < 3 + r;
});

// the nearest carriageway is as far away as the strip lies behind it. road(x, z) -> true on asphalt
export const onStrip = (road, x, z, r = .3) =>
  !DIR.some(([c, s]) => road(x + c * (STRIP[0] - r), z + s * (STRIP[0] - r))) && DIR.some(([c, s]) => road(x + c * (STRIP[1] + r), z + s * (STRIP[1] + r)));

// The same from the paving itself, edge(x, z) -> metres behind its edge as the shader counts them (streamer.js walkEdge), null off the paving.
// It also finds the strips of paved shopping streets, which have no carriageway beside them.
export const onPaint = (edge, x, z, r = .3) => abs((edge(x, z) ?? 1e9) - MID) < HALF + r || DIR.some(([c, s], k) => k % 2 === 0 && abs((edge(x + c * r, z + s * r) ?? 1e9) - MID) < HALF);

const onTile = (q, x, z, r) => {
  if (q[4] !== 3 && q[4] !== 4) return false;
  const u = x - q[0], v = z - q[2], c = cos(q[3]), s = sin(q[3]);
  return abs(u * c - v * s) < q[5] / 2 + r && abs(u * s + v * c) < q[6] / 2 + r;
};
// Street clutter asks thousands of times per layout: the tiles of a chunk go in 4 m cells once (a row list does not change after it is made;
// a longer list is indexed again). A tile is in every cell its circle reaches, widened for any r up to TR, so the answer is the same as the full scan.
const TC = 4, TR = 1, IDX = new WeakMap(), tkey = (i, j) => i * 65536 + j;
const tileIndex = rows => {
  let e = IDX.get(rows);
  if (e && e.n === rows.length) return e;
  const m = new Map(), wide = [];
  for (let i = 0; i < rows.length; i++) {
    const q = rows[i];
    if (q[4] !== 3 && q[4] !== 4) continue;
    const h = Math.hypot(q[5], q[6]) / 2 + 1.415 * TR;
    if (h !== h || !Number.isFinite(q[0]) || !Number.isFinite(q[2])) continue; // never hit: a NaN or endless size or place fails both tests
    if (!(h < 40)) { wide.push(i); continue; }
    for (let a = floor((q[0] - h) / TC), a1 = floor((q[0] + h) / TC); a <= a1; a++)
      for (let b = floor((q[2] - h) / TC), b1 = floor((q[2] + h) / TC); b <= b1; b++) { const k = tkey(a, b), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); }
  }
  IDX.set(rows, e = { n: rows.length, m, wide });
  return e;
};
export const onTiles = (rows, x, z, r = .3) => {
  if (!(r <= TR) || rows.length < 12) { for (let i = 0; i < rows.length; i++) if (onTile(rows[i], x, z, r)) return true; return false; }
  const e = tileIndex(rows), l = e.m.get(tkey(floor(x / TC), floor(z / TC)));
  if (l) for (let i = 0; i < l.length; i++) if (onTile(rows[l[i]], x, z, r)) return true;
  for (let i = 0; i < e.wide.length; i++) if (onTile(rows[e.wide[i]], x, z, r)) return true;
  return false;
};

export function keepClear(scene, collider) {
  const all = () => scene.userData.mxSeoul?.() || [];
  const road = (x, z) => collider.kindAt(x, z) === 1, edge = collider.walkEdge && ((x, z) => collider.walkEdge(x, z)), strips = new Map(); // roads never move: every place is asked once
  const strip = (x, z, r) => {
    const k = Math.round(x * 20) + ',' + Math.round(z * 20) + ',' + r;
    let hit = strips.get(k);
    if (hit !== undefined) return hit;
    if (collider.warmAt?.(x, z, .3) === false) return false; // road grid not in yet
    if (strips.size > 6000) strips.clear();
    strips.set(k, hit = onStrip(road, x, z, r) || !!edge && onPaint(edge, x, z, r));
    return hit;
  };
  // Exits near a point, kept per 100 m cell (with 30 m around it; a hit needs the exit within 6 m). One list for the last place 150 m away was
  // filtered again whenever the questions jumped between both sides of the street clutter's 170 m circle.
  let from = null;
  const cells = new Map();
  const near = (x, z) => {
    const list = all();
    if (from !== list) { from = list; cells.clear(); }
    const i = floor(x / 100), j = floor(z / 100), k = i * 65536 + j;
    let exits = cells.get(k);
    if (!exits) {
      if (cells.size > 400) cells.clear();
      const x0 = i * 100 - 30, x1 = i * 100 + 130, z0 = j * 100 - 30, z1 = j * 100 + 130;
      cells.set(k, exits = list.filter(e => e.x > x0 && e.x < x1 && e.z > z0 && e.z < z1));
    }
    return exits;
  };
  const tiles = (x, z) => scene.userData.roadCoverRows?.(floor(x / 500), floor(z / 500)) || [];
  return {
    // changes when exits or tiles arrive after the things were placed
    get version() { return all().length * 1e5 + (scene.userData.roadCovers?.n || 0); },
    stairs: (x, z, r) => inStairs(near(x, z), x, z, r),
    // Recheck the zebra and both approaches outside the strip cache.
    // A neighbouring tile can bring or remove the crossing later.
    tactile: (x, z, r) => strip(x, z, r) || onTiles(tiles(x, z), x, z, r) || !!collider.inCrossingMouth?.(x, z),
    // metres to step back from the road (nx, nz points to it) until the place is free, null when there is none; most: room behind it
    back(x, z, nx, nz, r = .3, most = .5) {
      if (inStairs(near(x, z), x, z, r)) return null;
      for (let d = 0; d <= most + .01; d += .25) if (!this.tactile(x - nx * d, z - nz * d, r)) return d;
      return null;
    },
  };
}

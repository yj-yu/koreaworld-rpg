// The geometric rule that gives a game road the posted limit of an OpenStreetMap way. Pure: no files.
//
// A point on a game road with direction (ux, uz), class c and width w takes the limit of the nearest OSM segment that
//   1. runs the same way within PARALLEL (about 26 degrees), either direction: a crossing road or a ramp peeling off does not count,
//   2. lies within within(c, w, kind, kmh) metres, which also says whether the kinds of road fit (0: they do not):
//      usually 9 m, more for wide roads (a divided carriageway sits up to half a width off the OSM line), 18 m at most (the rule
//      scripts/build-speed-limits.mjs uses for Seoul). An expressway of the game (class 0) reads motorways, their ramps and trunk
//      roads. Other main roads (1, 2) read no motorway, except that the game draws ramps as narrow class 1 roads: those read a
//      ramp that lies under them (RAMP). Back streets (3, 4) read ordinary roads up to BACK_MAX km/h; a wide class 3 road also a
//      faster road or a trunk road when it lies under it (OWN). So a street under a viaduct or beside a bypass does not take
//      the fast road's number.
// No fitting segment: no posted limit there, and the game keeps its estimate by road class.
export const STEP = 50, REACH_MIN = 9, REACH_MAX = 18, PARALLEL = 0.9, BACK_MAX = 60, CELL = 30, RAMP = 3, RAMP_W = 10, OWN = 6, OWN_W = 9;
export const reach = w => Math.min(REACH_MAX, Math.max(REACH_MIN, w / 2 + 5));
// kind of an OSM way: 0 motorway, 1 trunk road, 2 any other driving road, 3 motorway ramp
export const kindOf = highway => highway === 'motorway_link' ? 3 : highway === 'motorway' ? 0 : /^trunk/.test(highway) ? 1 : 2;
export function within(c, w, kind, kmh) {
  if (c === 0) return kind === 2 ? 0 : reach(w);
  if (kind === 0) return 0;
  if (kind === 3) return c === 1 && w <= RAMP_W ? RAMP : 0;
  if (c <= 2 || kind === 2 && kmh <= BACK_MAX) return reach(w);
  return c === 3 && w >= OWN_W ? OWN : 0;
}

const key = (i, j) => (i + 32768) * 65536 + j + 32768;

// ways: [{ kmh, kind, pts: [x, z, ...] }]. Segments shorter than half a metre carry no direction and are skipped.
export function segmentGrid(ways) {
  const grid = new Map(), segs = [];
  ways.forEach((way, wi) => {
    const P = way.pts;
    for (let i = 2; i + 1 < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], l = Math.hypot(bx - ax, bz - az);
      if (l < .5) continue;
      const k = segs.push([ax, az, bx, bz, (bx - ax) / l, (bz - az) / l, way.kmh, way.kind, wi]) - 1;
      for (let gx = Math.floor((Math.min(ax, bx) - REACH_MAX) / CELL); gx <= Math.floor((Math.max(ax, bx) + REACH_MAX) / CELL); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - REACH_MAX) / CELL); gz <= Math.floor((Math.max(az, bz) + REACH_MAX) / CELL); gz++) {
          const kk = key(gx, gz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(k);
        }
    }
  });
  return { segs, at: (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) };
}

const parallelTo = (grid, x, z, ux, uz, visit) => {
  for (const k of grid.at(x, z) || []) {
    const s = grid.segs[k];
    if (Math.abs(ux * s[4] + uz * s[5]) < PARALLEL) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
    visit(Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z), s);
  }
};

// The posted limit for a point of a game road, 0 when none fits. grid: segmentGrid of the OSM ways.
export function postedAt(grid, x, z, ux, uz, c, w) {
  let best = 0, bd = Infinity;
  parallelTo(grid, x, z, ux, uz, (d, s) => { if (d < bd && d <= within(c, w, s[7], s[6])) { bd = d; best = s[6]; } });
  return best;
}

// The other side, for the match rate: does a point of an OSM way lie on a game road that may take its limit?
// grid: segmentGrid of game roads given as { c, w, pts }.
export function roadUnder(grid, roads, x, z, ux, uz, kind, kmh) {
  let found = false;
  parallelTo(grid, x, z, ux, uz, (d, s) => { const r = roads[s[8]]; if (d <= within(r.c, r.w, kind, kmh)) found = true; });
  return found;
}

// Points along a polyline [x, z, ...], evenly spaced and no more than `step` apart, half a spacing in from both ends:
// [[x, z, ux, uz, metres the point stands for], ...]
export function waySamples(pts, step = STEP) {
  let L = 0; const cum = [0];
  for (let i = 2; i + 1 < pts.length; i += 2) cum.push(L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  if (!(L > 0)) return [];
  const n = Math.ceil(L / step), out = [];
  for (let k = 0, j = 1; k < n; k++) {
    const s = (k + .5) * L / n;
    while (j < cum.length - 1 && cum[j] < s) j++;
    const l = cum[j] - cum[j - 1];
    if (!l) continue;
    const ax = pts[j * 2 - 2], az = pts[j * 2 - 1], ux = (pts[j * 2] - ax) / l, uz = (pts[j * 2 + 1] - az) / l;
    out.push([ax + ux * (s - cum[j - 1]), az + uz * (s - cum[j - 1]), ux, uz, L / n]);
  }
  return out;
}

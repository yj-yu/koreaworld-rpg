// Plan of a power station from its entry in data/power/stations.json: rows of units on free ground, chimneys, coal heaps, sheds, gas blocks, silos, and what stands at the water.
import { LAND } from '../industry/place.mjs';
import { deg } from '../industry/map.mjs';
import { seaward } from './coast.mjs';
const { sin, cos, ceil, max, min, round, PI } = Math;
const BUNKER = 12, // m, the bunkers and the duct stand out of the boiler box (boiler.js)
  HALL = [36, 34], // breadth and height for units of 500 MW
  FILTER = 38;
/** One row: x along the row, hall in front (-z), then boilers, filters, chimneys */
export function row(T, r, mw) {
  const yaw = deg(r.yaw),
    s = sin(yaw),
    c = cos(yaw),
    [h, w, d] = r.boiler,
    n = r.units.length,
    big = max(...r.units.map(u => mw[u - 1])) >= 800,
    [hb, hh] = big ? [44, 40] : HALL,
    fw = w * 1.05,
    [high, pipe, group, form = 0] = r.stack,
    at = (u, v) => [r.at[0] + c * u + s * v, r.at[1] - s * u + c * v],
    near = { far: 40, bits: LAND, pad: 1 },
    vf = d / 2 + BUNKER + 5 + FILTER / 2,
    vs = vf + FILTER / 2 + 16;
  T.put('hall', ...at(0, -d / 2 - BUNKER - 3 - hb / 2), yaw + PI / 2, [n * r.pitch - 6, hb, hh], near) ||
    [-1, 1].forEach(e => T.put('hall', ...at((e * n * r.pitch) / 4, -d / 2 - BUNKER - 3 - hb / 2), yaw + PI / 2, [(n * r.pitch) / 2 - 8, hb, hh], near));
  r.units.forEach((unit, i) => {
    const u = (i - (n - 1) / 2) * r.pitch;
    T.put('boiler', ...at(u, 0), yaw, [h, w, d, unit], near);
    T.put('filter', ...at(u, vf), yaw, [fw, FILTER, unit], near);
  });
  for (let i = 0; i < n; i += group) {
    const k = min(group, n - i);
    T.put('flue', ...at((i + (k - 1) / 2 - (n - 1) / 2) * r.pitch, vs), yaw, [high, pipe, k, r.units[i], form], { ...near, far: 90 });
  }
}
export function station(T, s) {
  const { M } = T,
    units = s.mw?.length || s.blocks.reduce((n, b) => n + b[3], 0),
    turn = [0, PI / 2, 0.3, -0.3];
  // the water first: nothing on land may stand in its way
  const sea = [];
  for (const [x, z, l, head, n] of s.jetty ? [s.jetty] : []) {
    const q = seaward(M, x, z, l, head);
    if (!q) T.lost.push('jetty');
    else {
      sea.push(q);
      T.keep('jetty', q, [l, head, n]);
      const ship = T.afloat(q.x + sin(q.yaw) * (l / 2 + 22), q.z + cos(q.yaw) * (l / 2 + 22), q.yaw + PI / 2, 38, 225, 40);
      M.take({ ...q, w: head, l }, 2);
      if (ship) T.keep('ship', ship, [3, 225, 32, 19, 4, 12]);
      else T.lost.push('ship at the jetty');
    }
  }
  if (s.outfall) {
    const [x, z, l, w] = s.outfall,
      q = seaward(M, x, z, l, w * 1.6, 0.9);
    if (q) T.keep('outfall', M.take({ ...q, w: w * 2, l }), [l, w, 1, units]);
    else T.lost.push('outfall');
  }
  for (const [x, z, h, n, pitch, w, gate] of s.walls || []) T.keep('tidewall', { x, z, yaw: deg(h) }, [n, pitch, w, gate], true);
  for (const [x, z, h, w, d, high, unit] of s.over || []) {
    // the box alone covers the footprint; bunkers and ducts are left to the map's own buildings beside it
    T.keep('cover', { x, z, yaw: deg(h) }, [high, d + 1.6, w + 1.6, unit], true);
  }
  for (const r of s.rows || []) row(T, r, s.mw);
  for (const [x, z, h, ...a] of s.pairs || []) T.put('pair', x, z, deg(h), a, { far: 160, turn });
  for (const [x, z, h, pipe, n, first] of s.stacks || []) T.put('flue', x, z, 0, [h, pipe, n, first, 0], { far: 160 });
  for (const [x, z, h, l, n] of s.piles || [])
    for (let i = 0; i < n; i++) {
      const yaw = deg(h),
        u = (i - (n - 1) / 2) * 66;
      for (const k of [1, 0.7, 0.45]) {
        const q = T.put('pile', x + cos(yaw) * u, z - sin(yaw) * u, yaw, [round(l * k), 42, 14, 0], { far: 140, turn: [0, PI / 2], say: k < 0.5 });
        if (!q) continue;
        T.put('stacker', q.x + cos(q.yaw) * 31, q.z - sin(q.yaw) * 31, q.yaw, [42, round(l * k * 0.8)], { far: 24, say: false });
        break;
      }
    }
  for (const [x, z, h, ...a] of s.sheds || []) T.put('shed', x, z, deg(h), a, { far: 200, turn });
  for (const [x, z, h, l] of s.belts || []) for (const k of [1, 0.75, 0.5]) if (T.put('gallery', x, z, deg(h), [round(l * k), 6, 34], { far: 120, turn: [0, 0.25, -0.25, 0.5, -0.5], say: k < 0.6 })) break;
  let unit = 1;
  for (const [x, z, h, n] of s.blocks || []) {
    const yaw = deg(h),
      wide = ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const u = ((i % wide) - (wide - 1) / 2) * 24,
        v = i < wide ? -34 : 34;
      T.put('hrsg', x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v, yaw, [s.heat ? 80 : 60, unit++], { far: 220, turn: [0, PI / 2, PI, -PI / 2, 0.3, -0.3], pad: 2 });
    }
  }
  for (const [x, z, h, n] of s.cells || []) for (const k of [n, ceil(n / 2)]) if (T.put('cells', x, z, deg(h), [k, 1, units], { far: 200, turn, say: k < n })) break;
  for (const [x, z, h, ...a] of s.silos || []) T.put('silo', x, z, deg(h), a, { far: 160, turn });
  if (s.skyline) {
    const [[ax, az], [bx, bz]] = s.skyline;
    for (let i = 0; i < units; i++) {
      const t = (i + 0.5) / units;
      T.put('reactor', ax + (bx - ax) * t, az + (bz - az) * t, 0, [64, 42], { far: 260, pad: 4 });
    }
  }
  return units;
}

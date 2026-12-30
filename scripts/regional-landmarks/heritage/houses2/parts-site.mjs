// A compound of several houses: one kit, one list of collision shapes, the bases, walls and gates of its yards.
import { cap } from '../houses/parts-garden-wall.mjs';
import { floor } from '../halls-south/parts-site.mjs';
import { C, quad, start } from '../gwana-west/parts-site.mjs';

export { C, quad };
export { publish } from '../gwana-west/parts-site.mjs';

/** Kit and collision list. block() takes a rectangle in the frame f and its top. */
export function compound(at) {
  const { k } = start(at), coll = [];
  const block = (f, x0, x1, z0, z1, top, y0 = null) => {
    const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const w = f.w([x, 0, z]); return [w[0], w[2]]; }), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const square = Math.abs(Math.sin(2 * f.m[3])) < 1e-6, r = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), top];
    coll.push(square ? (y0 == null ? r : [...r, null, y0]) : { pts: p, h: top });
  };
  return { k, coll, block };
}

const STONE = { size: 1.25, row: 0.36, hex: '#9b9080', amt: 0.24, deep: 5, joint: '#67625a' };
/** Face of field stones from y0 to y1 on the plane z of f, one crooked quadrangle a stone, the skirt below it down to -deep. */
export function rubble(f, x0, x1, y0, y1, z, o = {}) {
  const { size, row, hex, amt, deep, joint } = { ...STONE, ...o }, m = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / m, j = () => f.rng() * 0.2 * Math.min(size, row);
  quad(f, x0, x1, -deep, y1, z - 0.05, joint);
  for (let i = 0; i < m; i++) for (let x = x0, y = y0 + h * i; x < x1 - 0.05;) {
    let e = x + size * (0.65 + f.rng() * 0.7); if (x1 - e < size * 0.5) e = x1;
    f.poly([[x + 0.02 + j(), y + 0.015 + j(), z], [e - 0.02 - j(), y + 0.015 + j(), z], [e - 0.02 - j(), y + h - 0.01 - j() * 0.6, z], [x + 0.02 + j(), y + h - 0.01 - j() * 0.6, z]], f.v(hex, amt)); x = e;
  }
}
/** Terrace in the frame f whose top is a floor of the game. faces: sides that show stones, the others get a plain skirt. bottom: where the stones start, by side. */
export function base(s, f, x0, x1, z0, z1, y, { faces = 'sew', bottom = {}, top = '#b3a284', ...o } = {}) {
  const X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  'senw'.split('').forEach((q, i) => { const g = f.at((x0 + x1) / 2, (z0 + z1) / 2, i * Math.PI / 2), [L, d] = i % 2 ? [Z, X] : [X, Z]; if (faces.includes(q)) rubble(g, -L, L, bottom[q] ?? 0, y, d, o); else quad(g, -L, L, -5, y, d, C.stoneDark); });
  floor(f, x0, x1, z0, z1, y, top); s.block(f, x0, x1, z0, z1, f.m[1] + y);
}

/**
 * Yard wall along [x, z, ground] points: field stones below, earth with thin courses above, tiled cap.
 * front: 1 for stones on the left of the walk, -1 on the right, 0 on both; the other side stays plain. coarse: larger stones and tiles.
 */
export function yardWall(s, pts, { h = 1.7, t = 0.44, foot = 0.8, body = '#b99e74', stone = '#8f8778', front = 0, coarse = 2.3, courses = 2 } = {}) {
  pts.slice(1).forEach(([x1, z1, g1 = 0], i) => {
    const [x0, z0, g0 = 0] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), f = s.k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.max(1, Math.ceil(Math.abs(g1 - g0) / 0.9)), top = h - 0.32;
    for (let j = 0; j < n; j++) {
      const a = L * j / n, b = L * (j + 1) / n, g = g0 + (g1 - g0) * (n > 1 ? j / (n - 1) : 0);
      for (const q of [1, -1]) {
        const v = q > 0 ? f.at(0, 0, 0, g) : f.at(a + b, 0, Math.PI, g), c = v.v(body, 0.05);
        if (front === -q || !courses) quad(v, a, b, -4, foot, t / 2, stone); else rubble(v, a, b, 0, foot, t / 2, { size: 0.62 * coarse, row: foot / Math.max(2, Math.round(foot / 0.3 / coarse)), hex: stone, deep: 2 });
        quad(v, a, b, foot, top, t / 2 - 0.02, [c, c, c.map(m => m * 0.7), c.map(m => m * 0.7)]);
        if (front !== -q) for (let m = 1; m <= courses; m++) { const y = foot + (top - foot) * m / (courses + 1); quad(v, a, b, y - 0.03, y + 0.03, t / 2 - 0.005, stone); }
      }
      cap(f.at(0, 0, 0, g), a, b, top, { t, step: 0.5 * coarse }); s.block(f, a, b, -t / 2, t / 2, g + h);
      for (const [x, r] of [[a, -1], [b, 1]]) quad(f.at(x, 0, r * Math.PI / 2, g), -t / 2, t / 2, -2, top + 0.2, 0, stone);
    }
  });
}

/** Small gate of two posts in a wall (ilgak): lintel, two board leaves standing open, tiled cap. It faces +z of its frame, the way through stays free. */
export function sideGate(s, x, z, turn, y = 0, { w = 1.6, h = 2.1, open = 1.3, leaf = C.board } = {}) {
  const f = s.k.at(x, z, turn, y), r = 0.11;
  for (const q of [1, -1]) {
    f.box(q * w / 2 - r, q * w / 2 + r, -0.4, h, -r, r, C.timber, { skip: 'tb', low: 0.7 }); s.block(f, q * w / 2 - 0.14, q * w / 2 + 0.14, -0.3, 0.3, y + h);
    f.beam([q * w / 2, h - 0.2, -0.55], [q * w / 2, h - 0.2, 0.55], 0.12, 0.16, C.timber, { ends: 'both' });
    const g = f.at(q * (w / 2 - r), -0.05, q > 0 ? Math.PI + open : -open); g.box(0, w / 2 - r, 0.08, h - 0.42, -0.03, 0.03, leaf, { skip: 'b', amt: 0.1 });
  }
  f.box(-w / 2 - 0.4, w / 2 + 0.4, h - 0.14, h + 0.06, -0.08, 0.08, C.timber, { skip: 't' }); f.box(-w / 2, w / 2, -0.4, 0.1, -0.09, 0.09, C.stone);
  cap(f, -w / 2 - 0.55, w / 2 + 0.55, h + 0.02, { t: 0.7, out: 0.36, rise: 0.5, step: 0.54 });
}

/** Steps between two levels that go down towards +z of the frame from its origin; every tread is a floor. */
export function flight(s, f, w, y1, y0, { rise = 0.2, tread = 0.34, hex = '#a89f8d' } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y1 - h * i, z = tread * i; f.box(-w / 2, w / 2, i === n - 1 ? y0 - 1.5 : y - h * 2, y - (i ? 0 : 0.005), z - 0.04, z + tread, hex, { skip: 'nb', amt: 0.18, low: 0.7 }); s.block(f, -w / 2, w / 2, z, z + tread, f.m[1] + y); }
}

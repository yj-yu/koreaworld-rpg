// A row of ranges that turns a corner in two folds of 45 degrees: the roofs are cut along the mitres, hips lie on the outer side.
import { C } from './parts-site.mjs';

/** Runs draw() and cuts what it adds along vertical planes [nx, nz, d] of the frame f: only nx x + nz z <= d stays. */
export function cut(f, planes, draw) {
  const from = f.b.buckets.map(o => o.idx.length), [cx, , cz, t] = f.m, c = Math.cos(t), s = Math.sin(t), out = draw();
  f.b.buckets.forEach((o, q) => {
    const idx = o.idx.splice(from[q]), at = i => [0, 1, 2].map(e => o.pos[i * 3 + e]), mix = (a, b, u) => { const n = o.pos.length / 3; for (const k of ['pos', 'norm', 'color']) for (let e = 0; e < 3; e++) o[k].push(o[k][a * 3 + e] + (o[k][b * 3 + e] - o[k][a * 3 + e]) * u); return n; };
    for (let i = 0; i < idx.length; i += 3) {
      let P = idx.slice(i, i + 3);
      for (const [nx, nz, d] of planes) {
        const side = P.map(v => { const [x, , z] = at(v), dx = x - cx, dz = z - cz; return nx * (dx * c - dz * s) + nz * (dx * s + dz * c) - d; }), Q = [];
        P.forEach((v, j) => { const w = P[(j + 1) % P.length], a = side[j], b = side[(j + 1) % P.length]; if (a <= 0) Q.push(v); if (a < 0 !== b < 0 && Math.abs(a - b) > 1e-6 && a !== 0 && b !== 0) Q.push(mix(v, w, a / (a - b))); }); P = Q;
      }
      for (let j = 1; j + 1 < P.length; j++) o.idx.push(P[0], P[j], P[j + 1]);
    }
  });
  return out;
}

/** Ridge of tiles over a mitre from the corner [x, z] of two ridges out to the eave: turn is the way it runs. */
export function mitre(k, x, z, turn, roof, { n = 3 } = {}) {
  const f = k.at(x, z, turn), L = roof.EZ / Math.cos(Math.PI / 8), P = i => { const u = i / n; return [0, roof.at(u * roof.EZ) + 0.1, u * L]; };
  for (let i = 0; i < n; i++) f.beam(P(i), P(i + 1), 0.28, 0.26, C.ridge, { ends: i === n - 1 ? 'q' : '', under: false });
}

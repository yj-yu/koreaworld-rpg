// Gate towers and raised halls: posts that run from their stones through a boarded floor up to the roof, open above and below.
import { openRoof } from '../gwana-west/parts-frame.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { office } from './parts-office.mjs';

/**
 * frame, roof and extra as in office(); frame.y is the top of the post stones. F: level of the floor, out: how far it stands beyond the posts,
 * wood: { beam, board }, rafters: colours of openRoof(). Returns the levels with the half sizes RX, RZ of the floor.
 */
export function tower(k, { frame, roof, extra, F, out = 0.42, wood, rafters, frames = [0], gap = 0.6 }) {
  const h = office(k, { ...frame, foot: 0, stone: null }, roof, extra), RX = h.X + out, RZ = h.Z + out, zs = h.S.w.P;
  deck(k, [-RX, RX], [-RZ, RZ], F, { t: 0.13, hex: wood.board, along: 'x', gap, edges: 'sewn' });
  for (const z of zs) k.beam([-RX, F - 0.29, z], [RX, F - 0.29, z], 0.2, 0.32, wood.beam, { ends: 'both' });
  for (const x of h.S.s.P) k.beam([x, F - 0.25, -RZ - 0.06], [x, F - 0.25, RZ + 0.06], 0.18, 0.24, wood.beam, { ends: 'both' });
  openRoof(k, h, { x0: h.inner[0], x1: h.inner[1], frames, ...rafters });
  return { ...h, RX, RZ };
}

/** Scrolled board that props the edge of a raised floor: from the post at x0 out to x1 at the top, on both faces of the plane z 0. */
export function cloudBoard(f, x0, x1, y0, y1, { hex, curl, t = 0.07 }) {
  const H = y1 - y0, w = x1 - x0, edge = [[0.3, 0], [0.5, 0.18], [0.36, 0.34], [0.72, 0.5], [0.56, 0.66], [1, 0.84], [1, 1]].map(([u, v]) => [x0 + w * u, y0 + H * v]), c = f.v(hex, 0.05), d = f.v(curl, 0.05);
  edge.slice(1).forEach(([x, y], i) => {
    const [a, b] = edge[i], P = [[x0, b], [a, b], [x, y], [x0, y]];
    f.poly(P.map(([u, v]) => [u, v, t]), i % 2 ? c : d); f.poly(P.map(([u, v]) => [u, v, -t]).reverse(), i % 2 ? c : d); f.poly([[a, b, t], [a, b, -t], [x, y, -t], [x, y, t]], c);
  });
}

/** Low closed railing between two posts on the plane z = d of frame f: a hand rail, a sill and boards between them that leave long slots. */
export function slotRail(f, x0, x1, y, d, { hex, h = 0.6, t = 0.07 }) {
  const L = x1 - x0, n = Math.max(2, Math.round(L / 0.8)), b = 0.09;
  for (const [u, v] of [[0, h * 0.42], [h - b, h]]) f.box(x0, x1, y + u, y + v, d - t / 2, d + t / 2, hex, { skip: 'ew', low: 0.8 });
  for (let i = 0; i <= n; i++) { const x = x0 + b + (L - 2 * b) * i / n; f.box(x - b, x + b, y + h * 0.42, y + h - b, d - t / 2, d + t / 2, hex, { skip: 'tb' }); }
}

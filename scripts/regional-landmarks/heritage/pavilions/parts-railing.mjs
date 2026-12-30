// Railings of raised floors: curved posts that carry the hand rail outside the edge (gyeja nangan) with cloud holes in the boards.

const OUT = [[-0.2, 0.05], [0.12, 0.09], [0.4, 0.22], [0.5, 0.17]]; // height and distance from the edge of the curved post

/** Along a line of corners [x, z], outside to the right of the walking direction when the line runs west to east along the front. */
export function gyeja(k, line, y, { gap = 0.62, c = '#6b5442', board = c, hole = '#2a211a', h = 0.5, apron = 0.16 } = {}) {
  line.slice(1).forEach(([x1, z1], j) => {
    const [x0, z0] = line[j], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = Math.max(1, Math.round(L / gap)), s = h / 0.5, e = 0.2;
    f.beam([-e, h + 0.03, 0.2], [L + e, h + 0.03, 0.2], 0.085, 0.085, c, { ends: 'both' });
    f.beam([0, 0.27, 0.09], [L, 0.27, 0.09], 0.06, 0.05, c, { ends: '' });
    f.box(0, L, -apron, 0.05, 0, 0.09, c, { skip: 'n', low: 0.7 });
    for (const q of [1, -1]) { const P = [[0, 0.05, 0.06 + q * 0.012], [L, 0.05, 0.06 + q * 0.012], [L, 0.25, 0.08 + q * 0.012], [0, 0.25, 0.08 + q * 0.012]]; f.poly(q > 0 ? P : P.reverse(), f.v(board, 0.05)); }
    for (let i = 0; i <= n; i++) {
      const u = L * i / n, a = u - 0.035, b = u + 0.035, col = f.v(c, 0.08), lo = col.map(v => v * 0.7);
      for (let m = 0; m + 1 < OUT.length; m++) {
        const [p, d] = OUT[m], [q, g] = OUT[m + 1], Y = v => v * s, t = 0.09;
        f.poly([[a, Y(p), d + 0.05], [b, Y(p), d + 0.05], [b, Y(q), g + 0.05], [a, Y(q), g + 0.05]], col);
        for (const [e1, o] of [[a, -1], [b, 1]]) { const P = [[e1, Y(p), d + 0.05], [e1, Y(p), d + 0.05 - t], [e1, Y(q), g + 0.05 - t], [e1, Y(q), g + 0.05]]; f.poly(o > 0 ? P : P.reverse(), lo); }
      }
      if (i < n) { const m = u + L / n / 2, w = 0.11, v = 0.15; f.poly([[m - w, v, 0.087], [m - w * 0.5, v - 0.045, 0.082], [m + w * 0.5, v - 0.045, 0.082], [m + w, v, 0.087], [m + w * 0.5, v + 0.045, 0.09], [m - w * 0.5, v + 0.045, 0.09]], hole); }
    }
  });
}

/** Low plain railing: two rails on short posts with a diamond or cross brace in every field. */
export function plainRail(k, line, y, { gap = 1.1, h = 0.46, c = '#6b5442', brace = true } = {}) {
  line.slice(1).forEach(([x1, z1], j) => {
    const [x0, z0] = line[j], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = Math.max(1, Math.round(L / gap));
    for (const [v, t] of [[h, 0.08], [h * 0.62, 0.055], [0.05, 0.08]]) f.beam([-0.08, v, 0], [L + 0.08, v, 0], t, t, c, { ends: 'both' });
    for (let i = 0; i <= n; i++) {
      const u = L * i / n; f.beam([u, 0, 0], [u, h + 0.05, 0], 0.075, 0.075, c, { ends: 'q', under: true });
      if (brace && i < n) f.box(u + L / n * 0.4, u + L / n * 0.6, h * 0.16, h * 0.56, -0.025, 0.025, c, { skip: 'tb' });
    }
  });
}

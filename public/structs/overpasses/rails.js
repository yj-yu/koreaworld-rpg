// A straight powder-coated railing with continuous horizontal rails and
// square posts. One profile along the span replaces hundreds of separate
// upright bars. The invisible collision shell remains closed.
export function railSection(kit, P, Y, side, offset, h, color, foot, hand) {
  const p = P[0], q = P.at(-1), y0 = Y[0], y1 = Y.at(-1);
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const u = (q[0] - p[0]) / length, v = (q[1] - p[1]) / length;
  const section = (x, y, r, d) => {
    const shape = [[x - r, y - d], [x - r, y + d], [x + r, y + d], [x + r, y - d], [x - r, y - d]];
    const face = side > 0 ? shape : shape.map(([s, t]) => [-s, t]).reverse();
    kit.skin([p, q], [y0, y1], face, color);
  };
  section(offset, h - .035, .046, .035);
  if (hand) section(offset - .1, hand, .026, .025);
  const bars = Math.ceil((h - .08 - foot) / .16);
  for (let i = 0; i < bars; i++) section(offset, foot + i * (h - .08 - foot) / bars, .016, .016);
  const posts = Math.ceil(length / 2);
  const turn = Math.atan2(v, u) + Math.PI / 4;
  for (let i = 0; i <= posts; i++) {
    const f = (.05 + i * (length - .1) / posts) / length;
    const x = p[0] + f * (q[0] - p[0]) - v * offset * side;
    const z = p[1] + f * (q[1] - p[1]) + u * offset * side;
    const y = y0 + f * (y1 - y0);
    kit.tube(x, z, .052, y - .04, y + h - .05, 4, color, turn);
  }
}

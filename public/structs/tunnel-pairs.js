// Two bores mapped closer together than one bore is wide (Namsan 2, Dongmangbong, Yeongjangsan): each used to be
// built at full width, so its inner wall stood in the lanes of the other. Returns the neighbour, the side it lies on
// (+1 right of the direction of P) and near(x, z), the half width left up to the middle of the two axes.
// open: one tube carries both directions and has no wall in between (Namsan 2).
const legD = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
};
const lineD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, legD(x, z, P[i - 1], P[i])); return d; };
export function borePair(items, it) {
  const { P } = it, w = it.w0 ?? it.w, W = w + 1.2, D = [0], Q = [];
  if (it.t !== 2) return null;
  // a pair starts and ends side by side: anything else is out before the measuring
  const by = (p, B) => [B[0], B.at(-1)].some(q => Math.abs(p[0] - q[0]) < 60 && Math.abs(p[1] - q[1]) < 60);
  items = items.filter(b => b !== it && b.t === 2 && by(P[0], b.P) && by(P.at(-1), b.P));
  if (!items.length) return null;
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (const f of [.1, .3, .5, .7, .9]) {
    let i = 1; while (i < P.length - 1 && D[i] < f * D.at(-1)) i++;
    const l = D[i] - D[i - 1] || 1, t = (f * D.at(-1) - D[i - 1]) / l, ux = (P[i][0] - P[i - 1][0]) / l, uz = (P[i][1] - P[i - 1][1]) / l;
    Q.push([P[i - 1][0] + ux * l * t, P[i - 1][1] + uz * l * t, ux, uz]);
  }
  for (const b of items) {
    if (Math.abs((b.w0 ?? b.w) - w) > .6) continue;
    if (Q.some(q => lineD(q[0], q[1], b.P) > W - .1)) continue;
    const [x, z, ux, uz] = Q[2], on = o => lineD(x - uz * o, z + ux * o, b.P), side = on(1) < on(-1) ? 1 : -1;
    const open = P.concat(b.P).some(p => Math.abs(p[0] - 1066) < .3 && Math.abs(p[1] - 2430.8) < .3);
    return { P: b.P, Y: b.Y, side, open, level: (px, pz) => {
      let d = 1e9, y = 0; for (let i = 1; i < b.P.length; i++) { const p = b.P[i - 1], q = b.P[i], e = legD(px, pz, p, q); if (e < d) { d = e; const h = Math.hypot(px - p[0], pz - p[1]), k = Math.hypot(px - q[0], pz - q[1]); y = b.Y[i - 1] + (b.Y[i] - b.Y[i - 1]) * h / (h + k || 1); } }
      return y;
    }, near: (px, pz) => lineD(px, pz, b.P) / 2 + (open ? .15 : -.05) };
  }
  return null;
}

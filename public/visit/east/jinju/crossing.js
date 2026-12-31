// Distances in metres across the Namgang. Positive q points to Manggyeong-dong.
// The land cover is coarse. A search limit or an isolated dry pixel is not a bank.
export function shore(wet, s, direction) {
  if (!wet(s, 0)) return null;
  for (let i = 1; i <= 140; i++) {
    const q = i * direction;
    if (!wet(s, q) && !wet(s, q + direction) && !wet(s, q + 3 * direction)) return q;
  }
  return null;
}

export function banks(wet, free, { s, wide }) {
  const n = shore(wet, s, -1), south = shore(wet, s, 1);
  if (n == null || south == null || south - n < 20) return null;
  // Let a ramp extend a little farther ashore when the bank runs obliquely.
  function landing(q, d) {
    for (let m = 0; m <= 6; m++) {
      const end = q + m * d;
      if (free(s, end + 4 * d) && [-wide / 2, 0, wide / 2].every(x => free(s + x, end + 2.5 * d))) return end;
    }
    return null;
  }
  const a = landing(n, -1), b = landing(south, 1);
  return a == null || b == null ? null : { n: a, s: b };
}

// One ticket opens both bars for the walk, even when sales end mid-crossing.
// Close only after the walker has cleared a bar. Turning around before stepping
// onto the bridge is allowed, leaving the area or changing bodies cancels entry.
export function passage(bank, fromNorth, current) {
  let entered = false;
  return (q, side) => {
    if (!current() || Math.abs(side) > 5) return false;
    const start = fromNorth ? q - bank.n : bank.s - q;
    const end = fromNorth ? bank.s - q : q - bank.n;
    if (start >= 0) entered = true;
    return end > -2.8 && start > (entered ? -2.8 : -9);
  };
}

// Estimated pontoon construction. The visible sloped boards and rails share
// endpoints with the walkable prisms. Length along a ramp includes its rise.
export function drawBridge(T, still, barrier, bank, bridge, yaw, point, height) {
  const { wide, up } = bridge, a = bank.n - 2.5, b = bank.s + 2.5;
  const ha = height(a), hb = height(b), parts = [], bars = [];
  const span = [[a, ha, a + 9, up], [a + 9, up, b - 9, up], [b - 9, up, b, hb]];
  const half = wide / 2;
  for (const [q0, y1, q1, y2] of span) {
    const n = Math.max(1, Math.round((q1 - q0) / 3.7));
    const tip = Math.atan2(y1 - y2, q1 - q0), length = Math.hypot(q1 - q0, y1 - y2) / n;
    const tilt = { ry: yaw, rx: tip };
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, q = q0 + (q1 - q0) * u, y = y1 + (y2 - y1) * u;
      const [x, z] = point(0, q);
      T.box(still, i & 1 ? 0xa98a62 : 0x9c7d56, x, y - .05 / Math.cos(tip), z, wide, .1, length + .02, tilt);
      if (y < up + .3) T.box(still, 0x3a6fa8, x, .12, z, wide * .9, .5, (q1 - q0) / n * .7, { ry: yaw });
      for (const side of [-half, half]) {
        const [rx, rz] = point(side, q);
        T.box(still, 0xe8e4da, rx, y + .5, rz, .06, 1, .06)
          .box(still, 0xe8e4da, rx, y + .92, rz, .04, .05, length, tilt);
        T.lit = .9;
        T.box(still, [0xff8fc0, 0xffe27a, 0xff6a4a][i % 3], rx, y + 1.05, rz, .14, .2, .14);
        T.lit = 0;
      }
    }
    const prism = (x0, x1, low, more) => ({
      low, top: Math.max(y1, y2) + more, rise: [q0, y1 + more, q1, y2 + more],
      pts: [[x0, q0], [x1, q0], [x1, q1], [x0, q1]],
    });
    parts.push(prism(-half, half, -1.5, 0));
    for (const x of [-half, half]) parts.push({ ...prism(x - .05, x + .05, -1, .95), in: true, see: true, guard: .6 });
  }
  // The striped bar used to be invisible. Both ends share one bone.
  for (const [q, h] of [[a + .4, ha], [b - .4, hb]]) {
    const y = h + (up - h) * .4 / 9;
    bars.push({ low: y - .5, top: y + 1.1, pts: [[-half, q - .08], [half, q - .08], [half, q + .08], [-half, q + .08]], see: true, guard: .8 });
    for (let i = 0; i < 7; i++) {
      const [x, z] = point((i - 3) * wide / 7, q);
      T.box(barrier, i & 1 ? 0xfff7da : 0xce3830, x, y + 1, z, wide / 7, .2, .16, { ry: yaw });
    }
  }
  return { parts, bars };
}

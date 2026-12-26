// Plan of an integrated steel works: blast furnaces of the documented volume, coke batteries with their quenching tower, sinter plants, ore heaps with stackers or the domes of Dangjin, the hot metal train on the plant's rails.
import { railOf } from '../lib/korea-cells.mjs';
const { sin, cos, atan2, hypot, PI, floor } = Math;
export function steel(T, s) {
  const { M } = T,
    turn = [0, PI / 2, 0.3, -0.3],
    blast = [];
  for (const [x, z, h, high, volume] of s.blast) {
    const q = T.put('blast', x, z, T.heading(h), [high, volume], { far: 420, turn });
    if (q) blast.push(q);
  }
  for (const [x, z, d, h] of s.domes) T.put('dome', x, z, 0, [d, h], { far: 420, pad: 5 });
  for (const [x, z, h, ...a] of s.sheds || []) T.put('shed', x, z, T.heading(h), a, { far: 300, turn });
  for (const [x, z, h, l] of s.coke) {
    const yaw = T.heading(h),
      q = T.put('coke', x, z, yaw, [l], { far: 420, turn });
    if (q) T.put('quench', q.x + sin(q.yaw) * (l * 0.5 + 40), q.z + cos(q.yaw) * (l * 0.5 + 40), q.yaw, [42], { far: 60 });
  }
  for (const [x, z, h, high] of s.sinter) T.put('sinter', x, z, T.heading(h), [high], { far: 380, turn });
  for (const [x, z, h] of s.piles)
    for (let i = 0; i < 4; i++) {
      const yaw = T.heading(h),
        u = (i - 1.5) * 62,
        q = T.put('pile', x + cos(yaw) * u, z - sin(yaw) * u, yaw, [240 - i * 20, 40, 13, [1, 1, 0, 2][i]], { far: 260, turn: [0, PI / 2] });
      if (q) T.put('stacker', q.x + cos(q.yaw) * 30, q.z - sin(q.yaw) * 30, q.yaw, [42, 160], { far: 24, say: false });
    }
  for (let i = 0; i < s.stacks; i++) {
    const b = blast[i % blast.length] || M,
      a = i * 2.4;
    T.put('stack', b.x + sin(a) * (120 + i * 22), b.z + cos(a) * (120 + i * 22), 0, [90 + floor(T.rnd() * 7) * 10, 4 + T.rnd() * 2], { far: 160 });
  }
  // galleries from the heaps up to the furnaces, where the ground is free
  for (const q of blast)
    for (const e of [-1, 1])
      T.put('gallery', q.x + cos(q.yaw) * e * 70, q.z - sin(q.yaw) * e * 70, q.yaw, [150, 6, 24], { far: 70, turn: [0, PI / 2], say: false });
  // the longest straight ground track near a furnace carries the train of torpedo cars
  const R = [];
  for (const q of blast)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        for (const [ax, az, bx, bz, st] of railOf(floor(q.x / 500) + i, floor(q.z / 500) + j))
          if (!st) R.push([hypot(bx - ax, bz - az), (ax + bx) / 2, (az + bz) / 2, atan2(bx - ax, bz - az)]);
  R.sort((a, b) => b[0] - a[0]);
  const used = [];
  for (const [, x, z, yaw] of R) {
    if (used.length >= s.torpedo) break;
    if (used.some(([a, b]) => hypot(a - x, b - z) < 300)) continue;
    const len = straight(x, z, yaw);
    if (len < 170) continue;
    used.push([x, z]);
    T.keep('torpedo', { x, z, yaw }, [len - 110], true);
  }
  if (used.length < s.torpedo) T.lost.push('torpedo');
  return blast.length;
}
/** Length of the straight run of ground track through a point, both ways, while some rail stays within 1 m of the line */
export function straight(x, z, yaw) {
  const on = v => {
    const a = x + sin(yaw) * v,
      b = z + cos(yaw) * v;
    return railOf(floor(a / 500), floor(b / 500)).some(([ax, az, bx, bz, st]) => {
      if (st) return false;
      const dx = bx - ax,
        dz = bz - az,
        t = Math.max(0, Math.min(1, ((a - ax) * dx + (b - az) * dz) / (dx * dx + dz * dz || 1)));
      return hypot(ax + dx * t - a, az + dz * t - b) < 1;
    });
  };
  let h = 0;
  while (h < 260 && on(h + 5) && on(-h - 5)) h += 5;
  return h * 2;
}

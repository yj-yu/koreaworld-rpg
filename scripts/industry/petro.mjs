// Plan of a refining and petrochemical complex: process units on the free ground between the mapped buildings, spheres and tanks in groups, pipe racks along the plant roads and between the units.
import { grid, FIELD } from './place.mjs';
const { floor, atan2, hypot, PI, min } = Math;
export function petro(T, s) {
  const { M } = T,
    yaw = T.heading(s.yaw),
    opt = { bits: FIELD, say: false },
    pick = (a, n, d) => a + floor(T.rnd() * n) * d;
  let units = 0;
  for (const [x, z, ...a] of s.stacks) T.put('stack', x, z, 0, a, { far: 140 });
  for (const [x, z, h] of s.flares) T.put('flare', x, z, 0, [h], { far: 140, pad: 12 });
  // racks first: along the roads, then a net between the units
  const inAny = (x, z) => s.areas.some(P => T.inside(x, z, P));
  for (const { P, hw } of M.roads)
    for (let i = 0; i + 3 < P.length; i += 2) {
      const dx = P[i + 2] - P[i],
        dz = P[i + 3] - P[i + 1],
        l = hypot(dx, dz),
        x = (P[i] + P[i + 2]) / 2,
        z = (P[i + 1] + P[i + 3]) / 2;
      if (l < 60 || !inAny(x, z)) continue;
      for (const e of [-1, 1])
        T.put(
          'rack',
          x + ((e * dz) / l) * (hw + 9),
          z - ((e * dx) / l) * (hw + 9),
          atan2(dx, dz),
          [min(180, floor((l * 0.8) / 12) * 12), 2 + floor(T.rnd() * 2)],
          { ...opt, far: 6 },
        );
    }
  for (const P of s.areas) {
    let k = 0;
    for (const [x, z] of grid(P, yaw, 150, 130)) {
      const across = k++ % 3 === 0;
      for (const l of [120, 84, 48]) if (T.put('rack', x, z, yaw + (across ? PI / 2 : 0), [l, pick(1, 3, 1)], { ...opt, far: 24 })) break;
    }
  }
  let tall = 0;
  for (const P of s.areas)
    for (const [x, z] of grid(P, yaw, 420, 380))
      if (tall < s.tall && T.put('stack', x, z, 0, [pick(80, 6, 8), 2.8 + T.rnd() * 1.6], { ...opt, far: 60 })) tall++;
  for (const P of s.areas)
    for (const [x, z] of grid(P, yaw, 74, 66)) {
      if (T.rnd() > s.fill) continue;
      units++;
      const near = { ...opt, far: 18 },
        zone = floor(T.M.x + x / 330) * 7 + floor(z / 310),
        kind = ((zone % 5) + 5) % 5,
        c = Math.cos(yaw),
        n = Math.sin(yaw),
        at = (u, v) => [x + c * u + n * v, z - n * u + c * v];
      if (kind === 0) {
        for (const u of [-13, 13]) T.put('sphere', ...at(u, 0), 0, [pick(15, 3, 3)], near);
      } else if (kind === 1) {
        const d = pick(22, 4, 8);
        T.put('tank', ...at(0, 0), 0, [d, d > 38 ? 16 : 13, d > 30 ? 1 : 0], near) || T.put('tank', ...at(0, 0), 0, [14, 11, 0], near);
      } else if (kind === 2) {
        T.put('cracker', ...at(-14, 0), yaw, [pick(38, 5, 6)], near);
        T.put('furnace', ...at(14, 4), yaw, [pick(44, 4, 5)], near);
        T.put('column', ...at(3, -18), 0, [pick(34, 6, 7), pick(3, 4, 0.7), pick(4, 4, 1)], near);
      } else {
        for (let i = 0; i < 4; i++) T.put('column', ...at(-18 + i * 11, 9 - (i % 2) * 6), 0, [pick(28, 9, 5), pick(2.4, 5, 0.8), pick(3, 5, 1)], near);
        if (kind === 3) T.put('cracker', ...at(4, -14), yaw + PI / 2, [pick(30, 4, 6)], near);
        else if (T.rnd() < 0.45) T.put('cooler', ...at(0, -16), yaw + PI / 2, [pick(2, 3, 1)], near);
        else T.put('sphere', ...at(8, -15), 0, [12], near);
      }
    }
  return units;
}

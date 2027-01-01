// Plan of a shipyard: docks of the documented size with their goliath cranes and hulls, ships at the quay, jib cranes along the docks, blocks and carriers on the free ground.
import { grid, LAND, FIELD, SEAWARD } from './place.mjs';
import { SILL } from '../../public/industry/crane.js';
const { floor, sin, cos, max, min, PI, round } = Math;
const SUNK = 12;
const TURN = [0, 0.035, -0.035, 0.087, -0.087, 0.17, -0.17, 0.3, -0.3, PI / 2];
/** Free ground for a dock of the documented size; where sheds of the map leave no room it is drawn as wide but shorter. The gate end may reach into the water */
function room(M, x, z, yaw, { size: [long, W], gate }) {
  for (const f of [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.43]) {
    const L = round(long * f);
    for (let d = 0; d <= 360; d += 9)
      for (let i = 0, m = d ? max(6, round(d / 8)) : 1; i < m; i++)
        for (const t of TURN) {
          const q = { x: x + sin((i / m) * 2 * PI) * d, z: z + cos((i / m) * 2 * PI) * d, yaw: yaw + t, w: W + 4, l: L + 8 },
            s = sin(q.yaw),
            c = cos(q.yaw),
            part = (v, l) => ({ ...q, x: q.x + s * v, z: q.z + c * v, l });
          if (M.free(part(-gate * L * 0.09, L * 0.82 + 8), LAND) && M.free(part(gate * L * 0.41, L * 0.18 + 8), SEAWARD)) return [M.take(q, 2), L];
        }
  }
  return [null, 0];
}
/** A goliath where both its rails have free ground (the girder passes over roofs); where(e, i): middle, a point e metres to its side and heading of try i. Narrower spans are tried after the given one */
function crane(T, [cap, high, span, paint], W, where) {
  for (const w of [span, 200, 180, 165, 150, 140, 128, 116, 104].filter(w => w <= span && w > W + 8))
    for (let i = 0; i < 60; i++) {
      const at = where(0, i);
      if (!at) continue;
      const legs = [-1, 1].map(e => {
        const [x, z] = where(e * (w / 2 + 2.5), i).leg;
        return { x, z, yaw: at.yaw, w: 5, l: high * SILL * 2 + 8 };
      });
      if (legs.every(l => T.M.free(l, LAND))) {
        legs.forEach(l => T.M.take(l, 1));
        T.keep('goliath', { x: at.p[0], z: at.p[1], yaw: at.yaw }, [w, high, cap, paint]);
        return true;
      }
    }
  return false;
}
export function yard(T, s) {
  const { M } = T,
    docks = [],
    over = [];
  for (const d of s.docks) {
    const [x, z, h] = d.at,
      [, W] = d.size,
      [q, L] = room(M, x, z, T.heading(h), d);
    if (!q) {
      T.lost.push(`dock ${d.size}`);
      over.push(...d.cranes);
      continue;
    }
    if (L < d.size[0]) T.short.push([d.size[0], L]);
    T.keep('dock', q, [L, W, d.gate]);
    docks.push({ ...q, L, W, gate: d.gate });
    const s0 = sin(q.yaw),
      c0 = cos(q.yaw),
      at = (u, v) => [q.x + c0 * u + s0 * v, q.z - s0 * u + c0 * v];
    // hulls side by side and one behind the other, in different states: the one at the gate is the furthest
    const H = [...d.hulls],
      [t0, l0, b0, deep0] = H[0] || [];
    if (l0 > L - 16) {
      // too short for the ship: only its after half has been built
      const n = max(1, floor((W - 4) / (b0 + 10)));
      if (l0 * 0.58 < L - 16)
        for (let j = 0; j < n; j++) {
          const p = at((j - (n - 1) / 2) * (W / n), 0);
          T.keep('ship', { x: p[0], z: p[1], yaw: q.yaw + (d.gate > 0 ? PI : 0) }, [t0, l0, b0, deep0, 1, SUNK]);
        }
      H.length = 0;
    }
    let v = d.gate * (L / 2 - 8);
    H.forEach((k, i) => {
      const [type, l, b, deep] = k,
        n = max(1, floor((W - 4) / (b + 10))),
        stage = [3, 1, 0][i % 3];
      if (Math.abs(v - d.gate * l) > L / 2) return;
      for (let j = 0; j < n; j++) {
        const p = at((j - (n - 1) / 2) * (W / n), v - (d.gate * l) / 2);
        T.keep('ship', { x: p[0], z: p[1], yaw: q.yaw + (d.gate > 0 ? PI : 0) }, [type, l, b, deep, j % 2 && stage === 3 ? 2 : stage, SUNK]);
      }
      v -= d.gate * (l + 14);
    });
    if (H.length && Math.abs(v + (d.gate * L) / 2) > 90) {
      const [type, l, b, deep] = H[0],
        p = at(0, (v - (d.gate * L) / 2) / 2);
      const m = min(l * 0.5, Math.abs(v + (d.gate * L) / 2) - 20);
      T.keep('ship', { x: p[0], z: p[1], yaw: q.yaw + (d.gate > 0 ? PI : 0) }, [type, round(m * 1.05), b, deep, 0, SUNK]);
    }
    for (const c of d.cranes)
      if (
        !crane(T, c, W, (e, i) => {
          const v = (c[4] - 0.5) * L + (i % 2 ? 1 : -1) * floor((i + 1) / 2) * 7;
          return Math.abs(v) < L / 2 + 30 && { p: at(0, v), leg: at(e, v), yaw: q.yaw };
        })
      )
        over.push(c);
  }
  // a crane that finds no room for its rails at a dock spans the block field instead
  const fields = s.areas,
    yaw = docks[0]?.yaw ?? 0;
  for (const c of over) {
    let done = false;
    for (const P of fields)
      for (const [x, z] of grid(P, yaw, 24, 24))
        if (!done) done = crane(T, c, 60, (e, i) => i < 1 && { p: [x, z], leg: [x + cos(yaw) * e, z - sin(yaw) * e], yaw });
    if (!done) T.lost.push(`goliath ${c[0]}`);
  }
  for (const [x, z, h, type, l, b, deep] of s.quay) {
    const q = T.afloat(x, z, T.heading(h), b + 6, l + 10);
    if (q) T.keep('ship', q, [type, l, b, deep, 4, 9]);
    else T.lost.push(`ship ${x},${z}`);
  }
  let n = 0;
  const paints = [0, 1, 2, 3];
  for (const d of docks)
    for (const e of [-1, 1])
      for (let v = -d.L / 2 + 50; v < d.L / 2 && n < s.jibs; v += 150) {
        const c = cos(d.yaw),
          k = sin(d.yaw),
          u = e * (d.W / 2 + 14);
        if (
          T.put('jib', d.x + c * u + k * v, d.z - k * u + c * v, d.yaw, [46 + floor(T.rnd() * 4) * 5, 46 + floor(T.rnd() * 3) * 6, paints[n % 4]], {
            far: 26,
            bits: LAND,
            say: false,
          })
        )
          n++;
      }
  let carriers = 0;
  for (const P of fields)
    for (const [x, z] of grid(P, yaw, 90, 170))
      if (carriers < s.carriers && T.put('carrier', x, z, yaw + (carriers % 2 ? PI / 2 : 0), [7, 17, 8, 90], { far: 40, bits: FIELD, say: false })) carriers++;
  for (const P of fields)
    for (const [x, z] of grid(P, yaw, 38, 33)) {
      const r = T.rnd();
      if (r > (s.blocks || 0.72)) continue;
      r < 0.08
        ? T.put('plates', x, z, yaw, [26, 11], { far: 10, bits: FIELD, say: false })
        : T.put(
            'block',
            x,
            z,
            yaw + (T.rnd() < 0.5 ? 0 : PI / 2),
            [floor(T.rnd() * 3.4), 15 + floor(T.rnd() * 4) * 3, 14 + floor(T.rnd() * 3) * 3, 6 + floor(T.rnd() * 5) * 2.5],
            { far: 10, bits: FIELD, say: false },
          );
    }
  return docks.length;
}

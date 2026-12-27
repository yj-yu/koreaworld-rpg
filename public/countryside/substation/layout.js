// What stands in a yard and where: bays with their gantries, buses, transformers, halls, lightning masts, the fence with its gate. Pure numbers in the (u, v) of plan.js.
//   Every entry is a unit that index.js draws at a level of its own, so that a player at one fence gets the details of that fence and not of a yard 300 m long.
// ESTIMATED: the whole arrangement, after common single line diagrams (arrester, line disconnector, breaker, current transformer, bus disconnector, double bus).
import { EDGE, GIS, INDOOR, INDOOR_SIZE, OPEN, gantry } from './plan.js';
const { ceil, floor, hypot, max, min } = Math;

/** Distance of each row of apparatus from the gantry, in sizes s of plan.js */
export const ROWS = { arrester: 3, line: 7, breaker: 11.3, current: 14.2, bus: 16.8, first: 21, second: 26 };
export const PHASE = 1.5; // between the tubes of a bus, in sizes
export const PANEL = 24; // metres of fence in one unit
export const GATE = 7;

export function layout(s) {
  const { c, w, d } = s, k = c.s, left = -w / 2, U = [];
  const strip = s.type === INDOOR ? INDOOR_SIZE.strip : c.strip, used = side => s.lines.some(l => l.side === side), swing = w / 2 - EDGE;
  U.push({ id: 'g', kind: 'ground', u: 0, v: 0, r: hypot(w, d) / 2 });
  for (const l of s.lines) { const g = gantry(s, l.side, l.bay); U.push({ id: 'b' + l.side + l.bay, kind: 'bay', ...g, r: c.portal / 2 }); }
  if (s.type === OPEN) {
    for (let side = 0; side < s.sides; side++) if (used(side)) {
      const g = gantry(s, side, 0);
      for (const [n, row] of [ROWS.first, ROWS.second].entries()) U.push({ id: `u${side}${n}`, kind: 'bus', u0: left + strip - 1.5 * k, u1: swing, u: (left + strip + swing) / 2, v: g.v - g.out * row * k, r: (swing - left - strip) / 2 });
    }
  }
  // transformers side by side in the strip, turned so that their high voltage side looks at the buses
  if (s.type !== INDOOR) {
    const pitch = 12.5 * k, room = d - 14 * k, n = max(1, min(s.kv === 154 ? 3 : 4, floor(room / pitch))), u = left + strip - 8.5 * k;
    for (let i = 0; i < n; i++) U.push({ id: 't' + i, kind: 'transformer', u, v: (i - (n - 1) / 2) * pitch, r: 5 * k, wall: i < n - 1 ? pitch / 2 : 0 });
  }
  if (s.type === INDOOR) U.push({ id: 'h', kind: 'indoor', u: left + 19.5, v: -1, l: 25, b: 27, h: 13.5, r: 18 });
  else {
    const l = min(d * .42, 26 * k ** .5), b = 9 + 2.5 * k;
    U.push({ id: 'h', kind: 'control', u: left + 4.5 + b / 2, v: -d / 2 + 6 + l / 2, l: b, b: l, h: s.kv === 154 ? 4.8 : 8.6, r: hypot(b, l) / 2 });
  }
  if (s.type === GIS) {
    const b = 11 * k ** .8, l = w - strip - EDGE - 6, both = used(0) && used(1) || s.sides === 2;
    U.push({ id: 's', kind: 'switchgear', u: left + strip + l / 2 + 1, v: both ? 0 : d / 2 - (EDGE + 13) * k - b / 2, l, b, h: 8.5 * k ** .6, r: hypot(l, b) / 2 });
  }
  // lightning masts stand clear of the bays, at the corners
  const m = 3.2, H = c.top * 1.45;
  for (const [i, [a, b]] of [[left + m, d / 2 - m], [w / 2 - m, d / 2 - m], [w / 2 - m, -d / 2 + m]].entries()) U.push({ id: 'm' + i, kind: 'mast', u: a, v: b, h: H, r: 1 });
  // fence panels: side 0 front (+v), 1 right end, 2 back, 3 the end with the gate
  for (const [side, L] of [w, d, w, d].entries()) {
    const n = ceil(L / PANEL);
    for (let i = 0; i < n; i++) {
      const t = -L / 2 + (i + .5) * L / n, [u, v, a] = [[t, d / 2, 0], [w / 2, t, Math.PI / 2], [t, -d / 2, Math.PI], [left, t, -Math.PI / 2]][side];
      U.push({ id: `~${side}.${i}`, kind: 'fence', u, v, a, l: L / n, r: L / n / 2, near: true, sign: i % 2 === 0 });
    }
  }
  const gate = { u: left, v: d / 2 - max(7, 6 * k) };
  U.push({ id: 'e', kind: 'gate', ...gate, a: -Math.PI / 2, r: GATE / 2 + 2 });
  return U;
}

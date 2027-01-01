// Jinju Hyanggyo, Okbong-dong, climbing a steep hillside. Published (encykorea.aks.ac.kr
// E0054928 and the heritage wiki): from front to back the gate pavilion Punghwaru, two
// dormitories of five bays, the lecture hall Myeongnyundang of seven bays, the inner gate,
// two side shrines of five bays and the shrine hall of six kan. Place, turn and roof size of
// every building: an aerial view (viewed only). Estimated: that the six kan are three by
// two bays, which house has which use in the lower court, hipped gable of the lecture hall, heights, colours, walls, stairs.
import { createLeveled } from '../leveled-kit.mjs';
import { boxPts } from './hanok.mjs';
import { groundOf, put, shrine, side, hall, dorm, gate, pavilion, courtWalls, lampStone, flight } from './school.mjs';

const ground = groundOf([-50, -40, -30, -20, -10, 0, 10, 20, 30, 40], [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50],
  [[1.2, 6.0, 10.1, 13.3, 15.5, 17.2, 18.8, 20.3, 21.1, 21.3], [-0.3, 4.2, 8.1, 11.0, 12.6, 13.6, 14.6, 15.9, 16.7, 17.1], [-1.8, 2.2, 5.8, 8.1, 9.0, 9.5, 10.2, 11.4, 12.2, 12.8], [-3.6, 0.2, 3.5, 5.3, 5.8, 5.8, 6.2, 7.3, 8.2, 9.1], [-5.5, -1.9, 1.0, 2.6, 3.1, 2.8, 2.9, 3.8, 4.9, 6.1], [-7.2, -4.3, -2.2, -0.8, 0.0, 0.0, 0.2, 1.0, 2.2, 3.3], [-8.9, -6.8, -5.3, -4.0, -2.9, -2.5, -2.1, -1.4, -0.4, 0.6], [-10.7, -9.3, -7.9, -6.6, -5.4, -4.7, -4.1, -3.4, -2.7, -2.1], [-12.8, -11.7, -10.5, -9.1, -7.9, -7.1, -6.5, -5.9, -5.5, -5.2], [-14.8, -14.0, -12.8, -11.6, -10.5, -9.7, -9.1, -8.7, -8.6, -8.6], [-16.7, -16.0, -14.8, -13.8, -12.9, -12.3, -11.9, -11.8, -11.7, -11.8]]);
const Q = Math.PI / 2, A = -.785, S = -.72, TOP = { x: 10.4, z: -21.5, ry: A }, LOW = { x: -5.2, z: 21.2, ry: S };
const rel = (f, a, t) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return { x: f.x + a * c + t * s, z: f.z - a * s + t * c }; };
const H = {
  shrine: { ...TOP, X: 8.5, Z: 6.1, up: .9, h: 10 },
  muW: { ...rel(TOP, -13.2, 11.6), X: 5.7, Z: 2.8, ry: A + Q, up: .8, h: 4.8 }, muE: { ...rel(TOP, 13.2, 11.6), X: 5.7, Z: 2.8, ry: A - Q, up: .8, h: 4.8 },
  gate: { ...rel(TOP, 1, 17.2), X: 4.4, Z: 2.1, ry: A, up: .5 },
  hall: { ...LOW, X: 11, Z: 4.7, up: .9, h: 8 },
  annex: { x: -22.6, z: 9.6, X: 6.2, Z: 3, ry: S, up: .7, h: 5 },
  dormW: { x: -32.4, z: 15.2, X: 5.9, Z: 2.8, ry: .8, up: .7, h: 5 }, dormE: { x: -12.6, z: 30, X: 5.4, Z: 2.9, ry: -2.3, up: .7, h: 5 },
  tower: { x: -27.3, z: 25, X: 6.3, Z: 3.7, ry: -.76, up: .7 },
};
for (const h of Object.values(H)) h.y = +(ground(h.x, h.z) + h.up).toFixed(2);
const P = (f, a, t) => { const p = rel(f, a, t); return [p.x, p.z]; };
const wall = (f, ...pts) => pts.slice(1).map((q, i) => [...P(f, ...pts[i]), ...P(f, ...q)]);
const WALLS = [...wall(TOP, [-3.4, 17.2], [-17.6, 17.2], [-17.6, -7.6], [17.8, -7.6], [17.8, 17.2], [5.4, 17.2])];

export function jinju() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 6 }), down = -4.2;
  put(L, H.shrine, L => shrine(L, { ...H.shrine, down, rise: 3.3, base: 1.7 }));
  for (const k of ['muW', 'muE']) put(L, H[k], L => side(L, { ...H[k], bays: 5, down }));
  put(L, H.gate, L => gate(L, { ...H.gate, bays: 3, doors: [0, 1, 2], down, stair: 1.6 }));
  put(L, H.hall, L => hall(L, { ...H.hall, bays: 7, rooms: 2, kind: 'paljak', down, rise: 2.9 }));
  for (const k of ['dormW', 'dormE']) put(L, H[k], L => dorm(L, { ...H[k], bays: 4, open: [1], down }));
  put(L, H.annex, L => side(L, { ...H.annex, bays: 3, down }));
  put(L, H.tower, L => pavilion(L, { ...H.tower, down, low: 2.4, storey: 2.3, rise: 2.2 }));
  courtWalls(L, WALLS, ground);
  // The long stair from the gate pavilion past the lecture hall up to the inner gate.
  flight(L, ground, [-24, 21.6], [-14.4, 10], 2.4, 14);
  flight(L, ground, [-13.6, 9], [-2.6, -5.6], 2.4, 20);
  flight(L, ground, P(TOP, 1, 14.8), P(TOP, 0, 8.6), 2.2, 9);
  const p = P(TOP, 3, 10); lampStone(L, p[0], ground(...p), p[1]);
  const box = (h, x0, x1, i, a) => ({ pts: boxPts(h, x0, x1, -h.Z + i, h.Z - i), h: +(h.y + a).toFixed(1) });
  const coll = Object.values(H).filter(h => h.h).map(h => box(h, -h.X + 1.1, h.X - 1.1, 1, h.h)).concat([box(H.gate, -4, -1.4, .8, 4), box(H.gate, 1.4, 4, .8, 4), box(H.tower, -3.8, -1.3, 1.2, 7), box(H.tower, 1.3, 3.8, 1.2, 7)],
    WALLS.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), n = [-(d - b) / l * .3, (c - a) / l * .3]; return { pts: [[a + n[0], b + n[1]], [c + n[0], d + n[1]], [c - n[0], d - n[1]], [a - n[0], b - n[1]]].map(p => p.map(v => +v.toFixed(2))), h: +(Math.max(ground(a, b), ground(c, d)) + 1.8).toFixed(1) }; }));
  return { L, coll, H, ground, extent: [-42, 34, -44, 42] };
}

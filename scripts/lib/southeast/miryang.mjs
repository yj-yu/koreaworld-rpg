// Miryang Hyanggyo, Gyo-dong. Published (encykorea.aks.ac.kr E0020433 and the heritage
// wiki): shrine court behind and to the left of the school court, shrine facing south and
// school facing south-east; shrine hall 3 by 2 bays, side shrines 3 by 1, lecture hall 5 by
// 3, dormitories 5.5 and 6 by 1.5, all with gable roofs; Punghwaru 3 by 2 bays, the only
// building of two storeys, with a hipped gable roof. Position, turn and size of the nine
// roofs: OpenStreetMap (ODbL). Estimated: heights, joinery, colours, court walls, stairs.
import { createLeveled } from '../leveled-kit.mjs';
import { boxPts } from './hanok.mjs';
import { groundOf, put, shrine, side, hall, dorm, gate, pavilion, courtWalls, lampStone, flight } from './school.mjs';

const ground = groundOf([-48, -35, -22, -9, 4, 17, 30, 43, 56], [-48, -35, -22, -9, 4, 17, 30],
  [[9.5, 10.2, 10.4, 10.5, 10.6, 10.6, 10.6, 10.6, 10.8], [6.9, 7.6, 7.6, 7.2, 7.2, 6.8, 6.7, 6.7, 6.7], [4, 4.7, 4.7, 4.3, 4.1, 3.5, 3.3, 3, 3], [1.2, 1.6, 1.6, 1.8, 1.6, .9, .6, 0, -.2], [-2.3, -1.7, -1.2, -.7, -.8, -1.5, -2.3, -2.6, -2.7], [-5.4, -4.6, -3.8, -3.2, -3.2, -3.4, -4.2, -4.9, -5.2], [-8, -7.2, -6.3, -5.7, -5.7, -5.9, -6.5, -6.8, -7.4]]);
const Q = Math.PI / 2, A = .11, S = .453;
const H = {
  shrine: { x: -28.4, z: -21.55, X: 7.25, Z: 5.3, ry: A, up: .5, h: 9 }, muW: { x: -36.5, z: -7.55, X: 4.25, Z: 2.3, ry: A + Q, up: .3, h: 4.5 }, muE: { x: -18, z: -9.8, X: 4.2, Z: 2.3, ry: A - Q, up: .3, h: 4.5 },
  gate: { x: -25.5, z: 5.25, X: 10.5, Z: 2.3, ry: A, up: .3 },
  hall: { x: 1.6, z: -12.95, X: 10.55, Z: 5.55, ry: S, up: .5, h: 8 }, dormE: { x: 19.6, z: -6.6, X: 6.75, Z: 3, ry: S - Q, up: .5, h: 5 }, dormW: { x: -4.85, z: 4.9, X: 6.8, Z: 3, ry: S + Q, up: .5, h: 5 },
  tower: { x: 14.25, z: 16.85, X: 6.45, Z: 4.8, ry: S, up: .5 },
  office: { x: 31.9, z: -13.15, X: 7.5, Z: 3.55, ry: .44, up: .3, h: 5 },
};
for (const h of Object.values(H)) h.y = +(ground(h.x, h.z) + h.up).toFixed(2);
const WALLS = [[-39.5, -30.5, -17, -33], [-39.5, -30.5, -36.5, 6.3], [-17, -33, -14.6, 3], [-12.5, 9.7, 7.9, 20], [20.6, 13.7, 28.5, 9.5], [28.5, 9.5, 20.3, -14.5]];

export function miryang() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, seed: 6 });
  put(L, H.shrine, L => shrine(L, { ...H.shrine, rise: 2.9 }));
  for (const k of ['muW', 'muE']) put(L, H[k], L => side(L, H[k]));
  put(L, H.gate, L => gate(L, { ...H.gate, bays: 7, doors: [2, 3, 4] }));
  put(L, H.hall, L => hall(L, { ...H.hall, down: -3.4 }));
  put(L, H.dormE, L => dorm(L, { ...H.dormE, bays: 6, open: [2] })); put(L, H.dormW, L => dorm(L, { ...H.dormW, bays: 6, open: [3] }));
  put(L, H.tower, L => pavilion(L, { ...H.tower, down: -3.4 }));
  put(L, H.office, L => dorm(L, { ...H.office, bays: 5, open: [1, 2] }));
  courtWalls(L, WALLS, ground);
  flight(L, ground, [11.6, 11.6], [6.3, .4], 2.6, 9); lampStone(L, -23.5, ground(-23.5, -8), -8);
  flight(L, ground, [-25.3, 2], [-26.8, -12.6], 2.2, 9);
  const B = (h, i, a) => ({ pts: boxPts(h, -h.X + i, h.X - i, -h.Z + i, h.Z - i), h: +(h.y + a).toFixed(1) });
  const part = (h, x0, x1, i, a) => ({ pts: boxPts(h, x0, x1, -h.Z + i, h.Z - i), h: +(h.y + a).toFixed(1) });
  const coll = Object.values(H).filter(h => h.h).map(h => B(h, 1.1, h.h)).concat([part(H.gate, -9.9, -4.3, .8, 4), part(H.gate, 4.3, 9.9, .8, 4), part(H.tower, -5, -1.8, 1.4, 8), part(H.tower, 1.8, 5, 1.4, 8)],
    WALLS.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), n = [-(d - b) / l * .3, (c - a) / l * .3]; return { pts: [[a + n[0], b + n[1]], [c + n[0], d + n[1]], [c - n[0], d - n[1]], [a - n[0], b - n[1]]].map(p => p.map(v => +v.toFixed(2))), h: +(Math.max(ground(a, b), ground(c, d)) + 1.8).toFixed(1) }; }));
  return { L, coll, H, ground };
}

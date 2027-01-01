// A surveyed rest area as unit boxes for the one instanced mesh of props/rest-areas.js: asphalt, paint, parked vehicles, small
// buildings. Heights follow the terrain H. Item: { x, y, z, yaw, s: [along x, up, along z], col, g?: slope [per x, per z], r?: seen from }.
import { BAY, BIG, EV, FUEL, HALL, SHELTER, SIGN, STEP, TOILET, baysOf, chance, worldOf } from './frame.js';

const { atan2, hypot, max, min, ceil } = Math, lin = c => c.map(v => v ** 2.2);
const ASPHALT = lin([.33, .335, .34]), WHITE = lin([.9, .9, .88]), YELLOW = lin([.85, .66, .12]), GREEN = lin([.2, .55, .35]), WALL = lin([.8, .77, .7]), ROOF = lin([.42, .45, .48]), LIGHT = lin([.88, .89, .9]), POST = lin([.55, .57, .6]), GLASS = lin([.13, .15, .18]), WOOD = lin([.5, .36, .24]), BLUE = lin([.12, .4, .68]);
const PAINTS = [[.88, .88, .87], [.7, .71, .73], [.1, .1, .11], [.42, .43, .45], [.14, .22, .42], [.6, .1, .1]].map(lin), COACH = [[.92, .92, .9], [.62, .78, .88], [.9, .86, .72]].map(lin);
const LINE_R = 80, CAR_R = 220; // paint and parked cars are not drawn farther away than this
export const PARKED = .3, CARS_MOST = 60; // share of bays with a standing car, an estimate as in rest-areas.js

// A flat box on sloping ground: tilted with it, no corner of the ground above it. (dx, dz) is the way its x side runs.
export function lay(H, x, z, dx, dz, w, l, thick, col, lift, r) {
  const c = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([p, q]) => H(x + dx * p * w / 2 - dz * q * l / 2, z + dz * p * w / 2 + dx * q * l / 2)), a = (c[1] - c[0] + c[3] - c[2]) / 2 / w, b = (c[2] - c[0] + c[3] - c[1]) / 2 / l;
  const y = max(H(x, z), ...c.map((h, i) => h - (i % 2 ? 1 : -1) * a * w / 2 - (i > 1 ? 1 : -1) * b * l / 2)) + lift;
  return { x, y: y - thick / 2, z, yaw: atan2(-dz, dx), s: [w, thick, l], col, g: [a * dx - b * dz, a * dz + b * dx], r };
}

export function* surveyBoxes(s, H, ter = () => true) {
  const out = [], own = (x, z) => ter(x, z);
  const TOP = .1;
  for (const q of s.strips) { const [x, z] = worldOf(s, (q.k + q.m / 2) * STEP, (q.n0 + q.n1) / 2); if (own(x, z)) out.push(lay(H, x, z, s.ux, s.uz, STEP * q.m + .04, q.n1 - q.n0, .3, ASPHALT, TOP)); }
  yield;
  for (const P of s.ramps) for (let i = 1; i < P.length; i++) {
    const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = ceil(l / 12), dx = (P[i][0] - P[i - 1][0]) / l, dz = (P[i][1] - P[i - 1][1]) / l;
    for (let k = 0; k < n && l > .3; k++) { const t = (k + .5) / n, x = P[i - 1][0] + dx * l * t, z = P[i - 1][1] + dz * l * t; if (own(x, z)) out.push(lay(H, x, z, dx, dz, l / n + .5, 3.8, .3, ASPHALT, TOP - .02)); }
  }
  yield;
  const line = (ax, az, bx, bz, col, w = .13) => { const l = hypot(bx - ax, bz - az); if (l < .4) return; const n = ceil(l / 14); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (own(x, z)) out.push(lay(H, x, z, (bx - ax) / l, (bz - az) / l, l / n, w, .02, col, TOP + .03, LINE_R)); } };
  for (const l of s.lines) for (let i = 1; i < l.P.length; i++) line(...l.P[i - 1], ...l.P[i], l.yellow ? YELLOW : WHITE);
  for (const q of s.runs) {
    // Lines between the bays of a row, from its lane side to its far side.
    const [w, d] = BAY[q.kind], ox = -q.dz * q.side, oz = q.dx * q.side;
    for (let i = 0; i <= q.n; i++) { const x = q.x + q.dx * w * (i - .5), z = q.z + q.dz * w * (i - .5); line(x - ox * d / 2, z - oz * d / 2, x + ox * d / 2, z + oz * d / 2, q.kind === EV ? GREEN : WHITE, .12); }
    if (q.kind === EV) for (let i = 0; i < q.n; i++) { const x = q.x + q.dx * w * i + ox * (d / 2 + .35), z = q.z + q.dz * w * i + oz * (d / 2 + .35); out.push({ x, y: H(x, z) + .95, z, yaw: atan2(-q.dz, q.dx), s: [.7, 1.8, .45], col: LIGHT, r: CAR_R }); }
  }
  yield;
  let cars = 0; const free = [];
  for (const b of baysOf(s)) {
    const big = b.kind === BIG;
    if (b.kind === EV || cars >= CARS_MOST || chance(b.x, b.z, 5) >= PARKED || !own(b.x, b.z)) { free.push(b); continue; }
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), put = (w, h, l, y, col) => { const it = lay(H, b.x, b.z, fz, -fx, w, l, h, col, TOP + y + h, CAR_R); out.push(it); };
    if (big) { put(2.5, 3, 11.5, .35, COACH[Math.floor(chance(b.x, b.z, 4) * 3)]); put(2.54, .9, 11.3, 2.1, GLASS); } else { put(1.8, .75, 4.5, .3, PAINTS[Math.floor(chance(b.x, b.z, 6) * 6)]); put(1.6, .55, 2.4, 1.05, GLASS); }
    cars++;
  }
  yield;
  for (const b of s.buildings) out.push(...building(s, b, H));
  return { items: out, free, cars };
}

// Plain halls, toilets, shelters and pump roofs. Only their existence is surveyed (toilet, filling station).
function building(s, b, H) {
  const out = [], yaw = atan2(-s.uz, s.ux), at = (u, n) => [b.x + s.ux * u - s.uz * n, b.z + s.uz * u + s.ux * n], g = min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => H(...at(p * b.hu, q * b.hn)))), top = max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => H(...at(p * b.hu, q * b.hn))));
  const box = (u, n, y0, y1, w, d, col) => { const [x, z] = at(u, n); out.push({ x, y: (y0 + y1) / 2, z, yaw, s: [w, y1 - y0, d], col }); };
  if (b.kind === HALL) { box(0, 0, g - .3, top + 5.5, b.hu * 2, b.hn * 2, WALL); box(0, 0, top + 5.5, top + 5.8, b.hu * 2 + .5, b.hn * 2 + .5, ROOF); box(0, -b.hn - .04, top + .6, top + 3.4, b.hu * 1.8, .1, GLASS); box(0, -b.hn - 1.5, top + 3.7, top + 3.95, b.hu * 1.9, 3, LIGHT); }
  if (b.kind === TOILET) { box(0, 0, g - .3, top + 3.1, b.hu * 2 - .4, b.hn * 2 - .4, WALL); box(0, 0, top + 3.1, top + 3.3, b.hu * 2, b.hn * 2, ROOF); for (const e of [-1, 1]) box(e * b.hu / 2, -b.hn + .17, top + .05, top + 2.15, .95, .1, e < 0 ? BLUE : lin([.75, .25, .3])); }
  if (b.kind === SHELTER) { for (const p of [-1, 1]) for (const q of [-1, 1]) box(p * (b.hu - .3), q * (b.hn - .3), g - .2, top + 2.5, .14, .14, WOOD); box(0, 0, top + 2.5, top + 2.72, b.hu * 2, b.hn * 2, WOOD); box(0, .5, top + .38, top + .46, 3, .45, WOOD); box(0, .5, g, top + .38, 2.4, .12, POST); }
  if (b.kind === FUEL) { for (const p of [-1, 1]) for (const q of [-1, 1]) box(p * b.hu * .6, q * b.hn * .6, g - .2, top + 5, .45, .45, LIGHT); box(0, 0, top + 5, top + 5.7, b.hu * 2, b.hn * 2, LIGHT); for (const p of [-1, 1]) { box(p * b.hu * .35, 0, g, top + .22, 1, b.hn * 1.1, POST); for (const q of [-1, 1]) box(p * b.hu * .35, q * 1.6, top + .2, top + 1.8, .6, .9, LIGHT); } }
  if (b.kind === SIGN) for (const q of [-1.5, 1.5]) box(0, q, g - .2, top + 4.1, .16, .16, POST);
  return out;
}

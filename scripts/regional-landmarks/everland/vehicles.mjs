// Cars, boats, rafts and wagons: one builder for each, drawn round its own middle, +z to the front.
import { PI, sin, cos, WALL, LIT, bar, box, lathe, tube, flat } from './kit.mjs';
import { seatback } from './seatback.mjs';
import { TOUR_CAR } from './tour-vehicles.mjs';

export function shell(b, S, z0, z1, hex, nose = 0, seat = '#26282c') { // body from a section [x, y] with a pointed or flat end
  for (let i = 0; i + 1 < S.length; i++) { const [p, q] = [S[i], S[i + 1]]; b.pushQuad(WALL, [p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], hex); }
  const mid = [0, S[0][1] + .3, z1 + nose]; for (let i = 0; i + 1 < S.length; i++) b.pushTri(WALL, [S[i][0], S[i][1], z1], [S[i + 1][0], S[i + 1][1], z1], mid, hex); b.pushTri(WALL, [S.at(-1)[0], S.at(-1)[1], z1], [S[0][0], S[0][1], z1], mid, hex);
  const back = [0, S[0][1] + .3, z0]; for (let i = 0; i + 1 < S.length; i++) b.pushTri(WALL, [S[i + 1][0], S[i + 1][1], z0], [S[i][0], S[i][1], z0], back, hex); b.pushTri(WALL, [S[0][0], S[0][1], z0], [S.at(-1)[0], S.at(-1)[1], z0], back, hex);
  flat(b, [[S[0][0], z0], [S.at(-1)[0], z0], [S.at(-1)[0], z1], [S[0][0], z1]], S[0][1] - .22, seat);
}
const coasterCar = (hex, trim, len) => (b, c) => {
  const L = len / 2 - .1, S = [[.68, .62], [.72, .3], [.5, .08], [-.5, .08], [-.72, .3], [-.68, .62]]; shell(b, S, -L, L, c ? hex : trim, c ? 0 : .5); bar(b, [-.72, .5, 0], [-.7, .5, .01], .02, trim);
  for (const z of [.62, -.55]) for (const x of [-.36, .36]) { seatback(b, x, .5, z, '#2a2c31', null, .24, .56); bar(b, [x - .2, .86, z + .22], [x + .2, .86, z + .22], .05, '#f0c14a'); }
  for (const s of [-1, 1]) { bar(b, [s * .73, .46, -L], [s * .73, .46, L], .05, trim); for (const z of [-L + .3, L - .3]) bar(b, [s * .55, .05, z - .16], [s * .55, .05, z + .16], .12, '#3a3d42', { r2: .07, caps: true }); }
  if (!c) for (const s of [-1, 1]) bar(b, [s * .4, .4, L + .16], [s * .4, .4, L + .24], .1, '#fff0c0', { bucket: LIT, caps: true });
};
const racingCar = (b, c) => { const hex = ['#d8443a', '#f0b53a', '#3f86c6', '#4f9f5a', '#b7569a'][c % 5], S = [[.5, .55], [.54, .28], [.36, .08], [-.36, .08], [-.54, .28], [-.5, .55]]; shell(b, S, -.85, .8, hex, c ? .1 : .45); for (const x of [-.27, .27]) seatback(b, x, .42, .05, '#2a2c31', null, .2); bar(b, [-.42, .72, .4], [.42, .72, .4], .04, '#f3efe2'); };
const flumeBoat = b => {
  const S = [[.66, .1], [.78, -.02], [.6, -.62], [-.6, -.62], [-.78, -.02], [-.66, .1]].map(([x, y]) => [x, y]); shell(b, S, -2.4, 2.1, '#7a5232', .9, '#4a3424');
  for (const s of [-1, 1]) for (const y of [-.12, -.34]) bar(b, [s * .78 * (y < -.2 ? .9 : .99), y, -2.4], [s * .78 * (y < -.2 ? .9 : .99), y, 2.1], .05, '#5f3f27');
  for (const z of [1.45, .4, -.65, -1.7]) { bar(b, [-.55, -.32, z], [.55, -.32, z], .2, '#8c6140', { r2: .07, caps: true }); bar(b, [-.55, .1, z - .3], [.55, .1, z - .3], .2, '#6b472c', { r2: .05, caps: true }); bar(b, [-.55, .22, z + .4], [.55, .22, z + .4], .05, '#c9a25c'); }
};
const raftRound = (r, n, hex, y0, high) => b => { // tube ring with a floor and backrests
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, c = (i + 1) / 16 * 2 * PI, P = (R, y, t) => [R * sin(t), y, R * cos(t)], S = [[r * .8, y0 + .1], [r * .74, y0 + high * .7], [r * .86, y0 + high], [r, y0 + high * .75], [r, y0 + .1], [r * .8, y0]], col = i % 2 ? hex : '#f1e9d6'; for (let k = 0; k + 1 < S.length; k++) b.pushQuad(WALL, P(S[k][0], S[k][1], c), P(S[k][0], S[k][1], a), P(S[k + 1][0], S[k + 1][1], a), P(S[k + 1][0], S[k + 1][1], c), k < 2 ? '#3a3d42' : col); }
  flat(b, Array.from({ length: 16 }, (_, i) => [r * .82 * sin(i / 8 * PI), r * .82 * cos(i / 8 * PI)]), y0 + .12, '#53575c');
  for (let i = 0; i < n; i++) { const a = 2 * PI * i / n + (n === 4 ? PI / 4 : 0), R = n === 4 ? .75 : 1.36; bar(b, [R * sin(a), y0 + .3, R * cos(a)], [R * 1.02 * sin(a), y0 + high + .35, R * 1.02 * cos(a)], .2, '#2f6f86', { r2: .06, caps: true }); }
  if (n > 4) lathe(b, 0, 0, [[.34, y0 + .1], [.3, y0 + .75], [.42, y0 + .85], [0, y0 + .86]], ['#6b7075', '#d9b24c', '#8b8f93'], { sides: 8 });
};
const stormBoat = b => { const S = [[.72, -.72], [.86, -.95], [.62, -1.4], [-.62, -1.4], [-.86, -.95], [-.72, -.72]]; shell(b, S, -1.7, 1.7, '#f0b53a', .5, '#b7791f'); for (const s of [-1, 1]) bar(b, [s * .84, -.86, -1.7], [s * .84, -.86, 1.7], .14, '#f7efd8', { caps: true }); for (const z of [.95, 0, -.95]) for (const x of [-.33, .33]) seatback(b, x, -.98, z, '#8f5a17', null, .22); };
const tubeRing = b => { for (const z of [.5, -.5]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, c = (i + 1) / 10 * 2 * PI, P = (R, y, t) => [R * sin(t), y, z + R * cos(t)]; for (const [R0, y0, R1, y1] of [[.26, -.98, .3, -.78], [.3, -.78, .5, -.78], [.5, -.78, .56, -1.05]]) b.pushQuad(WALL, P(R0, y0, c), P(R0, y0, a), P(R1, y1, a), P(R1, y1, c), i % 2 ? '#3f86c6' : '#f4f1e6'); } };
const mat = b => { box(b, -.26, .26, -.42, -.34, -.5, .75, '#3f86c6'); };
const wagon = (b, c) => {
  if (!c) { // steam engine
    box(b, -.55, .55, .3, .5, -1.5, 1.4, '#2f3338'); tube(b, [[0, .95, -.5], [0, .95, 1.3]], .42, '#2f6b4a', { sides: 10 }); tube(b, [[0, .95, 1.28], [0, .95, 1.42]], .45, '#c9a24c', { sides: 10 });
    lathe(b, 0, .95, [[.12, 1.3], [.12, 1.75], [.24, 2], [.02, 2.05]], '#2f3338', { sides: 8 }); lathe(b, 0, .2, [[.17, 1.3], [.17, 1.6], [.03, 1.72]], '#c9a24c', { sides: 8 });
    for (const s of [-1, 1]) { for (const z of [.9, 0, -.95]) lathe2(b, s * .52, .3, z, .3, '#8f2f28'); bar(b, [s * .5, .5, -1.4], [s * .5, 1.95, -1.4], .05, '#8f2f28'); bar(b, [s * .5, .5, -.6], [s * .5, 1.95, -.6], .05, '#8f2f28'); }
    box(b, -.62, .62, 1.95, 2.05, -1.55, -.45, '#8f2f28'); box(b, -.55, .55, .5, 1.05, -.62, -.52, '#2f6b4a'); bar(b, [0, 1.42, 1.2], [0, 1.42, 1.4], .13, '#fff0c0', { bucket: LIT, caps: true }); return;
  }
  const hex = ['#c8483c', '#3f7fb5', '#d9a23a', '#4f9160', '#a55a94'][c % 5]; box(b, -.68, .68, .34, .5, -1.5, 1.5, '#4a3a2e');
  for (const s of [-1, 1]) { const q = [[s * .68, .5, -1.5], [s * .68, .5, 1.5], [s * .68, .95, 1.5], [s * .68, .95, -1.5]]; b.pushQuad(WALL, ...q, hex); b.pushQuad(WALL, ...[...q].reverse(), '#f0e4c8'); for (const z of [-1.4, 0, 1.4]) bar(b, [s * .64, .5, z], [s * .64, 2, z], .04, '#e8dcc0'); for (const z of [-1, 1]) lathe2(b, s * .5, .24, z, .23, '#3a3d42'); }
  for (let i = 0; i < 6; i++) { const z = -1.65 + i * .55; box(b, -.8, .8, 2, 2.09, z, z + .55, i % 2 ? hex : '#f6efdf'); }
  for (const z of [.8, -.5]) { bar(b, [-.6, .66, z], [.6, .66, z], .22, '#8a6544', { r2: .06, caps: true }); bar(b, [-.6, 1, z - .26], [.6, 1, z - .26], .24, '#8a6544', { r2: .04, caps: true }); }
};
const lathe2 = (b, x, y, z, r, hex) => tube(b, [[x - .05, y, z], [x + .05, y, z]], r, hex, { sides: 10 });

/** builder for each ride along a way */
export const CAR = {
  xtrain: coasterCar('#24539c', '#e8e3d4', 2.7), texpress: coasterCar('#bc3921', '#e5c06a', 2.6), racing: racingCar, train: wagon, boatfall: flumeBoat, boatriver: raftRound(1.7, 10, '#3f7f94', 0, .7), boatstorm: stormBoat,
  boatraft: raftRound(1.05, 4, '#e0603c', -.9, .45), boatgo: tubeRing, boatloop: mat, ...TOUR_CAR,
};

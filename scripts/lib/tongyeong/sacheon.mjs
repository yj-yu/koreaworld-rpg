// Sacheon sea cable car, Daebang station. Outline: OpenStreetMap (ODbL). Roof lines: aerial view (viewed only).
// Town side front after a public tourism photograph (viewed only): cream block with a tall white name pier and row of slot windows,
// high open mouth under a flat grey roof with red wheel frames, glass banded wing on the left, ribbed grey metal block on the right.
// Estimated: storey heights, depth of the parts, the rear and north sides, machinery, cabin places.
import { createLeveled, addBox, addStrut, tube, lathe, slab, walls, edge, railing, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, cabin, lamp } from './kit.mjs';

const CREAM = 0xcdbfa4, WHITE = 0xd2d1cc, METAL = 0xb7bcbe, ROOF = 0x66737e, DARK = 0x4b555c, BLUE = 0x4f7f97, STEEL = 0xb4babc, RED = 0xb23a34, FL = 10, S = -6.3, LOW = -11.5;
// Local frame: x along the front from its west corner, z out of the front toward the sea; the building runs to -z.
const FRAME = { x: -27.8, z: 12.5, ry: Math.atan2(-.75, .66) };

// Name of the station as plain strokes on a unit square (own drawing, no font).
const NAME = '사천바다케이블카', A_ = [[.72, 1, .72, 0], [.72, .5, .96, .5]], KH = [[.05, .8, .45, .8], [.45, .8, .3, .25], [.05, .53, .42, .53]];
const O_ = Array.from({ length: 8 }, (_, i) => [i, i + 1].flatMap(k => [.3 + Math.cos(k * Math.PI / 4) * .22, .52 + Math.sin(k * Math.PI / 4) * .22]));
const LET = {
  사: [[.3, .9, .05, .3], [.27, .66, .52, .3], ...A_], 천: [[.15, .98, .42, .98], [.05, .82, .52, .82], [.3, .82, .05, .45], [.28, .66, .5, .45], [.8, 1, .8, .32], [.6, .66, .8, .66], [.25, .28, .25, .03], [.25, .03, .85, .03]],
  바: [[.08, .85, .08, .25], [.48, .85, .48, .25], [.08, .55, .48, .55], [.08, .25, .48, .25], ...A_], 다: [[.08, .8, .5, .8], [.08, .8, .08, .28], [.08, .28, .5, .28], ...A_],
  케: [...KH, [.5, .52, .66, .52], [.66, .95, .66, .05], [.9, 1, .9, 0]], 이: [...O_, [.82, 1, .82, 0]], 카: [...KH, ...A_],
  블: [[.25, 1, .25, .66], [.75, 1, .75, .66], [.25, .83, .75, .83], [.25, .66, .75, .66], [.02, .54, .98, .54], [.22, .4, .78, .4], [.78, .4, .78, .22], [.22, .22, .78, .22], [.22, .22, .22, .04], [.22, .04, .8, .04]],
};
function write(b, e, ch, s, y, size, w, hex, o) {
  for (const [x0, y0, x1, y1] of LET[ch]) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, at = (x, v, k) => e.p(s + x * size + nx * k, y + v * size + ny * k, o), n = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
    b.pushQuad(0, at(x0, y0, -1), at(x1, y1, -1), at(x1, y1, 1), at(x0, y0, 1), hex, n); }
}

export function sacheonDaebang() {
  const R = createLeveled({ seed: 8 }), L = placedL(R, FRAME), { b, d } = L;
  const south = (x0, x1, z) => edge([x0, z], [x1, z], -1), east = (z0, z1, x) => edge([x, z1], [x, z0], -1), west = (z0, z1, x) => edge([x, z0], [x, z1], -1);
  // Joint lines of the cladding, up close.
  const joints = (e, s0, s1, y0, y1, dx, dy, hex, o = .012) => { for (let y = y0 + dy; y < y1 - .05; y += dy) e.quad(d, s0, s1, y - .012, y + .012, o, hex); if (dx) for (let s = s0 + dx; s < s1 - .05; s += dx) e.quad(d, s - .012, s + .012, y0, y1, o, hex); };
  const glassBand = (e, s0, s1, y0, y1, n, rows = 1, lit = () => false) => {
    const w = (s1 - s0) / n; for (let i = 0; i < n; i++) e.quad(b, s0 + i * w, s0 + (i + 1) * w, y0, y1, .02, lit(i) ? 0xe9d6ae : i % 3 === 1 ? BLUE - 0x060a08 : BLUE, lit(i) ? GLOW : GLASS);
    for (let i = 0; i <= n; i++) e.bar(i % 2 ? d : b, s0 + i * w - .045, s0 + i * w + .045, y0, y1, .02, .12, STEEL);
    for (let r = 0; r <= rows; r++) { const y = y0 + (y1 - y0) * r / rows; e.bar(r % rows ? d : b, s0, s1, y - .05, y + .05, .02, .12, STEEL); }
  };

  // Front block, x 0 to 21: cream panels from the street to the parapet of the boarding deck.
  const f = south(0, 21, 0), T = FL + 1;
  f.quad(b, 0, 11.6, LOW, T, 0, CREAM); f.quad(b, 11.6, 21, -3.2, T, 0, CREAM); f.quad(b, 11.6, 21, LOW, S, 0, 0x9c978c);
  joints(f, 0, 11.6, S, T, 2.32, .62, 0xb3a589); joints(f, 11.6, 21, -3.2, T, 2.35, .62, 0xb3a589);
  f.quad(b, 0, 11.6, S - .3, S + .5, .02, 0x8f8778);
  // Room window with a white frame, slot windows, ticket hall recess with counters.
  f.bar(b, .3, 8.2, 6.4, 9, 0, .12, WHITE); f.quad(b, .55, 7.95, 6.65, 8.75, .14, BLUE, GLASS); f.quad(b, 2.2, 5.6, 6.65, 8.75, .15, 0xe6d8b4, GLOW); for (const s of [2.2, 3.9, 5.6]) f.bar(b, s - .05, s + .05, 6.65, 8.75, .14, .24, WHITE); f.bar(d, .55, 7.95, 7.9, 7.98, .14, .22, WHITE);
  for (const s of [1.5, 3.6, 5.7, 13, 15.1, 17.2, 19.3]) { f.quad(b, s - .06, s + .62, -1.5, 1.3, .015, 0xa99b81); f.quad(b, s, s + .56, -1.44, 1.24, .03, 0x45616e, GLASS); f.bar(d, s, s + .56, -.13, -.07, .03, .07, STEEL); }
  for (const [s, y] of [[1, S], [4.2, S]]) { f.quad(b, s, s + 2, y + .1, y + 2.5, .02, 0x55666d, GLASS); f.bar(b, s - .1, s + 2.1, y + 2.5, y + 2.65, 0, .12, STEEL); f.bar(d, s + .97, s + 1.03, y + .1, y + 2.5, .02, .08, STEEL); }
  addBox(b, 11.6, 21, S - .3, S + .05, -3, 1.2, 0xa9a59b); const back = south(11.6, 21, -3);
  back.quad(b, 0, 9.4, S, -3.2, 0, 0x8f8675); b.pushQuad(0, [11.6, -3.2, -3], [21, -3.2, -3], [21, -3.2, 0], [11.6, -3.2, 0], 0xc9c4b8, [0, -1, 0]);
  east(-3, 0, 11.6).quad(b, 0, 3, S, -3.2, 0, CREAM); west(-3, 0, 21).quad(b, 0, 3, S, -3.2, 0, CREAM);
  for (let i = 0; i < 5; i++) { const s = .3 + i * 1.8; back.quad(b, s, s + 1.5, S + 1, S + 2.3, .03, i % 2 ? 0xf0dcae : 0x4a6572, i % 2 ? GLOW : GLASS); back.bar(b, s - .1, s + 1.6, S + .9, S + 1, 0, .4, WHITE); }
  for (const x of [14.7, 17.9]) addBox(b, x - .18, x + .18, S, -3.2, -.5, -.14, WHITE);
  f.bar(b, 11.6, 21.05, -3.35, -3.05, 0, .9, DARK); f.bar(b, 13.7, 18.4, -2.95, -1.95, 0, .14, 0x7d6b58); for (let k = 0; k < 5; k++) lamp(L, 12.6 + k * 1.9, -3.34, -1.4, 1.2, .06, .25);
  // Sea picture on the wall beside the pier, plain shapes without words.
  f.bar(b, 11.7, 20.9, 1.9, 10.8, 0, .1, WHITE); f.quad(b, 11.85, 20.75, 5, 10.65, .11, 0x9fc0cf); f.quad(b, 11.85, 20.75, 3.4, 5, .11, 0x5f93ab); f.quad(b, 11.85, 20.75, 2.05, 3.4, .11, 0x6f8f6a);
  for (const [a, c, m, h, y] of [[11.85, 16, 14, 1.3, 5], [14.6, 20.75, 18, 1.8, 5], [16.5, 20.75, 19.6, .8, 3.4]]) b.pushTri(0, [a, y, .125], [m, y + h, .125], [c, y, .125], y > 4 ? 0x7ba0a0 : 0x5d805c, [0, 0, 1]);
  for (let k = 0; k < 7; k++) f.quad(d, 12.4 + k * 1.15, 13 + k * 1.15, 3.9 + (k % 3) * .3, 3.97 + (k % 3) * .3, .125, 0xcfdde0);
  // Name pier, message board and the column carrying the haul rope wheels.
  addBox(b, 8.5, 11.4, -.3, T, .02, .75, WHITE, 0, { bottom: true }); const pier = south(8.5, 11.4, .75);
  [...NAME].forEach((c, k) => write(b, pier, c, .9, 9 - k * 1.16, 1.02, .1, 0x7c8488, .012));
  addBox(b, 8.4, 11.7, -4, -1.9, .02, .4, 0x565c60, 0, { bottom: true }); south(8.4, 11.7, .4).quad(b, .12, 3.18, -3.88, -2.02, .01, 0xb489a0, GLOW);
  addBox(b, 9, 11, T - 1, FL + 6.2, -1, .4, WHITE); addBox(b, 7.9, 12.1, FL + 5.7, FL + 6.4, -1.2, .5, WHITE, 0, { bottom: true });

  // Right block, x 21 to 30: glass strip and ribbed grey metal, a garage opening at street level.
  const g = south(21, 30, 0), TR = FL + 2.4;
  g.quad(b, 0, 2.3, LOW, 2.6, 0, METAL); glassBand(g, .1, 2.3, 2.6, TR - .4, 2, 5); g.quad(b, 0, 2.3, TR - .4, TR, 0, METAL); g.quad(b, 2.3, 9, LOW, TR, 0, METAL);
  g.quad(b, .3, 2.5, S, S + 3, .02, 0x3c4246); for (let s = 2.6; s < 9; s += .55) g.bar(Math.round(s / .55) % 2 ? d : b, s, s + .08, S - .5, TR, 0, .06, 0xa3a9ac);
  const gr = east(-28, 0, 30); gr.quad(b, 0, 28, LOW, TR, 0, METAL); for (let s = .4; s < 28; s += 1.1) gr.bar(Math.round(s / 1.1) % 2 ? d : b, s, s + .08, 0, TR, 0, .06, 0xa3a9ac); glassBand(gr, 4, 24, 4.6, 7.2, 10, 1, i => i % 5 === 2);
  slab(b, [[21, 0], [30, 0], [30, -28], [21, -28]], TR - .5, 0xbcb9b0); for (const [x0, x1, z0, z1] of [[21, 30, -.25, 0], [29.75, 30, -28, 0]]) addBox(b, x0, x1, TR - .6, TR + .02, z0, z1, METAL);
  for (const z of [-6, -11, -16]) { addBox(b, 24, 27, TR - .5, TR + .9, z - 1, z + 1, 0xa9adad); lathe(d, 25.5, z, [[.7, TR + .92], [.7, TR + 1.05], [0, TR + 1.05]], 0x50575c, { sides: 10 }); }

  // Left wing, set back 18 m: white panels with two broad glass bands.
  const TL = FL + 4.8, wl = south(-11, -.4, -18), wx = (z0, z1) => west(z0, z1, -11);
  for (const [e, l] of [[wl, 10.6], [wx(-40, -18), 22]]) { for (const [y0, y1] of [[1.2, 4.9], [7.4, 9.8], [TL - .3, TL]]) e.quad(b, 0, l, y0, y1, 0, WHITE); e.quad(b, 0, l, LOW, 1.2, 0, CREAM); glassBand(e, .1, l - .1, 4.9, 7.4, Math.round(l / 1.2), 2, i => i % 6 === 3); glassBand(e, .1, l - .1, 9.8, TL - .3, Math.round(l / 1.2), 3, i => i % 7 === 2); joints(e, 0, l, 1.2, 4.9, 2.65, 1.2, 0xb1b1ab); joints(e, 0, l, 7.4, 9.8, 2.65, 1.2, 0xb1b1ab); e.bar(d, 0, l, 9.75, 9.85, 0, .5, STEEL); }
  wl.quad(b, .8, 3.8, -2.6, .8, .02, 0x474e51); wl.quad(b, 5, 6, -2.2, .4, .02, 0x4a6572, GLASS); wl.quad(b, 7.4, 8.4, -2.2, .4, .02, 0x4a6572, GLASS);
  slab(b, [[-11, -18], [0, -18], [0, -41.5], [-11, -39.5]], TL - .4, 0xc2bfb6); addBox(b, -11, -.4, TL - .5, TL + .15, -18.25, -18, WHITE); addBox(b, -11, -10.75, TL - .5, TL + .15, -40, -18, WHITE); addBox(b, -7, -5.6, TL - .4, TL + .5, -34, -25, 0x6f787c);
  const wb = edge([-11.4, -39], [0, -42], 1); wb.quad(b, 0, wb.len, LOW, TL, 0, WHITE); wb.quad(b, 1.5, wb.len - 3, 5, 7.2, .03, BLUE, GLASS);

  // Sides and rear of the boarding hall: white panels, glass band under the roof; the rear mouth stays open.
  const hall = [[0, 0], [0, -41.8], [-9.5, -53.8], [8.2, -60.7], [16.5, -40.7], [30, -40.7], [30, -28], [21, -28], [21, 0]];
  slab(b, hall, FL, 0x9f9d96);
  const side = (p, q, top, from = 0) => { const e = edge(p, q, 1), l = e.len, m = e.p(l / 2, 0, 1), c = [8, -30], out = (m[0] - e.p(l / 2, 0, 0)[0]) * (m[0] - c[0]) + (m[2] - e.p(l / 2, 0, 0)[2]) * (m[2] - c[1]) > 0 ? e : edge(p, q, -1); out.quad(b, 0, l, LOW, FL, 0, WHITE); if (top) { out.quad(b, from, l, FL, FL + 3.4, 0, METAL); out.quad(b, from, l, FL + 3.4, top - .6, -.04, BLUE, GLASS); out.quad(b, from, l, top - .6, top, 0, METAL); for (let s = from; s <= l; s += 2) { out.bar(d, s - .05, Math.min(l, s + .05), FL, top, 0, .1, STEEL); } } return out; };
  const T1 = FL + 9.1, T2 = FL + 8.2;
  side([0, -14], [0, 0], T1, 0); side([0, -41.8], [0, -14], T2); side([0, -41.8], [-9.5, -53.8], T2); const rear = side([-9.5, -53.8], [8.2, -60.7], 0); side([8.2, -60.7], [16.5, -40.7], T2);
  side([16.5, -40.7], [30, -40.7], 0); side([30, -40.7], [30, -28], 0); side([21, -14], [21, -40.7], T2); side([21, 0], [21, -14], T1, 0);
  rear.bar(b, 0, 2.4, FL, T2, -.3, 0, METAL); rear.bar(b, rear.len - 2.4, rear.len, FL, T2, -.3, 0, METAL); rear.bar(b, 0, rear.len, FL, FL + 1, -.1, .1, STEEL);
  // Lower office behind the metal block, pale flat roof beside the ramp.
  const ann = [[30, -28], [38.4, -28], [38.2, -40.7], [30, -40.7]]; walls(ann, (e, i) => { if (i === 3) return; e.quad(b, 0, e.len, LOW, 8.6, 0, WHITE); e.quad(b, .8, e.len - .8, 4.4, 6.6, .03, BLUE, GLASS); for (let s = .8; s < e.len - .7; s += 1.4) e.bar(d, s - .04, s + .04, 4.4, 6.6, .03, .1, STEEL); }); slab(b, ann, 8.3, 0xc6c3ba);

  // Flat metal roofs with a deep fascia: the front one a step higher.
  const lid = (ring, y, t, seam) => { slab(b, ring, y, ROOF); slab(b, ring, y - t, 0x8d9294, { down: true }); walls(ring, e => { e.quad(b, 0, e.len, y - t, y, 0, 0x7f8a90); e.quad(b, 0, e.len, y - .12, y + .06, .03, 0xa7adaf); e.quad(d, 0, e.len, y - t + .3, y - t + .36, .02, 0x687176); }); seam(y); };
  lid([[-.6, .9], [21.6, .9], [21.6, -14.4], [-.6, -14.4]], FL + 10.2, 1.1, y => { for (let x = 0; x < 21.6; x += .9) ribbon(d, [[x, y + .04, .9], [x, y + .04, -14.4]], .08, 0x566370, { across: [1, 0, 0] }); });
  lid([[-2.5, -13.5], [23.5, -13.5], [25, -37.8], [16.6, -41], [8.6, -62], [-10, -54.8], [-1.7, -41.5]], FL + 9.1, .9, y => { for (let x = -1.6; x < 23.5; x += .9) ribbon(d, [[x, y + .04, -14.5], [x, y + .04, -37]], .08, 0x566370, { across: [1, 0, 0] }); });
  // Fascia lettering strip, posts at the mouth, roof beams.
  south(-.6, 21.6, .9).quad(b, 17.4, 21.6, FL + 9.35, FL + 10, .05, 0x3f4a50); [...NAME].forEach((c, k) => write(d, south(-.6, 21.6, .9), c, 17.6 + k * .47, FL + 9.48, .4, .05, 0xd3d6d6, .06));
  for (const x of [.35, 20.6]) for (const z of [-.4, -7, -13.6]) addBox(b, x - .22, x + .22, FL, FL + 9.1, z - .22, z + .22, z > -1 ? WHITE : STEEL);
  for (const z of [-1.2, -4.5, -8, -11.5]) addBox(b, 0, 21, FL + 8.4, FL + 9.1, z - .15, z + .15, 0x777f83, 0, { bottom: true }); for (const x of [5, 10, 15]) addBox(d, x - .12, x + .12, FL + 8.5, FL + 9.1, -14, 0, 0x777f83, 0, { bottom: true });
  south(0, 21, -27).quad(b, 0, 21, FL, FL + 8, 0, 0x6b7072); for (let k = 0; k < 4; k++) south(0, 21, -27).quad(b, 2 + k * 4.6, 5.4 + k * 4.6, FL + 5, FL + 7, .03, k % 2 ? 0xe6d8b4 : 0x4a6572, k % 2 ? GLOW : GLASS);
  railing(b, [[.6, FL + .1, -.15], [8.8, FL + .1, -.15]], { h: 1.9, gap: 2, bars: 2, hex: STEEL }); railing(b, [[11.2, FL + .1, -.15], [20.4, FL + .1, -.15]], { h: 1.9, gap: 2, bars: 2, hex: STEEL });

  // Rope wheels: two dark tyre banks curving down into the hall, red brackets, portal beam, ropes toward the sea tower.
  for (const x of [6.4, 13.6]) {
    const bank = Array.from({ length: 8 }, (_, k) => [x, FL + 6.2 - 2.4 * (k / 7) ** 2, .2 - k * 2.1]);
    tube(b, bank, .32, 0x565d61, { sides: 6 }); tube(b, bank.map(([a, y, z]) => [a + (x < 10 ? -1 : 1) * .9, y + .5, z]), .14, STEEL, { sides: 5 });
    for (let k = 0; k < 8; k++) { const [a, y, z] = bank[k], s = x < 10 ? -1 : 1; addStrut(k % 2 ? d : b, [a, y, z], [a + s * .9, y + .5, z], .08, STEEL); if (k < 5) addBox(k % 2 ? d : b, a - .16, a + .16, y - .75, y - .3, z - .35, z + .35, 0x2f3437, 0, { bottom: true }); }
    for (const s of [-1, 1]) { addStrut(b, [x + s * .3, FL + 6.2, .5], [x + s * 1.5, FL + 7.6, .1], .11, RED); addStrut(b, [x + s * 1.5, FL + 7.6, .1], [x + s * 1.2, FL + 4.6, -.6], .09, RED); addStrut(b, [x + s * 1.1, FL + 4.6, -.6], [x + s * .2, FL + 6, -.2], .08, RED); }
    addStrut(b, [x, FL, -8], [x, FL + 5, -8], .22, STEEL);
    for (const o of [0, .45]) tube(b, [[x + o, FL + 6.1 + o, 0], [x + o, FL + 8.3 + o, 11]], .04, 0x3c4348, { sides: 4 });
  }
  addBox(b, 5.2, 14.8, FL + 7.4, FL + 8, -.9, -.3, 0x6d767a, 0, { bottom: true }); for (let k = 0; k < 8; k++) addStrut(k % 2 ? d : b, [5.4 + k * 1.15, FL + 8, -.6], [6 + k * 1.15, FL + 9, -.6], .06, 0x6d767a);
  cabin(L, { x: 13.6, y: FL + 7.7, z: 8, hex: 0xc0432f, w: 1.05, len: 1.2 }); cabin(L, { x: 6.4, y: FL + 4.6, z: -5, hex: 0x34599a, w: 1.05, len: 1.2 }); cabin(L, { x: 13.6, y: FL + 4.2, z: -10, hex: 0xc0432f, w: 1.05, len: 1.2 });

  // Forecourt before the ticket hall: low planters, steps and lamps.
  addBox(b, .3, 7.9, LOW, S + .45, 1.4, 2.6, 0xa9a59b); for (let k = 0; k < 6; k++) lathe(b, 1.1 + k * 1.2, 2, [[.42, S + .4], [.6, S + .75], [.4, S + 1.15], [0, S + 1.3]], k % 2 ? 0x59643f : 0x66703f, { sides: 7 });
  for (const x of [12.2, 20.6]) addBox(b, x - .12, x + .12, S - .5, S + .95, 1.6, 1.85, 0x8d9699);
  return R;
}

// Gwansuru, gate pavilion of Guyeonseowon at Suseungdae, Geochang, with the turtle rock beside the stream.
// Three by two bays, two storeys, lower posts of crooked natural timber on field stones, door in the front,
// other sides open, plank floor with a railing all round, props under the four corners, bracket shaped base:
// https://encykorea.aks.ac.kr/Article/E0067534 ; hip and gable roof: dh.aks.ac.kr heritage wiki.
// Outline 13.4 x 9 m at the eaves and angle: OpenStreetMap (ODbL). Heights, bay widths, the rock's exact
// spot, size (about 9 m high) and shape, pines and carved letters are estimated.
import { createLeveled, addBox, addStrut, mulberry32 } from '../leveled-kit.mjs';
import { place, boxPts, at, tone, steps, outEdges, masonry } from './timber.mjs';
import { pavilion, boulder, pine } from './pavilion.mjs';
import { field } from './stones.mjs';

export const F = { ry: .06 };
const G = field(-40, -36, 8, [[-2.1, -1.9, -1.4, -.5, .5, 1.3, 1.9, 2.4, 2.9, 3.1, 3], [-2.3, -1.8, -1.2, -.6, .1, 1, 1.8, 2.4, 2.9, 3.2, 3.4], [-2.3, -1.8, -1.3, -.9, -.2, .7, 1.7, 2.4, 2.9, 3.4, 3.9], [-2.2, -1.9, -1.7, -1.1, -.2, .7, 1.4, 1.9, 2.5, 3.4, 4.1], [-2.3, -2.2, -2.2, -1.6, -.5, .3, .9, 1.4, 2.1, 3.1, 4], [-2.9, -2.7, -2.7, -2.3, -1.4, -.5, .4, 1.2, 2.1, 3, 3.6], [-3.4, -3.2, -3.2, -2.9, -2.2, -1.2, -.1, 1.1, 2, 2.7, 3.1], [-3.8, -3.8, -3.7, -3.4, -2.7, -1.7, -.5, .7, 1.6, 2.2, 2.5], [-4.3, -4.4, -4.3, -3.9, -3.2, -2.1, -.9, .2, 1.1, 1.7, 2], [-4.9, -5, -4.8, -4.4, -3.6, -2.6, -1.4, -.2, .7, 1.2, 1.6]]);
const RX = -36, RZ = 17, RY = -3.7;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, seed: 64 });
  place(L, F, L => {
    const { b, d } = L, xs = [-4.3, -1.55, 1.55, 4.3], zs = [-2.4, 0, 2.4], Y = .55, yf = 3.5;
    // Base: low field stone terrace, open in the middle of the front.
    for (const [x0, x1, z0, z1, k] of [[-5.9, -1.25, -3.9, 3.9, 4], [1.25, 5.9, -3.9, 3.9, 5], [-1.25, 1.25, -3.9, 3.2, 6]]) { outEdges(x0, x1, z0, z1).forEach((e, i) => { if (k === 6 && i % 2) return; masonry(b, e, { y0: -2.4, y1: Y, course: .48, len: .85, hex: 0x958e80, vary: .2, seed: k * 5 + i, joint: 0x5b564d }); }); b.pushQuad(0, [x0, Y, z0], [x0, Y, z1], [x1, Y, z1], [x1, Y, z0], 0xa39a84, [0, 1, 0]); }
    steps(b, -1.2, 1.2, 3.2, 4.9, -.6, Y, 5, 0xa49d90);
    const rocky = (x, z) => x > 3 ? Y + .75 + (z < 0 ? .25 : 0) : x < -3 && z < -1 ? Y + .5 : Y + .22;
    pavilion(L, { xs, zs, foot: rocky, ground: (x, z) => Math.abs(x) < 5.9 && Math.abs(z) < 3.9 ? Y : Math.min(Y, G(x, z)), yf, top: 2.35, X: 6.75, Z: 4.6, rise: 2.75, r: .19, bend: .17, seed: 11, props: .95, gap: .85, rafters: .95, board: [1.9, .75], lower: 0x826549, wood: 0x82503c });
    // Rock beside the right posts, used as the way up to the floor.
    boulder(b, 6.4, .3, -.6, 1.7, 2.7, 2.35, { hex: 0x8c887d, seed: 21, nu: 11, nv: 3, flat: .55, rough: .22, sink: 1.2 });
    boulder(b, 6.9, 3.3, -.9, 1.2, 1.1, 1.5, { hex: 0x96917f, seed: 22, nu: 8, nv: 2, flat: .5, sink: 1 });
    for (const z of [-.5, .5]) addStrut(b, [6.5, 1.5, z], [4.75, yf - .1, z], .07, 0x6d543e); for (let i = 1; i < 5; i++) { const t = i / 5, x = 6.5 - 1.75 * t, y = 1.5 + (yf - 1.6) * t; addBox(b, x - .15, x + .15, y - .03, y + .04, -.55, .55, 0x7c6047, 0, { bottom: true }); }
    // Gate leaves in the middle of the front, standing open.
    for (const s of [-1, 1]) { addBox(b, s * 1.24 - .09, s * 1.24 + .09, Y, yf - .5, 2.3, 2.5, 0x6d4a38); const q = s * 1.12; addBox(b, Math.min(q, q - s * .07), Math.max(q, q - s * .07), Y + .12, yf - .75, 1.05, 2.3, 0x7a4636, 0, { bottom: true }); for (const y of [.7, 1.5]) addBox(d, q - s * .07 - .03, q - s * .07 + .03, Y + y, Y + y + .12, 1.05, 2.3, 0x3f342c); }
    addBox(b, -1.33, 1.33, yf - .72, yf - .5, 2.3, 2.5, 0x6d4a38, 0, { bottom: true }); addBox(b, -1.2, 1.2, Y, Y + .14, 2.32, 2.48, 0x6d4a38);

    // Turtle rock: long humped body, raised head toward the stream, ledges, letters and old pines on its back.
    place(L, { x: RX, z: RZ, ry: .5 }, L => {
      const { b, d } = L, rng = mulberry32(5), S = 0x99948a;
      const body = boulder(b, 0, 0, RY, 7.6, 4.9, 8.6, { hex: S, seed: 31, nu: 17, nv: 6, flat: .5, ledge: .035, rough: .15, sink: 2, moss: 0x86836a });
      boulder(b, -5.2, .8, RY, 4.2, 3.9, 5.6, { hex: tone(S, .97), seed: 32, nu: 12, nv: 4, flat: .5, ledge: .05, rough: .2, sink: 2 });
      boulder(b, 7.4, -.4, RY, 3, 2.6, 5.2, { hex: tone(S, 1.03), seed: 33, nu: 11, nv: 4, flat: .5, ledge: .04, rough: .16, sink: 2 });
      boulder(b, 8.9, -.6, RY + 3.8, 2.3, 1.6, 3.5, { hex: tone(S, 1.06), seed: 34, nu: 9, nv: 3, flat: .45, rough: .14, sink: .7 });
      for (const [x, z, r, h, s] of [[3.6, 5.2, 1.9, 1.7, 41], [-1.4, 5.8, 1.5, 1.2, 42], [8, 3.6, 1.3, 1, 43], [-7.8, 4.3, 1.6, 1.3, 44], [2, -5.6, 1.7, 1.5, 45]]) boulder(b, x, z, RY - .2, r, r * .75, h, { hex: tone(S, .9 + rng() * .2), seed: s, nu: 7, nv: 2, flat: .5, sink: 1.4, turn: s });
      // Carved names: columns of small dark cuts lying on the rock faces that look south.
      for (let j = 1; j < 5; j++) for (let i = 2; i < 7; i++) {
        const [p, q, r] = [body[j][i], body[j][i + 1], body[j + 1][i + 1]], u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1), m = p.map((v, k) => (v + q[k] + r[k]) / 3 + n[k] / l * .03);
        const ex = [n[2], 0, -n[0]], xl = Math.hypot(...ex) || 1, X = ex.map(v => v / xl * Math.sign(ex[0])), Yv = [n[1] / l * X[2], n[2] / l * X[0] - n[0] / l * X[2], -n[1] / l * X[0]], s = Yv[1] < 0 ? -1 : 1;
        if (rng() < .45) continue; const n0 = rng() < .3 ? 2 : 1, k = .7 + rng() * .4;
        for (let c = 0; c < n0; c++) for (let e = -1; e < 2; e++) { const P = (a, v) => m.map((o, q) => o + X[q] * (c * .42 + a * k) + Yv[q] * s * (e * .3 + v * k)); for (const [a, v, g, h] of [[-.1, .05, .1, .09], [-.03, -.12, .03, .1], [-.09, -.12, .08, -.09]]) d.pushQuad(0, P(a, v), P(g, v), P(g, h), P(a, h), 0x6f6a60); }
      }
      pine(L, -1.4, -.6, RY + 8.5, 5.6, { lean: [1.3, .4], seed: 3 }); pine(L, 2.7, .8, RY + 8.2, 4.4, { lean: [-.9, .6], seed: 5, pads: 3 }); pine(L, -4.8, -.2, RY + 6.2, 3.8, { lean: [-.8, .3], seed: 8, pads: 3 });
    });
  });
  return { L };
}
const box = (...a) => ({ pts: boxPts(F, ...a) });
const R = { ry: .56 }, rk = (x0, x1, z0, z1) => { const [cx, cz] = at(F, [RX, RZ]); return boxPts({ x: cx, z: cz, ry: R.ry }, x0, x1, z0, z1); };
export const patch = {
  id: 'geochang-suseungdae-gwansuru', new: true, name: '거창 수승대 관수루와 거북바위', nameEn: 'Suseungdae Gwansuru Pavilion and Turtle Rock', gu: '경남 거창군', at: [35.7627009, 127.8309028],
  poly: boxPts(F, -6.9, 8.2, -4.8, 5.2), dem: 294,
  meta: { r: 51, near: 1200, coll: [{ pts: rk(-6.4, 6.4, -4, 4), h: 5 }, { pts: rk(-9, -6, -2.5, 3.8), h: 1.8 }, { pts: rk(6, 9.6, -2.6, 2), h: 2.6 }, { ...box(5, 7.9, -2, 2.6), h: 1.7 }, ...[-4.3, -1.55, 1.55, 4.3].flatMap(x => [-2.4, 0, 2.4].map(z => ({ ...box(x - .3, x + .3, z - .3, z + .3), h: 3.4 })))],
    plat: [{ ...box(-5.9, 5.9, -3.9, 3.9), h: .55 }] },
  notes: 'Gwansuru: three by two bays, two storeys, crooked natural lower posts, front door, railing all round, corner props: https://encykorea.aks.ac.kr/Article/E0067534 . Outline and angle from OpenStreetMap (ODbL), place checked with https://www.ktriptips.com/kor/tourspot/1579187 . Heights and the turtle rock (spot, about 9 m height, shape, pines, letters) are estimated.',
  note: '거창 수승대 구연서원의 관수루가 휘어진 자연목 기둥과 자연석 위의 2층 누각으로 실제 터에 서고, 옆에는 소나무가 자라는 거북바위가 보입니다.',
};

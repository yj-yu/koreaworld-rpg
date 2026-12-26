// Chaemijeong, Gumi (1768), the pavilion for the scholar Gil Jae below Geumosan: stone bridge, gate
// Heunggimun, the open pavilion on the right, the unpainted hall Guinjae on the left and the walled
// shrine yard behind. Place, outlines, walls: aerial view. Gate, bridge, wall: photograph on
// korean.visitkorea.or.kr. Bays and plan of the halls: encykorea.aks.ac.kr/Article/E0055595.
// Estimated: heights, the shrine yard, backs. Old characters on boards are left out.
import { createLeveled, ribbon, lathe, tube } from '../leveled-kit.mjs';
import { facing } from './frame.mjs';
import { hall, roof, bays, podium, steps, shade, tileWall, mix } from './hall.mjs';

const TILE = 0x3b3d40, STONE = 0x9a968a, RED = 0x7a2f28, GREEN = 0x2d7a63, OCHRE = 0xb08430, WALL = 0xa8967a;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 13, matte: { rough: .82, metal: 0 } }), { b, d } = L;
  const nx = .38, nz = .925, at = (x, z) => [x + 3, z - 27], face = (x, z, y, fx = nx, fz = nz) => facing(...at(x, z), fx, fz, y);
  const painted = { tile: TILE, under: 0x2c5f50, rim: 0x2c2e31, gable: 0x8a4a38, rafter: 0xa9603c };
  const paint = { post: RED, beam: GREEN, wall: 0xcfc6b2, green: 0x3f8f84, gframe: RED, base: STONE };
  const post = (F, u, v, y0, y1, r = .17, hex = RED) => { const p = F.p(u, 0, v); lathe(b, p[0], p[2], [[r, p[1] + y0], [r * .94, p[1] + y1]], hex, { sides: 7 }); };
  // Round rafter ends under the eaves.
  const dots = (F, U, v, y, n, lift = 0) => { for (let i = 0; i < n; i++) { const s = (i + .5) / n * 2 - 1, h = y + lift * Math.abs(s) ** 3, u = s * U; F.quad(d, [F.p(u - .06, h, v), F.p(u, h - .07, v), F.p(u + .06, h, v), F.p(u, h + .07, v)], 0xc07a4a, [0, 0, v]); } };

  // Gate: two pairs of round pillars, panelled leaves folded back, painted beam and board.
  const G = face(-2.5, 36.5, .55), W = 1.7;
  for (const u of [W, -W]) for (const v of [.8, -.8]) { post(G, u, v, 0, 2.55); const p = G.p(u, 0, v); lathe(b, p[0], p[2], [[.36, p[1] - .02], [.32, p[1] + .1], [.2, p[1] + .12]], 0xaaa69a, { sides: 7 }); }
  for (const v of [.8, -.8]) {
    const o = Math.sign(v), q = (B, u0, u1, y0, y1, e, hex) => G.quad(B, [G.p(u0, y0, v + o * e), G.p(u1, y0, v + o * e), G.p(u1, y1, v + o * e), G.p(u0, y1, v + o * e)], hex, [0, 0, o]);
    G.box(b, -W - .5, W + .5, 2.3, 2.62, v - .12, v + .12, GREEN, { bottom: true }); G.box(b, -W - .7, W + .7, 2.62, 2.9, v - .14, v + .14, 0x35886d, { bottom: true });
    for (const s of [1, -1]) { q(b, s > 0 ? .95 : -1.5, s > 0 ? 1.5 : -.95, 2.36, 2.56, .13, 0xb4573a); q(d, s > 0 ? 1.05 : -1.4, s > 0 ? 1.4 : -1.05, 2.4, 2.52, .14, 0xd3b063); q(d, s > 0 ? .7 : -.92, s > 0 ? .92 : -.7, 2.36, 2.56, .135, 0x2f4f8a); }
    q(d, -W - .6, W + .6, 2.72, 2.78, .15, 0xc9b06a);
  }
  G.quad(b, [G.p(-.75, 2.3, 1.04), G.p(.75, 2.3, 1.04), G.p(.75, 2.82, 1.16), G.p(-.75, 2.82, 1.16)], 0x24221f, [0, 0, 1]); for (const y of [2.3, 2.78]) G.quad(d, [G.p(-.8, y, 1.07 + (y > 2.5 ? .11 : 0)), G.p(.8, y, 1.07 + (y > 2.5 ? .11 : 0)), G.p(.8, y + .05, 1.08 + (y > 2.5 ? .11 : 0)), G.p(-.8, y + .05, 1.08 + (y > 2.5 ? .11 : 0))], 0x8c5a2c, [0, 0, 1]);
  G.box(b, -W, W, 0, .22, -.1, .1, 0x4c1f1c); G.box(b, -W, W, 2.12, 2.3, -.1, .1, 0x4c1f1c, { bottom: true });
  for (const s of [1, -1]) { const a = s > 0 ? 1 : -W, e = s > 0 ? W : -1; G.box(b, a, e, .22, 2.12, -.06, .06, 0x5a2420, { top: false }); for (const o of [1, -1]) for (const [y0, y1] of [[.36, 1.2], [1.4, 2.04]]) G.quad(b, [G.p(a + .14, y0, .07 * o), G.p(e - .22, y0, .07 * o), G.p(e - .22, y1, .07 * o), G.p(a + .14, y1, .07 * o)], OCHRE, [0, 0, o]); }
  roof(L, G, { U: 2.9, V: 2.05, ru: 2.85, split: 0, y0: 2.72, y1: 4.35, wu: 2.1, wv: .85, wy: 2.92, lift: .3, sag: .28, rows: .32, rafters: .42, cap: .2, fine: 2, S: [-1, -.6, 0, .6, 1], ...painted });
  dots(G, 2.75, 2.06, 2.66, 15, .3); dots(G, 2.75, -2.06, 2.66, 11, .3);
  podium(L, G, 2.6, 1.6, -3, 0, STONE, { inner: [.01, .01], rear: false }); steps(b, G, 0, 1.6, 1.9, -1.05, 0, 0x8d897d, .36);
  for (const s of [1, -1]) { const u = s * 1.9, v = u + s * .28; for (const [k, o] of [[u - s * .02, -s], [v, s]]) G.quad(b, [G.p(k, -1.6, 1.6), G.p(k, .02, 1.6), G.p(k, -.95, 3.35), G.p(k, -1.6, 3.35)], shade(STONE, .95), [o, 0, 0]); G.quad(b, [G.p(u, .02, 1.6), G.p(v, .02, 1.6), G.p(v, -.95, 3.35), G.p(u, -.95, 3.35)], shade(STONE, 1.1), [0, 1, .4]); G.quad(b, [G.p(u, -1.6, 3.35), G.p(v, -1.6, 3.35), G.p(v, -.95, 3.35), G.p(u, -.95, 3.35)], shade(STONE, .9), [0, 0, 1]); }

  // Stone bridge in front of the gate: slabs, round topped posts, round rails on small blocks.
  const B0 = 3.4, B1 = 17.2, y = -1.05, bw = 2.35, n = 6, st = (B1 - B0) / n;
  G.quad(b, [G.p(-bw, y, B0 - .1), G.p(bw, y, B0 - .1), G.p(bw, y, B1), G.p(-bw, y, B1)], 0x98958c, [0, 1, 0]); G.quad(b, [G.p(-bw, y - 2, B1), G.p(bw, y - 2, B1), G.p(bw, y, B1), G.p(-bw, y, B1)], shade(STONE, .8), [0, 0, 1]);
  for (let i = 1; i < 14; i++) { const v = mix(B0, B1, i / 14); G.quad(d, [G.p(-bw + .3, y + .012, v), G.p(bw - .3, y + .012, v), G.p(bw - .3, y + .012, v + .035), G.p(-bw + .3, y + .012, v + .035)], 0x6f6c64, [0, 1, 0]); }
  for (const u of [-1.05, 0, 1.05]) G.quad(d, [G.p(u - .018, y + .012, B0), G.p(u + .018, y + .012, B0), G.p(u + .018, y + .012, B1), G.p(u - .018, y + .012, B1)], 0x6f6c64, [0, 1, 0]);
  for (const s of [1, -1]) {
    const u = s * (bw - .12); G.box(b, u - .13, u + .13, y - 2, y + .3, B0, B1, shade(STONE, .93));
    for (let i = 0; i <= n; i++) { const v = B0 + i * st, k = shade(0xa39c8d, .9 + (i * 5 % 4) * .06); G.box(b, u - .17, u + .17, y, y + .92, v - .17, v + .17, k, { top: false }); const t = G.p(0, 0, 0); for (const [h0, h1, r0, r1] of [[.92, 1.05, .17, .14], [1.05, 1.12, .14, .04]]) { const f = facing(...(q => [q[0], q[2]])(G.p(u, 0, v)), nx, nz, t[1] + y); f.hip(b, [r0, r0, h0], [r1, r1, h1], shade(k, 1.08)); } }
    for (let i = 0; i < n; i++) { const v = B0 + i * st; tube(b, [G.p(u, y + .74, v + .15), G.p(u, y + .74, v + st - .15)], .105, 0xaaa499, { sides: 5 }); for (const f of [.33, .67]) { const c = v + st * f; G.box(b, u - .1, u + .1, y + .3, y + .52, c - .16, c + .16, 0x9d978a); G.box(d, u - .07, u + .07, y + .5, y + .66, c - .08, c + .08, 0x8d877b, { top: false }); } }
  }

  // Pavilion: three bays each way, open on all sides round one heated room.
  const C = face(-.6, 21.8, .75), u = 3.75, h = 2.75;
  podium(L, C, u + .8, u + .8, -3, 0, STONE, { inner: [.01, .01] }); C.box(b, -u - .1, u + .1, .28, .5, -u - .1, u + .1, 0x6a4a36, { bottom: true });
  for (const i of [-1, -.36, .36, 1]) for (const j of [-1, -.36, .36, 1]) if (Math.abs(i) === 1 || Math.abs(j) === 1) post(C, i * u, j * u, 0, h);
  C.sides(-1.35, 1.35, -1.35, 1.35).forEach(e => bays(L, e, 'g', .5, h, { ...paint, pw: .12, leaves: 2 }));
  C.sides(-u, u, -u, u).forEach((e, i) => { e.bar(b, -.15, e.len + .15, h - .3, h + .05, -.1, .12, GREEN); e.quad(b, 0, e.len, h + .05, h + .34, .1, 0xa7503a); for (let k = 0; k < 4; k++) { const s = e.len * [0, .32, .68, 1][k]; e.quad(b, s - .3, s + .3, h - .05, h + .36, .22, 0x3f9078); e.quad(d, s - .17, s + .17, h + .05, h + .28, .24, 0xc9a552); } for (let s = .5; s < e.len; s += .8) e.quad(d, s, s + .4, h - .22, h - .06, .13, 0xb4573a); if (i !== 1) e.bar(d, 0, e.len, .95, 1.03, -.05, .05, 0x6d3527); });
  roof(L, C, { U: u + 1.5, V: u + 1.5, ru: 2.6, split: .5, y0: h + .15, y1: h + 3.1, wu: u + .1, wv: u + .1, wy: h + .34, lift: .5, rows: .55, rafters: .6, cap: .2, ...painted, fine: 1 }); dots(C, 5, u + 1.52, h + .1, 18, .5); dots(C, 5, -u - 1.52, h + .1, 14, .5);
  steps(b, C, 0, u + .8, 1, -.6, 0, STONE);

  // Guinjae: four bays of bare timber, two open in the middle, rooms at both ends.
  hall(L, face(-22.4, 29.4, 2.3), { u: 4.9, v: 3.1, h: 2.75, over: 1.35, rise: 2.7, front: 'dood', back: 'wbbw', left: 'pwd', right: 'dwp', kind: 'hip', split: .5, base: .7, deep: 2.6, stone: STONE, stepsAt: [0], colours: { post: 0x6f5138, wall: 0xd2ccbd, door: 0x7d5c40, board: 0x86654a }, roof: { tile: 0x4a4d50, rows: .75 } });
  // Hall east of the shrine yard, plain.
  hall(L, face(7.2, 4.4, .95), { fine: 0, u: 6, v: 2.7, over: 1.2, rise: 2.4, front: 'wdodw', back: 'pwpwp', left: 'pw', base: .4, deep: 2.6, stone: STONE, colours: { post: 0x6f5138, wall: 0xd2ccbd }, roof: { tile: 0x46494c } });

  // Shrine yard: gate in the wall, the shrine with the royal poem and the stele house.
  hall(L, face(-13, 10.6, 2.25), { u: 2.5, v: 2, h: 2.4, over: 1, rise: 1.9, front: 'gdg', back: 'ppp', left: 'p', base: .5, deep: 2.5, stone: STONE, stepsAt: [0], colours: { ...paint, paper: 0x3f8f84, door: RED }, roof: { ...painted, rows: .5, lift: .3 } });
  hall(L, face(-4.6, 9.6, 1.6), { fine: 0, u: 1.5, v: 1.5, h: 2.3, over: .9, rise: 1.7, front: 'b', back: 'b', left: 'b', base: .4, deep: 2.5, stone: STONE, colours: { ...paint, board: 0x7a3a30 }, roof: { ...painted, lift: .3 } });
  const I = face(-10.2, 17.2, 1.35); for (const k of [1, -1]) I.box(b, k * .95 - .13, k * .95 + .13, 0, 2.2, -.13, .13, RED, { top: false }); I.box(b, -1.3, 1.3, 2, 2.25, -.15, .15, GREEN, { bottom: true }); for (const k of [1, -1]) I.box(b, k * .82 - .04, k * .82 + .04, .15, 1.95, -.7, 0, 0x2f7f86);
  roof(L, I, { fine: 0, U: 1.75, V: 1.05, ru: 1.7, y0: 2.2, y1: 3.05, wu: 1.2, wv: .2, wy: 2.3, lift: .15, cap: .13, ...painted }); podium(L, I, 1.5, .7, -2.5, 0, STONE, { inner: [.01, .01] }); steps(b, I, 0, .7, .9, -.8, 0, STONE);
  // Walls of square stones with light joints; the ground falls to the south-east.
  const g = (x, z) => [...at(x, z), Math.max(-1, .021 * -(x + 3) * 2.6 + (27 - z) * .055 + .1)], wl = { hex: WALL, h: 1.35, deep: 1.6, gap: .9 };
  tileWall(L, [g(-17.6, 42.6), g(-4.8, 37.4)], { ...wl, blocks: 1, h: 1.6, gap: .45 }); tileWall(L, [g(-.2, 35.6), g(8.5, 32)], { ...wl, blocks: 1, h: 1.6, gap: .45 });
  tileWall(L, [g(-17.6, 42.6), g(-19.4, 38.2)], wl); tileWall(L, [g(8.5, 32), g(1.8, 13)], wl);
  tileWall(L, [g(-15.2, 19.3), g(-11.8, 17.9)], { ...wl, blocks: 1 }); tileWall(L, [g(-8.6, 16.5), g(1.8, 13), g(-.6, 6.2), g(-9.2, 8.4)], wl); tileWall(L, [g(-15.2, 19.3), g(-19.4, 8.4), g(-10.8, 4.6), g(-6.5, 15.6)], wl);
  (L.solid ??= []).push([C.sides(-1.35, 1.35, -1.35, 1.35).map(e => e.p(0, 0, 0)), 3.2]);
  for (const s of [1, -1]) L.solid.push([G.sides(s > 0 ? 1 : -2.3, s > 0 ? 2.3 : -1, -.9, .9).map(e => e.p(0, 0, 0)), 3]);
  return L;
}

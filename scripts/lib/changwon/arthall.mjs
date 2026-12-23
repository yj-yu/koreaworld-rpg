// Seongsan Art Hall: curved glass lobby toward the avenue, sloping hall roof, tall stage tower.
import { addBox, slab, edge, walls, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, sheet, curtain, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const STONE = 0xc9c1b1, PALE = 0xd3cec3, BASE = 0xa39b8d, ROOF = 0x8f9da3, FRAME = 0xb4babb, PANE = 0x5c7480;

export function arthall(L) {
  const { b, d } = L, low = -12, H = 17, X0 = -26.5, X1 = 32.2, Zf = 36;
  // Body walls: polished base, stone panels, narrow windows in pairs and a high window band.
  const side = (p, q, rooms) => {
    const e = edge(p, q, 1); e.quad(b, 0, e.len, low, 1.4, .06, BASE); panels(L, e, 0, e.len, 1.4, H, STONE, { w: 2.6, h: 1.3 });
    fin(b, e, 0, e.len, 1.3, 1.55, 0, .16, PALE); fin(b, e, 0, e.len, 12.4, 12.8, 0, .3, PALE);
    for (let i = 0; i < rooms; i++) { const s = e.len * (i + .5) / rooms;
      for (const m of [-1.1, 1.1]) { e.quad(b, s + m - .55, s + m + .55, 2.6, 11.4, .03, (i * 3 + (m > 0)) % 5 ? PANE : 0x9b9a88, (i * 3 + (m > 0)) % 5 ? GLASS : GLOW); for (const k of [-.65, .6]) fin(b, e, s + m + k, s + m + k + .05 + .08, 2.6, 11.4, 0, .22, PALE);
        for (let y = 4.8; y < 11; y += 2.2) fin(d, e, s + m - .55, s + m + .55, y, y + .1, .03, .12, FRAME); }
      e.quad(b, s - 2.3, s + 2.3, 13.7, 15.4, .03, PANE, GLASS); for (const k of [-.8, .8]) fin(d, e, s + k - .05, s + k + .05, 13.7, 15.4, .03, .14, FRAME); }
  };
  side([X0, Zf], [X0, -37], 9); side([X1, -37], [X1, Zf], 9); 
  // Rear bay with stage doors.
  const rear = [[X0, -37], [-9.6, -37], [-9.4, -44.3], [14.5, -44.3], [14.9, -37], [X1, -37]];
  for (const i of [0, 1, 2, 3, 4]) { const f = edge(rear[i], rear[i + 1], 1); f.quad(b, 0, f.len, low, H, 0, STONE); if (i === 0 || i === 4) for (let k = 0; k < 3; k++) f.quad(b, 3 + k * 4.4, 5 + k * 4.4, 6, 11, .04, PANE, GLASS);
    if (i === 2) { panels(L, f, 0, f.len, 1, H, STONE, { w: 2.6, h: 1.3, o: .01 }); f.quad(b, 6, 11, .2, 5.4, .05, 0x7d8586); f.quad(b, 14, 19, .2, 5.4, .05, 0x7d8586); for (let y = .7; y < 5.3; y += .5) for (const s of [6, 14]) f.quad(d, s, s + 5, y, y + .05, .07, 0x666d6e); fin(b, f, 4.5, 20.5, 5.8, 6.2, 0, 2.2, PALE); f.bar(b, 15, 15.4, 9, 9.3, 0, .4, 0xd8d4c4, GLOW); } }
  parapet(b, [[X0, -37], [-9.6, -37], [-9.4, -44.3], [14.5, -44.3], [14.9, -37], [X1, -37], [X1, Zf], [X0, Zf]], H, 1.2, PALE, 0x9b9b95, .5);
  // Stage tower, taller than everything.
  const T = [-14, 20, -34, -14], t = 32.3; walls(rect(...T), e => { panels(L, e, 0, e.len, H, t, STONE, { w: 3.4, h: 2 }); for (let i = 1; i < 6; i++) fin(b, e, e.len * i / 6 - .22, e.len * i / 6 + .22, H + 1.2, t - 1.9, 0, .32, PALE); fin(b, e, -.35, e.len + .35, t - 1.8, t - .2, 0, .35, PALE); });
  parapet(b, rect(T[0] - .35, T[1] + .35, T[2] - .35, T[3] + .35), t - .2, .9, PALE, 0x9b9b95); plant(L, 3, -24, t - .2, 7, 5, 2.2);
  // Metal roof over the hall, falling in a curve from the stage tower to the lobby.
  const y = v => 27.5 - 7.4 * v ** 1.7, roof = (u, v) => [-19 + 44 * u, y(1 - v) + 1.5 * Math.sin(Math.PI * u), -14 + 48 * (1 - v)];
  sheet(b, roof, 10, 8, .5, ROOF, 0x9b9b95, FRAME);
  for (let i = 1; i < 22; i++) ribbon(d, [0, .25, .5, .75, 1].map(v => { const p = roof(i / 22, v); return [p[0], p[1] + .06, p[2]]; }), .16, 0xa9b4b8);
  for (const [x, s] of [[-18.6, 1], [24.6, -1]]) for (let i = 0; i < 8; i++) { const a = i / 8, c = (i + 1) / 8, z = v => -14 + 48 * v; b.pushQuad(0, [x, H, z(a)], [x, y(a) - .4, z(a)], [x, y(c) - .4, z(c)], [x, H, z(c)], PALE, [-s, 0, 0]); }
  b.pushQuad(0, [-18.6, H, 33.6], [24.6, H, 33.6], [24.6, 20.4, 33.6], [-18.6, 20.4, 33.6], PALE, [0, 0, 1]);
  // Lobby: glass drum segment between two stone pylons, columns in front, deep curved cornice.
  const N = 14, arc = (r, i, n = N) => { const u = i / n, k = 4 * u * (1 - u); return [-19.5 + 45 * u + (u - .5) * 2 * r * .25, Zf + 2 + 9.6 * k + r]; };
  const fl = .9;
  for (let i = 0; i < N; i++) { const e = edge(arc(0, i + 1), arc(0, i), 1); e.quad(b, 0, e.len, low, fl, .02, BASE);
    curtain(L, e, 0, e.len, fl, 15.4, { step: 1.7, rows: 6, depth: 0, glass: 0x6c8791, frame: FRAME, lit: (c, r) => (r < 2 && (i + c) % 3 !== 1) || (r === 3 && (i * 2 + c) % 5 < 2), glow: 0xa39c86 });
    fin(b, e, 0, e.len, 5.4, 5.9, 0, .35, PALE); fin(b, e, 0, .16, fl, 15.4, 0, .2, FRAME);
    const f = edge(arc(3.2, i + 1), arc(3.2, i), 1); f.quad(b, 0, f.len, 15.4, 18.3, 0, PALE); f.quad(d, 0, f.len, 16.3, 16.36, .02, 0x97928a);
    const [p, q, r, s] = [arc(3.2, i), arc(3.2, i + 1), arc(-3, i + 1), arc(-3, i)]; b.pushQuad(0, [p[0], 15.4, p[1]], [q[0], 15.4, q[1]], [r[0], 15.4, r[1]], [s[0], 15.4, s[1]], 0xbdb8ac, [0, -1, 0]); b.pushQuad(0, [p[0], 18.3, p[1]], [q[0], 18.3, q[1]], [r[0], 18.3, Zf - 2.2], [s[0], 18.3, Zf - 2.2], 0xa7a69f, [0, 1, 0]); }
  for (let i = 1; i < N; i += 2) { const [x, z] = arc(2.1, i); column(b, x, z, low, 15.4, .5, PALE, 10); column(d, x, z, fl, fl + .5, .66, BASE, 10); const [u, v] = arc(1, i + 1); if (i < N - 1) addBox(b, u - .18, u + .18, 15.28, 15.37, v - .18, v + .18, 0xe6dfc8, GLOW, { bottom: true, top: false }); }
  for (const [p, q] of [[X0, -19.5], [25.5, X1]]) { walls(rect(p, q, Zf - .2, Zf + 7.4), e => { e.quad(b, 0, e.len, low, 1.4, .06, BASE); panels(L, e, 0, e.len, 1.4, 19.6, STONE, { w: 2.4, h: 1.3 }); }); parapet(b, rect(p, q, Zf - .2, Zf + 7.4), 19, .9, PALE);
    const m = (p + q) / 2; addBox(b, m - 1.9, m + 1.9, 6.4, 15, Zf + 7.3, Zf + 7.62, 0x7e8f96); addBox(d, m - 2.05, m + 2.05, 6.2, 6.4, Zf + 7.3, Zf + 7.7, FRAME); addBox(d, m - 2.05, m + 2.05, 15, 15.2, Zf + 7.3, Zf + 7.7, FRAME); }
  // Doors, canopy, terrace and wide stair.
  const c = 3; addBox(b, c - 9, c + 9, 4.6, 5.15, 47, 56, PALE, 0, { bottom: true }); for (const x of [-8, 8]) column(b, c + x, 55, low, 4.6, .24, FRAME, 8); for (const x of [-5, 0, 5]) addBox(b, c + x - .3, c + x + .3, 4.53, 4.58, 52, 52.6, 0xe6dfc8, GLOW, { bottom: true });
  for (let i = -3; i <= 3; i++) addBox(d, c + i * 1.6 - .06, c + i * 1.6 + .06, fl, 3.6, 47.75, 47.95, 0x77807f);
  const ter = [[-20, Zf + 7], [-20, 51], [-13, 57], [19, 57], [26, 51], [26, Zf + 7]]; slab(b, ter, fl - .02, 0xb5afa3); walls(ter, e => e.quad(b, 0, e.len, low, fl - .02, 0, BASE)); for (let i = -6; i < 7; i++) addBox(d, c + i * 2.5 - .03, c + i * 2.5 + .03, fl - .02, fl, 48.6, 57, 0x938d82, 0);
  steps(b, c - 13, c + 13, 57, fl - .02, 6, 1, 0xbdb7ab, .36, .15);
  for (const x of [-13.6, 19.6]) { addBox(b, x - .6, x + .6, low, fl + .5, 56.4, 59.6, BASE); addBox(b, x - .1, x + .1, fl + .5, 4.6, 57.9, 58.1, 0x6c7072); addBox(b, x - .35, x + .35, 4.6, 5.1, 57.65, 58.35, 0xe6dfc8, GLOW); }
  for (const x of [-4.6, 3, 10.6]) { ribbon(b, [[x, fl + .9, 57], [x, 0.9, 59.3]], .08, FRAME); for (const [y0, z] of [[fl, 57], [0, 59.3]]) addBox(d, x - .03, x + .03, y0, y0 + .9, z - .03, z + .03, FRAME); }
  poles(L, [-24, -21.5], 58, 11);
  for (const [x, z] of [[-22, -20], [27, -24], [27, -8]]) plant(L, x, z, H, 4, 6, 2.2);
  turn(L, -55.3);
}

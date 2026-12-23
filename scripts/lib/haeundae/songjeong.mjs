// Songjeong beach: visitor centre with its round stair drum, surf square with a wave of steel blades, boards, name.
import { createLeveled, ribbon, slab, tube, lathe, surface, railing, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { frame, prism, shopfront } from './frame.mjs';
import { letters, lamp, board, WHITE, STEEL, WOOD, STONE } from './shore.mjs';

const { cos, sin, PI } = Math;
// Middle and axes of the mapped visitor centre (ODbL): u to the east, w to the sea.
const F = frame([4.8, -4.1], [.964, .262], [-.262, .964]);
const DRUM = [-9.2, -4.8, 4.5], TEAL = 0x4a8a96;
const SONG = [[4.9, 9.9, 1.6, 6.5, .95], [4.9, 9.9, 8.2, 6.5, .95], [4.45, 4.5, 5.35, 6.4], [.6, 3.6, 9.2, 4.5], [4.9, 1.6, 1.6]];
const JEONG = [[.4, 9, 5.4, 9.9], [2.9, 9, .7, 6, .9], [2.9, 9, 5.1, 6, .9], [7, 3.7, 8, 10], [5.7, 7, 7, 7.9], [4.9, 1.7, 1.7]];

export function songjeong() {
  const L = createLeveled({ emissive: [1, .85, .62], matte: { rough: .66, metal: .04 }, seed: 53, flat: true }), { b, d } = L;
  const G = F.flat([[-5.5, -7.5], [5.5, -7.5], [5.5, 5.4], [-5.5, 5.4]]), U = F.flat([[-5.5, -7.5], [5.5, -7.5], [5.5, 7.5], [-5.5, 7.5]]);
  // Ground floor set back under the upper floor on the sea side.
  prism(b, G, -3, 3.5, 0xb9b2a4, { top: false }); prism(b, U, 3.5, 7.4, WHITE, { top: 0xa7937b, bottom: 0xbcbdb8 });
  walls(G, (e, i) => { if (i === 0) { shopfront(L, e, { s0: 1, s1: 4, y0: .9, y1: 2.9, bay: 1.5, o: .05 }); e.bar(b, 6.4, 8, 0, 2.5, 0, .1, 0x5f6b70); } else shopfront(L, e, { s0: .4, s1: e.len - .4, y0: .12, y1: 3.05, bay: 1.9, o: .05, frame: 0x6a7478, lit: k => (k + i) % 3 === 1 }); });
  for (const u of [-5.1, 0, 5.1]) F.box(b, u - .2, u + .2, -2, 3.5, 6.9, 7.3, WHITE);
  walls(U, (e, i) => {
    const sea = i === 2;
    shopfront(L, e, { s0: .5, s1: e.len - .5, y0: sea ? 4 : 4.7, y1: 6.7, bay: 2, o: .05, frame: 0xc9cdcc, lit: k => (k * 3 + i) % 5 === 1, rails: sea ? 0 : 1 });
    // Upright timber blades shade the long sides.
    if (i % 2) for (let k = 0; k < 24; k++) { const s = .7 + k * (e.len - 1.4) / 23, p = o => [e.p(s, 4.2, o), e.p(s, 7, o)]; b.pushQuad(0, p(.1)[0], p(.1)[1], p(.42)[1], p(.42)[0], WOOD); ribbon(b, p(.42), .08, 0xa98b6c, { across: [e.dx, 0, e.dz] }); }
    e.bar(b, 0, e.len, 3.5, 3.95, 0, .5, WHITE); e.bar(b, 0, e.len, 7, 7.5, 0, .5, WHITE);
  });
  // Roof lookout: deck, glass and rail balustrade, light canopy on four posts.
  const rail = [[-5.6, -4], [-5.6, -7.6], [5.6, -7.6], [5.6, 7.6], [-5.6, 7.6], [-5.6, -1.6]].map(([u, w]) => F.at(u, 7.5, w));
  ribbon(b, rail.map(p => [p[0], 8.05, p[2]]), .7, 0x9fb9bf); ribbon(b, rail.map(p => [p[0], 8.62, p[2]]), .08, STEEL);
  for (let i = 0; i < 5; i++) { const p = rail[i], q = rail[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.9)); for (let k = 0; k < n; k++) { const t = k / n, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; tube(d, [[x, 7.5, z], [x, 8.6, z]], .03, STEEL, { sides: 4 }); } }
  for (let k = 0; k < 26; k++) ribbon(d, [F.at(-5.4, 7.42, -7.2 + k * .58), F.at(5.4, 7.42, -7.2 + k * .58)], .03, 0x7f6b56, { across: [-.262, 0, .964] });
  const cp = [[-3.4, 1], [3.4, 1], [3.4, 6.4], [-3.4, 6.4]]; F.box(b, -4, 4, 10, 10.2, .4, 7, WHITE, 0, { bottom: 0xbcbdb8 }); for (const [u, w] of cp) F.line(b, [[u, 7.4, w], [u, 10, w]], .07, STEEL, { sides: 5 });
  F.box(b, -2.4, 2.4, 7.4, 7.85, 3, 3.5, WOOD); F.box(b, -2, 2, 9.95, 10, 3.6, 3.7, 0xf2dcae, GLOW);
  // Round stair drum: glass between white ribs, solid cap ring, a short bridge to the roof.
  const [cx, cz, R] = DRUM, S = 24, pt = (a, y, r = R) => [cx + r * cos(a), y, cz + r * sin(a)];
  lathe(b, cx, cz, [[R + .15, -3], [R + .15, .45]], 0xb9b2a4, { sides: S }); lathe(b, cx, cz, [[R - .25, .45], [R - .25, 9]], 0x5c7e8a, { sides: S, bucket: GLASS });
  lathe(b, cx, cz, [[R - .3, 8.6], [R + .25, 8.6], [R + .25, 9.6], [R - .1, 9.6], [R - .1, 9.35], [0, 9.35]], WHITE, { sides: S, hard: false });
  for (let i = 0; i < S; i++) { const a = i / S * 2 * PI; ribbon(b, [pt(a, .45, R - .04), pt(a, 8.6, R - .04)], .16, WHITE, { across: [-sin(a), 0, cos(a)] }); b.pushQuad(0, pt(a, .45, R - .25), pt(a, 8.6, R - .25), pt(a, 8.6), pt(a, .45), WHITE); }
  // The stair shows as a rising pale band outside the glass.
  const helix = (y0, turns, h, r, hex) => surface(b, (t, v) => pt(.6 + t * turns * 2 * PI, y0 + t * 7.2 + (1 - v) * h, r), 40, 1, hex); helix(.6, 1.5, .55, R - .1, TEAL); helix(1.55, 1.5, .08, R - .1, WHITE);
  for (const y of [3.4, 6.4]) lathe(b, cx, cz, [[R - .2, y], [R + .02, y], [R + .02, y + .16], [R - .2, y + .16]], WHITE, { sides: S });
  tube(b, [[cx, 9.35, cz], [cx, 13.5, cz]], .07, STEEL, { sides: 5 }); { const n = 5; for (let k = 0; k < n; k++) { const y = 12.2 + k * .22; ribbon(b, [[cx, y, cz], [cx + 1.6 - k * .12, y + .05, cz + .5]], .2, k % 2 ? WHITE : 0xc0624a); } }
  F.box(b, -10.6, -5.3, 7.1, 7.5, -3.9, -1.7, 0xbcbdb8); F.box(b, -9.6, -8.5, .1, 2.5, 3.1, 3.4, 0x33434c); F.box(b, -10.2, -7.9, 2.6, 2.75, 2.9, 5, WHITE);

  // Surf square on the sea side.
  const Q = F.flat([[-17, 7.9], [5.6, 7.9], [8, 10], [8, 17], [-17, 17]]);
  prism(b, Q, -3.5, .14, 0xa79f92, { top: false });
  for (let k = 0; k < 10; k++) F.quad(b, [-17 + k * 2.5, .14, 10], [-14.5 + k * 2.5, .14, 10], [-14.5 + k * 2.5, .14, 17], [-17 + k * 2.5, .14, 17], k % 2 ? 0xb8ad9b : 0xa8b4b4); F.quad(b, [-17, .14, 7.9], [5.6, .14, 7.9], [8, .14, 10], [-17, .14, 10], 0xc2bbac);
  // A breaking wave cut into upright blades, with a board riding out of it.
  const prof = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return t < .5 ? [-2.6 + 5 * t * 1.15, 3.7 * Math.pow(t * 2, 1.7)] : [.28 + 1.55 * sin((t - .5) * 2 * PI * .82), 2.55 + 1.25 * cos((t - .5) * 2 * PI * .82)]; });
  const inner = prof.map(([x, y], i) => { const t = i / 12, k = .95 * (1 - t) + .06; return t < .5 ? [x + 1.25 * k, Math.max(0, y - .75 * k * t * 2)] : [x - (x - .28) * .36 * (1.3 - t), y - (y - 2.55) * .36 * (1.3 - t)]; });
  for (let j = 0; j < 9; j++) {
    const w = 12.9 + j * .42, s = .72 + .32 * sin((j + 1.2) / 10.4 * PI), hex = [0x3d7f9b, 0x4c93aa, 0x68a9b8][j % 3], at = ([x, y], o) => F.at(-11 + x * s, .14 + y * s, w + o);
    for (let i = 0; i < 12; i++) { b.pushQuad(0, at(prof[i], 0), at(prof[i + 1], 0), at(inner[i + 1], 0), at(inner[i], 0), hex); b.pushQuad(0, at(prof[i], 0), at(prof[i + 1], 0), at(prof[i + 1], .14), at(prof[i], .14), 0xc9d5d6); if (i > 5) b.pushQuad(0, at(inner[i], 0), at(inner[i + 1], 0), at(inner[i + 1], .14), at(inner[i], .14), 0xc9d5d6); }
  }
  F.box(b, -14.2, -8.6, .14, .3, 12.5, 16.9, 0x8f979a); for (const u of [-13.9, -8.9]) F.box(b, u - .12, u + .12, .3, .36, 13, 16.4, 0xf2dcae, GLOW);
  // Board rack, wash posts, benches.
  for (const y of [.55, 1.5]) F.line(b, [[-2.2, y, 9.3], [5, y, 9.3]], .05, WOOD); for (const u of [-2.2, 1.4, 5]) F.line(b, [[u, 0, 9.3], [u, 1.7, 9.3]], .07, WOOD);
  [0xd9d6cd, 0xd0a04c, 0x4d9db4, 0xc0624a, 0xd9d6cd, 0x6fa57c, 0xd9d6cd].forEach((c, i) => board(b, F, -1.7 + i, .15, 10.2, { len: 2.35 + (i % 3) * .3, wide: .56, lean: -.6, hex: c, band: c === 0xd9d6cd ? [TEAL, 0xc0624a, 0x35618a][i % 3] : 0xd9d6cd, n: 6 }));
  for (const u of [6.1, 7.2]) { F.line(b, [[u, .14, 10.1], [u, 2.3, 10.1], [u, 2.35, 10.6]], .05, STEEL); lathe(b, F.at(u, 0, 10.6)[0], F.at(u, 0, 10.6)[2], [[.02, 2.35], [.12, 2.27]], STEEL, { sides: 6 }); } F.box(b, 5.7, 7.6, .14, .22, 9.7, 11.2, 0x7f8886);
  for (const u of [.2, 4.6]) { F.box(b, u - 1.1, u + 1.1, .5, .62, 15.6, 16.1, WOOD, 0, { bottom: 0x7b6350 }); for (const s of [-.8, .8]) F.box(b, u + s - .1, u + s + .1, .14, .5, 15.65, 16.05, 0x8c9092); }
  // Place name facing the coast road and the sand.
  const M = { ...F, at: (u, y, w) => F.at(-u, y, 26 - w), box: (k, u0, u1, y0, y1, w0, w1, ...r) => F.box(k, -u1, -u0, y0, y1, 26 - w1, 26 - w0, ...r) };
  F.box(b, -7.6, -2, .14, .5, 12.8, 14.1, 0xc2bbac); F.box(b, -7.5, -2.1, .3, .38, 14.1, 14.15, 0xf2dcae, GLOW);
  letters(b, M, [SONG, JEONG], { u: 7.4, y: .5, w0: 12.3, w1: 12.85, size: 2.5, pitch: 1.08, hex: TEAL, side: WHITE });
  for (const u of [-6.2, -3.5]) F.box(b, u - .04, u + .04, .5, 2.4, 13.05, 13.13, 0x9aa3a8);
  for (const u of [-16.2, -7.9, 7]) lamp(L, F, u, 15.9, { out: 1.2, h: 6.4 });
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1)));
  return { L, coll: [{ pts: f1(U), h: 7.5 }, { pts: f1(Array.from({ length: 12 }, (_, i) => { const p = pt(i / 12 * 2 * PI, 0); return [p[0], p[2]]; })), h: 9.5 }, { pts: f1(F.flat([[-14.2, 12.5], [-8.6, 12.5], [-8.6, 16.9], [-14.2, 16.9]])), h: 4 }, { pts: f1(F.flat([[-7.6, 12.8], [-2, 12.8], [-2, 14.1], [-7.6, 14.1]])), h: 3 }, { pts: f1(F.flat([[-2.3, 9], [5.1, 9], [5.1, 10.3], [-2.3, 10.3]])), h: 2.6 }] };
}

// Red lighthouse on the east breakwater of Cheongsapo harbour, with the head of the breakwater.
import { createLeveled, lathe, tube, slab, addBox, railing, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

const RED = 0xb23327, RED2 = 0x9c2b21, CONC = 0xa8a59c, CONC2 = 0x929088, WHITE = 0xd4d2cc, TOP = 5;
const { cos, sin, PI } = Math;

export function lighthouse() {
  const L = createLeveled({ emissive: [1, .5, .32], matte: { rough: .55, metal: .04 }, seed: 4 }), { b, d } = L, rand = mulberry32(17);
  // Breakwater head: y = 0 is sea level. The mole runs off to the north-east, towards the village.
  const F = frame([0, 0], [.675, -.7378], [.7378, .675]), R = 8.6, LEN = 34;
  const head = []; for (let i = 0; i <= 12; i++) { const a = PI / 2 + PI * i / 12; head.push([R * cos(a), R * sin(a)]); }
  const plan = [...head, [LEN, -5.4], [LEN, 5.4]];
  F.prism(b, plan.map(([u, w]) => [u * 1.05, w * 1.12]), -4, 1.6, CONC2);
  F.prism(b, plan, 1.6, TOP, CONC, { top: 0xb0ada4 });
  // Parapet on the sea side, steps on the harbour side, slab joints, bollards.
  F.box(b, 5, LEN, TOP, TOP + 1.2, 4.55, 5.35, CONC);
  F.box(b, 9, LEN, TOP + 1.2, TOP + 1.32, 4.4, 5.5, 0xb7b4ab);
  for (let k = 0; k < 6; k++) F.box(b, 13 + k * .5, 16, TOP - .45 * (k + 1) - .45, TOP - .45 * (k + 1), -6.6, -5.4, 0xb0ada4);
  for (let u = 9; u < LEN; u += 5) F.box(d, u - .03, u + .03, TOP, TOP + .012, -5.4, 4.5, 0x7f7c74);
  for (const u of [10, 20, 30]) { const p = F.at(u, 0, -4.7); lathe(b, p[0], p[2], [[.26, TOP], [.2, TOP + .32], [.32, TOP + .4], [.3, TOP + .55], [.01, TOP + .6]], 0xb9a13c, { sides: 8 }); }
  // Tetrapods around the seaward foot.
  const T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(x => x / Math.sqrt(3)));
  for (let i = 0; i < 46; i++) {
    const on = i < 26, a = PI / 2 + PI * i / 25, row = i % 2;
    const [u, w] = on ? [(R + 2 + row * 2) * cos(a), (R + 2 + row * 2) * sin(a)] : [2 + (i - 26) * 1.65, 7.6 + row * 1.9];
    const c = F.at(u, .6 + (row ? -.5 : .9) + rand() * .3, w), y = rand() * 6.28, p = rand() * 1.2;
    for (const [x, q, z] of T) {
      const q2 = q * cos(p) - z * sin(p), z2 = q * sin(p) + z * cos(p), v = [x * cos(y) + z2 * sin(y), q2, -x * sin(y) + z2 * cos(y)];
      tube(b, [c, c.map((k, m) => k + v[m] * 1.45)], t => .56 - t * .2, i % 3 ? 0x95938b : 0x87857d, { sides: 5 });
      const e = c.map((k, m) => k + v[m] * 1.45), s = [v[1], -v[0], 0], sl = Math.hypot(...s) || 1, g = s.map(k => k / sl), h = [v[1] * g[2] - v[2] * g[1], v[2] * g[0] - v[0] * g[2], v[0] * g[1] - v[1] * g[0]];
      const cap = Array.from({ length: 5 }, (_, k) => e.map((n, m) => n + (g[m] * cos(k * 1.2566) + h[m] * sin(k * 1.2566)) * .36));
      for (let k = 1; k < 4; k++) d.pushTri(0, cap[0], cap[k], cap[k + 1], 0x95938b, v);
    }
  }
  // Round base with steps, then the tower.
  lathe(b, 0, 0, [[4.4, TOP - .2], [4.4, TOP + .45], [3.9, TOP + .45], [3.9, TOP + .9], [0, TOP + .9]], WHITE, { sides: 32 });
  const B = TOP + .9, S = 32;
  lathe(b, 0, 0, [[2.62, B], [2.62, B + .7], [2.4, B + .95]], RED2, { sides: S });
  lathe(b, 0, 0, [[2.4, B + .95], [2.02, B + 4], [1.78, B + 7], [1.68, B + 9.6], [1.72, B + 10.2], [2.1, B + 10.9], [2.65, B + 11.25]], RED, { sides: S });
  // Gallery with brackets, lantern, dome and mast.
  const G = B + 11.25;
  lathe(b, 0, 0, [[2.65, G], [2.75, G + .05], [2.75, G + .3], [0, G + .32]], RED2, { sides: S });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; tube(d, [[1.74 * cos(a), B + 9.9, 1.74 * sin(a)], [2.6 * cos(a), G - .02, 2.6 * sin(a)]], .07, RED2, { sides: 4 }); }
  const ring = (r, y, n = 32) => Array.from({ length: n }, (_, i) => [r * cos(i / n * 2 * PI), y, r * sin(i / n * 2 * PI)]);
  for (const y of [.42, .78, 1.15]) tube(b, ring(2.62, G + .3 + y), y > 1 ? .04 : .022, WHITE, { sides: 4, closed: true });
  for (const p of ring(2.62, G + .3, 16)) tube(b, [p, [p[0], p[1] + 1.15, p[2]]], .03, WHITE, { sides: 4 });
  lathe(b, 0, 0, [[1.32, G + .3], [1.32, G + 1]], RED, { sides: 16 });
  lathe(b, 0, 0, [[1.28, G + 1], [1.28, G + 1.35]], 0x6f929c, { sides: 12, bucket: GLASS });
  lathe(b, 0, 0, [[1.28, G + 1.35], [1.28, G + 2.05]], 0xb98878, { sides: 12, bucket: GLOW });
  lathe(b, 0, 0, [[1.28, G + 2.05], [1.28, G + 2.35]], 0x6f929c, { sides: 12, bucket: GLASS });

  for (const p of ring(1.3, G + 1, 12)) tube(b, [p, [p[0], G + 2.35, p[2]]], .045, RED2, { sides: 4 });
  lathe(b, 0, 0, [[1.3, G + 2.35], [1.55, G + 2.35], [1.55, G + 2.5], [1.2, G + 2.85], [.62, G + 3.2], [.2, G + 3.38], [.2, G + 3.6], [0, G + 3.7]], RED, { sides: 24 });
  tube(b, [[0, G + 3.6, 0], [0, G + 4.85, 0]], .03, 0x8f9496, { sides: 4 });
  // Door to the mole, portholes with frames, lamp above the door, ladder rungs, solar panel.
  const door = Math.atan2(-.7378, .675), wall = (y, da, o) => { const yy = y - B, r = yy < 4 ? 2.4 + (2.02 - 2.4) * Math.max(0, yy - .95) / 3.05 : yy < 7 ? 2.02 - .24 * (yy - 4) / 3 : 1.78 - .1 * (yy - 7) / 2.6; return [(r + o) * cos(door + da), y, (r + o) * sin(door + da)]; };
  const panel = (y0, y1, w, o, hex, m = 0, k = b) => k.pushQuad(m, wall(y0, -w, o), wall(y0, w, o), wall(y1, w, o), wall(y1, -w, o), hex);
  panel(B, B + 2.75, .3, .34, WHITE); panel(B + .02, B + 2.55, .24, .4, 0x5a6166); panel(B + 1.2, B + 1.3, .05, .44, 0xc7c9c8, 0, d);
  for (const y of [B + 4.4, B + 7.6]) for (const q of [0, PI]) {
    const c = wall(y, q, .02), n = [cos(door + q), 0, sin(door + q)], t = [-n[2], 0, n[0]], rim = r => Array.from({ length: 12 }, (_, i) => [c[0] + t[0] * cos(i / 6 * PI) * r + n[0] * .07, y + sin(i / 6 * PI) * r, c[2] + t[2] * cos(i / 6 * PI) * r + n[2] * .07]), g = rim(.32);
    for (let i = 1; i < 11; i++) b.pushTri(GLASS, g[0], g[i], g[i + 1], 0x415863, n);
    tube(b, rim(.36), .06, WHITE, { sides: 4, closed: true });
  }
  { const p = wall(B + 3, 0, .22); addBox(b, p[0] - .14, p[0] + .14, B + 2.95, B + 3.15, p[2] - .14, p[2] + .14, 0xe0b9a2, GLOW); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) tube(d, [wall(B + 1 + i, PI / 2 - .13, .04), wall(B + 1 + i, PI / 2 + .13, .04)], .025, WHITE, { sides: 3 });
  for (const s of [-.13, .13]) tube(b, [B + .9, B + 4, B + 7, B + 9.6].map(y => wall(y, PI / 2 + s, .14)), .03, WHITE, { sides: 4 });
  for (let k = 0; k < 2; k++) F.box(b, 4 + k * .35, 5.2, TOP, TOP + .9 - .3 * (k + 1), -1.1, 1.1, WHITE);
  // Rail around the head.
  const rail = head.map(([u, w]) => { const p = F.at(u * .955, TOP, w * .955); return p; });
  railing(b, rail, { gap: 2.4, bars: 2, hex: 0xb8bcbc, r: .035 });
  return { L, coll: [[-3.4, 3.4, -3.4, 3.4, 18], { pts: F.flat(plan).map(p => p.map(v => +v.toFixed(1))), h: TOP }] };
}

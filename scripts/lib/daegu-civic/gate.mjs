// University north gate: granite gate posts, low name wall, sliding steel gate, guard booth and a small paved square.
import { createLeveled, addStrut, lathe, ribbon, tube } from '../leveled-kit.mjs';
import { frame, hash, pane, write, GLASS, GLOW } from './kit.mjs';

// u runs along the street (east-north-east), v toward the campus. The square falls gently to the east.
export function build() {
  const L = createLeveled({ seed: 9, flat: true, emissive: [1, .86, .62] }), { b, d } = L;
  const C = { gran: 0xc2bcb1, granL: 0xd0cbc1, granD: 0x99938a, joint: 0x8d877d, paveA: 0xaaa59b, paveB: 0x938e85, paveC: 0xb6aa9b, steel: 0xb3b9ba, dark: 0x4b5256, bronze: 0x7a6a50, wood: 0x957252, red: 0x8f4238, green: 0x5f7350 };
  const F = frame([.84, -.54], 0, 0, (u, y) => y - .035 * u), { box, P, N } = F;
  // Paving: bands of three granite tones, a drive lane in the middle.
  for (let i = 0; i < 11; i++) { const u0 = -19 + i * 4, u1 = Math.min(24, u0 + 4), dr = u0 >= -4 && u0 < 4; for (let k = 0; k < 4; k++) { const v0 = -6 + k * 4.5, v1 = v0 + 4.5; if (dr) { if (k === 0) for (const [a, c] of [[u0, u1]]) F.quad(b, [a, .13, -6], [a, .13, 12], [c, .13, 12], [c, .13, -6], 0x7d7b77, 0, [0, 1, 0]); continue; }
      F.quad(b, [u0, .13, v0], [u0, .13, v1], [u1, .13, v1], [u1, .13, v0], [C.paveA, C.paveB, C.paveC][(i + k * 2) % 3], 0, [0, 1, 0]); for (let q = 1; q < 3; q++) ribbon(d, [P(u0, .14, v0 + q * 1.5), P(u1, .14, v0 + q * 1.5)], .035, C.joint, { across: N(0, 0, 1) }); ribbon(d, [P((u0 + u1) / 2, .14, v0), P((u0 + u1) / 2, .14, v1)], .035, C.joint, { across: N(1, 0, 0) }); } }
  for (const [u0, u1, v0, v1] of [[-19, 24, -6.2, -6], [-19, 24, 12, 12.2], [-19.2, -19, -6.2, 12.2], [24, 24.2, -6.2, 12.2]]) box(b, u0, u1, -1.6, .15, v0, v1, C.granD);
  for (const u of [-3.7, 4.7]) box(b, u, u + .18, -.3, .24, 1.6, 12, C.granL); for (let k = 0; k < 6; k++) F.quad(b, [-2.6 + k * 1.05, .145, -4.4], [-2.6 + k * 1.05, .145, -1.8], [-2.05 + k * 1.05, .145, -1.8], [-2.05 + k * 1.05, .145, -4.4], 0xd6d4cc, 0, [0, 1, 0]);
  // Posts: each a pair of slabs of different height on a common foot, dark slot between them with a warm light line.
  const post = (u, h, w, s) => {
    box(b, u - w - .35, u + w + .35, -2.5, .55, -1.05, 1.05, C.granD); box(b, u - w - .2, u + w + .2, .55, .75, -.9, .9, C.granL);
    const m = u + s * w * .3; const a0 = s > 0 ? u - w : m + .09, a1 = s > 0 ? m - .09 : u + w, c0 = s > 0 ? m + .09 : u - w, c1 = s > 0 ? u + w : m - .09;
    box(b, a0, a1, .75, h, -.72, .72, C.gran); box(b, c0, c1, .75, h * .78, -.55, .55, C.granL); box(b, m - .09, m + .09, .75, h * .76, -.42, .42, 0xffe2b2, GLOW, 'bew');
    for (let y = 1.75; y < h - .4; y += 1) { box(d, a0 - .012, a1 + .012, y, y + .035, -.732, .732, C.joint, 0, 'tb'); if (y < h * .78 - .3) box(d, c0 - .012, c1 + .012, y + .5, y + .535, -.562, .562, C.joint, 0, 'tb'); }
    box(b, a0 - .1, a1 + .1, h, h + .22, -.82, .82, C.granL, 0, ''); box(b, c0 - .08, c1 + .08, h * .78, h * .78 + .16, -.63, .63, C.granD, 0, '');
    box(b, a0 + .2, a1 - .2, h + .22, h + .42, -.55, .55, C.bronze);
    for (const v of [-1.35, 1.35]) { box(d, u - .16, u + .16, .13, .3, v - .12, v + .12, C.dark); box(d, u - .12, u + .12, .3, .32, v - .08, v + .08, 0xffe9c4, GLOW); }
  };
  post(-5.1, 7.4, 1.05, 1); post(5.9, 7.4, 1.05, -1); post(-10.6, 5, .8, 1); post(11.2, 5, .8, -1);
  // Blank bronze plates on the street side of the tall posts.
  for (const u of [-5.75, 6.55]) box(d, u - .28, u + .28, 2.1, 4.3, -.76, -.72, C.bronze, 0, 'bs');
  // Sliding gate parked to the left, its rail across the drive, and hinged side gates left open.
  box(b, -10, 5, .13, .17, -.98, -.9, C.steel); const bars = (u0, u1, v, h, n) => { for (const y of [.3, h * .55, h]) box(b, u0, u1, y, y + .07, v - .03, v + .03, C.steel, 0, y > 1 ? 'ew' : 'bew'); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.quad(i % 4 ? d : b, [u - .025, .3, v], [u - .025, h, v], [u + .025, h, v], [u + .025, .3, v], C.steel, 0, [0, 0, -1]); } };
  bars(-9.7, -6.3, 1.25, 1.75, 16); bars(7.1, 10.3, 1.25, 1.75, 16);
  for (const u of [-9.4, -6.6]) box(d, u - .1, u + .1, .13, .3, 1.18, 1.32, C.dark, 0, '');
  // Name wall facing the street, east of the gate, letters lit at night.
  { const e = F.E([23, -.6], [12.6, -.6], -1);
    box(b, 12.6, 23, -2.5, 2.35, -.6, .5, C.gran); box(b, 12.4, 23.2, 2.35, 2.55, -.75, .65, C.granL, 0, ''); box(b, 12.3, 23.3, -2.5, .5, -1, .9, C.granD);
    // The street frame drops with u, so letters follow the wall top.
    const g = { ...e, p: (s, y, o) => e.p(s, y - .035 * (23 - s), o) }; write(b, g, '경북대학교', { s: 1.35, y: .87, size: 1.12, gap: .42, w: .062, o: .05, hex: 0x5a4c38, bucket: 0 });
    for (let s = 1.7; s < 10.4; s += 1.74) box(d, 23 - s - .015, 23 - s + .015, .5, 2.35, -.615, -.6, C.joint, 0, 'bts'); for (let k = 0; k < 4; k++) box(b, 13.8 + k * 2.6, 14.5 + k * 2.6, .13, .28, -1.65, -1.5, 0xffe9c4, GLOW); }
  // Stepped granite seats and a hedge bed on the west side.
  for (let k = 0; k < 3; k++) { box(b, -18.6, -12.4, -.6, .5 + k * .42, 1.2 + k * .85, 2.05 + k * .85, k % 2 ? C.granL : C.gran, 0, 'bs'); if (k < 2) for (let q = 0; q < 3; q++) box(b, -18.2 + q * 2.05, -16.6 + q * 2.05, .5 + k * .42, .57 + k * .42, 1.28 + k * .85, 1.8 + k * .85, C.wood); }
  box(b, -18.6, -12.4, -.6, 1.34, 3.75, 5.4, C.granD, 0, 'b'); box(b, -18.4, -12.6, 1.3, 1.95, 3.95, 5.2, C.green); for (let i = 0; i < 26; i++) { const u = -18.3 + hash(i, 1) * 5.5, v = 4 + hash(i, 2) * 1.05; F.tri(d, [u - .22, 1.9, v], [u + .22, 1.9, v + .1], [u, 2.12 + hash(i, 3) * .12, v + .03], i % 2 ? 0x6b8059 : 0x54684a, 0, [0, 1, 0]); }
  // Guard booth with a flat roof, windows on all sides, barrier arm.
  { const u0 = 6.6, u1 = 9.4, v0 = 4, v1 = 6.6; box(b, u0 - .15, u1 + .15, -.8, .3, v0 - .15, v1 + .15, C.granD); box(b, u0, u1, .3, 1.15, v0, v1, C.gran, 0, 'bt'); box(b, u0, u1, 2.6, 2.95, v0, v1, C.steel, 0, 'bt'); box(b, u0 - .5, u1 + .5, 2.95, 3.15, v0 - .5, v1 + .5, 0x5d666a, 0, '');
    for (const [p, q, lit] of [[[u0, v0], [u1, v0], 1], [[u1, v0], [u1, v1], 0], [[u1, v1], [u0, v1], 1], [[u0, v1], [u0, v0], 1]]) { const f = F.E(p, q, 1), g = -.035 * (u0 + u1) / 2, e = { ...f, quad: (B, a, c, y, z, ...r) => f.quad(B, a, c, y + g, z + g, ...r) }; e.quad(b, 0, f.len, 1.15, 2.6, -.04, lit ? 0xd9cba6 : 0x5a717c, lit ? GLOW : GLASS); for (let k = 0; k <= 3; k++) e.quad(b, Math.max(0, f.len * k / 3 - .05), Math.min(f.len, f.len * k / 3 + .05), 1.1, 2.62, .01, C.dark); }
    box(d, u0 - .02, u0, .35, 2.5, 4.9, 5.7, C.dark, 0, 'be'); box(d, u0 + .5, u0 + 1.3, 3.15, 3.5, 5, 5.5, C.steel);
    box(b, 5.4, 5.75, -.2, 1.15, 5, 5.35, 0xc7a34c); box(b, 5.35, 5.8, 1.15, 1.22, 4.95, 5.4, C.dark, 0, ''); for (let k = 0; k < 7; k++) box(b, 5.4 - (k + 1) * 1.15, 5.4 - k * 1.15, .9, 1, 5.12, 5.2, k % 2 ? 0xb1463b : 0xd6d3ca, 0, 'ew'); box(b, -3.1, -2.95, 0, .9, 5.08, 5.24, C.dark); }
  // Three banner poles with plain two-tone banners between the seats and the drive.
  for (let k = 0; k < 3; k++) { const u = -17.6 + k * 2.3, v = 7.6, h = 8.2; addStrut(b, P(u, -1, v), P(u, h, v), .06, C.steel); box(b, u - .3, u + .3, -1, .4, v - .3, v + .3, C.granD); box(b, u + .1, u + 1, 5, 7.8, v - .02, v + .02, [0x8f4238, 0xcfc9bb, 0x47606e][k], 0, 'btew'); box(d, u + .1, u + 1, 5.5, 6.1, v - .03, v + .03, [0xcfc9bb, 0x8f4238, 0xcfc9bb][k], 0, 'btew'); for (const y of [4.98, 7.8]) box(d, u, u + 1.05, y, y + .04, v - .025, v + .025, C.steel, 0, ''); }
  // Bollards, lamps, notice board, bicycle rack.
  for (const u of [-9, -7.7, 7.7, 9, 10.2]) { const [x, , z] = P(u, 0, -3), y = -.035 * u; lathe(b, x, z, [[.13, y - .4], [.13, y + .82], [.1, y + .9], [0, y + .92]], C.steel, { sides: 8 }); lathe(d, x, z, [[.137, y + .66], [.137, y + .74]], C.dark, { sides: 8 }); }
  for (const [u, v] of [[-17, -4.6], [-11.4, 9.6], [12.6, 6], [21.5, 6]]) { const [x, , z] = P(u, 0, v), y = -.035 * u; lathe(b, x, z, [[.2, y - 1.5], [.2, y + .5], [.08, y + .6], [.06, y + 4.3]], C.dark, { sides: 6 }); lathe(b, x, z, [[.42, y + 4.62], [.3, y + 4.72], [0, y + 4.78]], C.dark, { sides: 8 }); lathe(b, x, z, [[.05, y + 4.3], [.22, y + 4.36], [.24, y + 4.6], [.05, y + 4.62]], 0xffecc8, { sides: 8, bucket: GLOW }); }
  { box(b, -18.4, -18.25, -.8, 2.5, -1.5, -1.35, C.dark); box(b, -15.55, -15.4, -.8, 2.5, -1.5, -1.35, C.dark); box(b, -18.3, -15.5, .9, 2.35, -1.5, -1.35, 0x5e7079); box(b, -18.65, -15.15, 2.5, 2.6, -1.8, -1.05, C.dark, 0, ''); for (let k = 0; k < 6; k++) { const u = -18.1 + (k % 3) * .87, y = k > 2 ? 1 : 1.68; box(d, u, u + .7, y, y + .55, -1.53, -1.5, [0xd3cdbf, 0xb9a06a, 0x7f97a0, 0xc9c1ae, 0xa8685a, 0xd0ccc2][k], 0, 'btsew'); } }
  for (let k = 0; k < 6; k++) { const u = 14 + k * 1.1, h = [0, .55, .8, .8, .55, 0], v = [9, 9, 9.15, 9.75, 9.9, 9.9]; tube(k % 2 ? d : b, h.map((y, i) => P(u, y + .05, v[i])), .035, C.steel, { sides: 4 }); }
  for (const u of [15.5, 17.7]) { for (const v of [8.85, 9.95]) { const N8 = 12, c = t => P(u + .28, .5 + Math.sin(t) * .33, v + Math.cos(t) * .33); for (let i = 0; i < N8; i++) ribbon(d, [c(i / N8 * 6.283), c((i + 1) / N8 * 6.283)], .05, C.dark, { across: N(1, 0, 0) }); } for (const [p, q] of [[[.5, 8.85], [.92, 9.1]], [[.92, 9.1], [.85, 9.65]], [[.55, 9.4], [.85, 9.65]], [[.55, 9.4], [.92, 9.1]], [[.5, 9.95], [1.05, 9.72]]]) addStrut(d, P(u + .28, p[0], p[1]), P(u + .28, q[0], q[1]), .022, u < 16 ? C.red : 0x47718c); box(d, u + .2, u + .36, .92, .97, 9, 9.25, C.dark, 0, ''); }
  L.coll = [F.at(-6.5, -3.7, -1.05, 1.05, 7.4), F.at(4.5, 7.3, -1.05, 1.05, 7.4), F.at(-11.75, -9.45, -1.05, 1.05, 5), F.at(10.05, 12.35, -1.05, 1.05, 5), F.at(12.3, 23.3, -1, .9, 2.6), F.at(-9.7, -6.3, 1.2, 1.3, 1.8), F.at(7.1, 10.3, 1.2, 1.3, 1.8), F.at(6.45, 9.55, 3.85, 6.75, 3.1), F.at(-18.6, -12.4, 3.75, 5.4, 1.9), F.at(-18.5, -15.3, -1.55, -1.3, 2.6)];
  L.site = [[-19.5, -6.5], [24.5, -6.5], [24.5, 12.5], [-19.5, 12.5]].map(p => F.T(...p));
  return L;
}

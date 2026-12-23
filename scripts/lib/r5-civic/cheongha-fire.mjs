// Cheongha 119 safety centre (fire station). Plan 37 by 16.5 m, angle, place and about 10 m of height:
// OpenStreetMap / open building data (ODbL). Estimated: four engine bays at the north-east end, offices beside
// them, training tower, red and pale walls, windows, roof fittings and lettering.
// Local x along the front, z toward the road in the south-east; turned by RY into world axes.
import { createLeveled, addBox, ribbon } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, letters, flags, joints, rail, apron, turn, fin, GLASS } from './kit.mjs';

export const RY = .9934;
export const POLY = [[-19.5, -9.3], [19.5, -9.3], [19.5, 14.5], [-19.5, 14.5]];
export const COLL = [[-18.5, 18.5, -8.25, 8.25, 9.9], [-18.5, -13.9, -8.25, -3.6, 14.6]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .62, metal: .05 }, emissive: [1, .86, .62], seed: 8 }), { b, d } = L;
  const WH = 0xd4d1c8, RD = 0x98392f, GR = 0x8b8984, FR = 0xb9bfc0, GL = 0x546975, J = 0xaeaaa0;
  const Y = [.2, 5.2, 9], F = faces(-18.5, 18.5, -8.25, 8.25);
  // Engine bays: four folding red doors with window rows between grey piers.
  const s0 = 14.6, w = 5.5, e = F.f;
  for (let i = 0; i < 4; i++) { const p = s0 + i * w + .45, q = s0 + (i + 1) * w - .2 + (i === 3 ? -.05 : 0);
    e.quad(b, p, q, .06, 4.2, -.45, RD); for (const [s, k] of [[p, 1], [q, -1]]) b.pushQuad(0, e.p(s, .06, 0), e.p(s, 4.2, 0), e.p(s, 4.2, -.45), e.p(s, .06, -.45), tone(GR, .9), [k, 0, 0]); b.pushQuad(0, e.p(p, 4.2, 0), e.p(q, 4.2, 0), e.p(q, 4.2, -.45), e.p(p, 4.2, -.45), tone(GR, .7), [0, -1, 0]);
    const n = 4, W = (q - p) / n; for (let k = 0; k < n; k++) { for (const [a, t] of [[1.55, 2.35], [2.65, 3.45]]) e.quad(b, p + k * W + .16, p + (k + 1) * W - .16, a, t, -.43, i === 1 && t > 3 ? 0x9c977f : GL, i === 1 && t > 3 ? 2 : GLASS); if (k) e.quad(d, p + k * W - .02, p + k * W + .02, .06, 4.2, -.42, 0x6f2721); }
    for (const y of [.75, 1.4, 2.5, 3.6]) e.quad(d, p, q, y - .015, y + .015, -.425, 0x7d2c25); e.quad(d, p, q, .06, .2, -.42, 0x4d4a47); e.quad(b, p + .3, p + .9, 4.45, 4.95, .015, WH); for (let k = 0; k <= i; k++) e.quad(d, p + .4 + k * .11, p + .46 + k * .11, 4.55, 4.85, .03, 0x3b3f42); }
  for (let i = 0; i <= 4; i++) { const p = i ? s0 + i * w - .2 - (i === 4 ? .05 : 0) : s0, q = i === 4 ? 37 : s0 + i * w + .45; e.quad(b, p, q, -2.5, 4.2, 0, GR); if (i < 4) for (const y of [.35, .85]) e.quad(d, p, q, y, y + .25, .012, 0xc7a13c); else e.quad(d, p, q, .35, .85, .012, 0xc7a13c); }
  e.quad(b, s0, 37, 4.2, 5.2, 0, GR); e.quad(b, s0, 37, -2.5, .06, -.45, 0x86837b);
  // Upper floor over the bays: crew rooms behind a red band; the station name on the parapet.
  rows(L, e, s0, 37, [5.2, 9], { cols: 7, pier: 1, sill: 1, head: .75, wall: WH, frame: FR, glass: GL, lit: c => c === 1 || c === 2 }); fin(b, e, s0, 37, 5.05, 5.4, 0, .5, RD);
  // Offices: glass entry and a wide window under a flat canopy.
  rows(L, e, 0, s0, [5.2, 9], { cols: 4, pier: 1.1, sill: 1, head: .75, wall: WH, frame: FR, glass: GL, lit: c => c === 3 }); e.quad(b, 0, s0, -2.5, .2, .03, 0x7a766f);
  for (const [p, q, y0, y1] of [[0, .9, .2, 5.2], [5.3, 6.2, .2, 5.2], [13.6, s0, .2, 5.2], [.9, 5.3, .2, 1.1], [.9, 5.3, 3.6, 5.2], [6.2, 13.6, 3.6, 5.2]]) e.quad(b, p, q, y0, y1, 0, WH);
  curtain(L, e, .9, 5.3, 1.1, 3.6, { cols: 3, levels: [2.9], depth: .2, frame: FR, glass: GL, lit: () => true }); curtain(L, e, 6.2, 13.6, .2, 3.6, { cols: 5, levels: [2.6], depth: .25, frame: FR, glass: 0x5a6e78, lit: (c, r) => r === 0 && c !== 2 }); doors(L, e, 9.9, .2, { w: 1.4, h: 2.2, o: -.18 }); addBox(b, -13, -4.3, 3.75, 4.05, 8.25, 10.9, RD, 0, { bottom: true }); for (const x of [-12.7, -4.6]) addBox(b, x - .08, x + .08, .1, 3.75, 10.5, 10.66, 0x7e8588); addBox(b, -13, -4.3, -.6, .15, 8.25, 11, 0xa8a49a);
  // Back, ends and roof.
  rows(L, F.k, 0, 37, Y, { cols: 10, pier: 1.8, sill: 1.4, head: 1, wall: WH, frame: FR, glass: GL }); rows(L, F.l, 0, 16.5, Y, { cols: 4, pier: 1.9, sill: 1.3, head: .9, wall: WH, frame: FR, glass: GL }); rows(L, F.r, 0, 16.5, Y, { cols: 3, pier: 3, sill: 1.6, head: .9, wall: WH, frame: FR, glass: GL });
  for (const k of ['k', 'l', 'r']) { F[k].quad(b, 0, F[k].len, -2.5, .22, .04, 0x7a766f); fin(b, F[k], 0, F[k].len, 5.05, 5.4, 0, .06, RD); joints(d, F[k], 0, F[k].len, [2.6, 7.2], [], J); }
  parapet(b, rect(-18.5, 18.5, -8.25, 8.25), 9, .9, WH); e.quad(b, 13.2, 37, 9.9, 10.6, .02, RD); addBox(b, -5.3, 18.5, 9.9, 10.6, 7.95, 8.25, RD);
  fin(b, e, 14.8, 36.8, 8.55, 10.35, 0, .12, 0xdad7ce); letters(b, e, '청하119안전센터', 16.3, 8.8, 1.28, .16, RD, { weight: .13, gap: 1.72 });
  // Training and hose tower at the back corner with open landings.
  const T = faces(-18.54, -13.9, -8.29, -3.6); for (const k in T) { T[k].quad(b, 0, T[k].len, 9, 14.6, 0, tone(WH, .97)); T[k].quad(b, 0, T[k].len, 13.9, 14.3, .02, RD); if (k === 'f' || k === 'l') T[k].quad(b, 1.4, 3.2, 10.4, 12.6, .02, 0x3f4a50); for (const y of [11.4]) if (k === 'f') { addBox(d, -17.3, -15.1, 10.2, 10.35, -3.6, -2.6, 0x8b9091, 0, { bottom: true }); rail(d, [[-17.3, -3.6], [-17.3, -2.6], [-15.1, -2.6], [-15.1, -3.6]], 10.3); } } parapet(b, rect(-18.54, -13.9, -8.29, -3.6), 14.6, .5, tone(WH, .97));
  ribbon(d, [[-13.8, 9, -4.6], [-13.8, 14.8, -4.6]], .06, 0x8b9091, { across: [0, 0, 1] }); ribbon(d, [[-13.8, 9, -5.1], [-13.8, 14.8, -5.1]], .06, 0x8b9091, { across: [0, 0, 1] }); for (let i = 0; i < 12; i++) ribbon(d, [[-13.8, 9.3 + i * .45, -5.1], [-13.8, 9.3 + i * .45, -4.6]], .04, 0x8b9091);
  solid(b, 8, 13, -7, -2.5, 9, 11.6, WH); plant(L, 2, -4, 9, 3.4, 2, 1.5); units(d, [[-8, -5], [-6.6, -5], [-5.2, -5], [15.4, -2], [15.4, -.6]], 9); units(d, [[-10, -8.8], [-8.7, -8.8], [4, -8.8]], .1); for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[-16.2, 14.6, -6], [-16.2, 21, -6]], .16, 0xaab0b1, { across: a }); for (const y of [17.5, 19, 20.4]) ribbon(d, [[-17, y, -6], [-15.4, y, -6]], .06, 0xaab0b1);
  for (const s of [.3, 12.4, 24.6, 36.7]) ribbon(d, [F.k.p(s, .3, .1), F.k.p(s, 9, .1)], .12, 0x8d9190, { across: [1, 0, 0] }); doors(L, F.k, 22, .2, { w: 1.6, h: 2, o: .06 });
  // Drive-out apron with yellow lines, siren lamp and flags.
  apron(b, -3.9, 18.6, 8.25, 14, .06, 0x96938b); for (let i = 0; i <= 4; i++) { const x = -3.9 + .22 + i * 5.5; b.pushQuad(0, [x - .07, .075, 8.3], [x + .07, .075, 8.3], [x + .07, .075, 13.9], [x - .07, .075, 13.9], 0xc7a13c, [0, 1, 0]); }
  addBox(b, 17.6, 18, 5.6, 6, 8.3, 8.7, 0xb0483a, 2); flags(L, -15.7, 12.4, 0, { h: 8, gap: 1.7 });
  return turn(L, RY);
}

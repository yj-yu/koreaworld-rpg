// Former Seongsil Bible School on Sorokdo (1957): a low timber school with dark weathered boards and long bands of white sashes. In the
// middle a rendered porch under a heavy concrete hood shaped like a gable, with a small cross on its peak.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-seongsil-bible-school.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { cross } from '../churches-east/parts-roofs.mjs';
import { board, shrub } from '../churches-east/parts-yard.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { COVER, gable, pent } from '../modern-east/parts-roofs.mjs';
import { publish, range } from '../stations/parts-site.mjs';
import { boarded, boardedGable, sashBand } from './parts-boards.mjs';
import { body, door, win } from './parts-fabric.mjs';

const k = new Kit({ seed: 1957, rough: .93 }), { PI } = Math;
const X = 15.4, ZF = 2.05, ZB = -5.2, Z = (ZF - ZB) / 2, ZM = (ZF + ZB) / 2, EAVE = 3.25, PITCH = .43, FOOT = .32, PW = 2.15, PZ = 5.3;
const DARK = '#3b3430', CON = '#aaa79d', WHITE = '#d9dbd4', RENDER = '#cfd3cd', RUST = { ...COVER.tin, lo: '#6d3527', hi: '#8a4a37', ridge: '#5d2f24', edge: '#4a2a21' };
const m = k.at(0, ZM), f = m.at(0, Z), b = m.at(0, -Z, PI), top = EAVE + Z * PITCH;

// ---- walls: concrete foot with vents, boards, bands of sashes -----------------------------------------------------------------------------------------
k.box(-X, X, FOOT, EAVE, ZB, ZF, DARK, { skip: 'bt', amt: .02 }); k.box(-X - .07, X + .07, -3, FOOT, ZB - .07, ZF + .07, CON, { amt: .04 });
const band = { frosted: (i, c, r) => r > 1 && (i * 5 + c * 3) % 7 > 1, gone: (i, c, r) => (i * 11 + c * 7 + r * 5) % 23 === 3 };
for (const s of [-1, 1]) { // eight sashes on each side of the porch
  const [a, c] = s < 0 ? [-X, -PW] : [PW, X], w0 = s < 0 ? -14.75 : 2.95, w1 = w0 + 11.8;
  boarded(f, a, c, FOOT, 1); boarded(f, a, w0 - .1, 1, EAVE - .1); boarded(f, w1 + .1, c, 1, EAVE - .1); boarded(f, w0 - .1, w1 + .1, 2.95, EAVE - .1, { h: .2 }); sashBand(f, w0, w1, 1.05, 2.85, 8, band);
  range(4, i => f.poly([[a + 1.6 + i * 3.2, .06, .075], [a + 1.95 + i * 3.2, .06, .075], [a + 1.95 + i * 3.2, .24, .075], [a + 1.6 + i * 3.2, .24, .075]], '#2a2826'));
}
// The corridor side at the back: the same boards with shorter bands and a door in the middle.
boarded(b, -X, X, FOOT, 1.2, { step: 1.2 }); boarded(b, -X, X, 2.8, EAVE - .1, { step: 1.2, h: .2 });
for (const [p, q] of [[-X, -13.6], [-4.4, -1], [1, 4.4], [13.6, X]]) boarded(b, p, q, 1.2, 2.8, { step: 1.2 });
for (const s of [-1, 1]) sashBand(b, s < 0 ? -13.5 : 4.5, s < 0 ? -4.5 : 13.5, 1.25, 2.72, 6, { ...band, head: .34 });
boarded(b, -1, 1, 1.2, 2.8); b.poly([[-.6, FOOT, .07], [.6, FOOT, .07], [.6, 2.4, .07], [-.6, 2.4, .07]], '#4f473f'); b.box(-.68, .68, 2.4, 2.5, 0, .1, WHITE, { skip: 'n' });
for (const s of [-1, 1]) {
  const e = m.at(s * X, 0, s * PI / 2);
  e.poly([[-Z, EAVE, 0], [Z, EAVE, 0], [0, top, 0]], DARK); boardedGable(e, Z, EAVE, top); boarded(e, -Z, Z, FOOT, EAVE); sash(e.at(0, .035), 0, 3.72, .95, .72, { cols: 3, rows: 2, hex: WHITE, rail: 0, border: .06, depth: .07 });
  if (s > 0) continue;
  // Way in at the end of the corridor, under a rusty sheet on a post.
  const d = e.at(1.05 - Z, .06); d.poly([[-.75, FOOT, .01], [.75, FOOT, .01], [.75, 2.35, .01], [-.75, 2.35, .01]], '#c4c7c0'); d.poly([[-.5, FOOT, .02], [.5, FOOT, .02], [.5, 2.15, .02], [-.5, 2.15, .02]], '#262321');
  pent(d, -1.1, 1.1, 2.4, 2.85, 1.5, { cover: RUST }); for (const x of [-.98, .98]) d.box(x - .05, x + .05, -1, 2.45, 1.3, 1.4, '#7c8a80', { skip: 'b' }); d.box(-1, 1, -1, .2, 0, 1.6, CON);
}
// ---- roof: grey corrugated sheets ----------------------------------------------------------------------------------------------------------------------
gable(m, { X, Z, top: EAVE, pitch: PITCH, over: .55, end: .5, board: '#7d6a5c', cover: { step: .26, rows: 4, round: .5, lo: '#6b6d6c', hi: '#8d8f8d', ridge: '#7a7c7b', under: '#5d5249', edge: '#6a4034', rw: .34, rh: .1 } });

// ---- porch: rendered walls stained under the hood, sliding door out of the middle, bronze plate ------------------------------------------------------------
{
  const H = 3.15, F = body(k, [-PW, PW], [ZF, PZ], [-3, H], RENDER, { holes: { s: [door(-.05, .18, 1.75, 2.42, null)], w: [win(.2, 1.45, .55, .85, { tw: 0, frame: WHITE, nv: 1, nh: 2, sillHex: CON })], e: [win(-.2, 1.45, .55, .85, { tw: 0, frame: WHITE, nv: 1, nh: 2, sillHex: CON })] }, glow: 0, skip: 'n', t: .2 }), g = F.s;
  for (const s of 'sew') { const w = F[s].half; range(9, i => { const a = -w + 2 * w * i / 9, d = .35 + .45 * k.rng(), c = F[s].v(RENDER, .02); F[s].poly([[a, H - d - .3, .008], [a + 2 * w / 9, H - d - .2, .008], [a + 2 * w / 9, H, .008], [a, H, .008]], [c, c, c.map(x => x * .5), c.map(x => x * .5)]); }); F[s].box(-w, w, -3, .16, 0, .04, CON, { skip: 'nb' }); }
  const d = g.at(0, -.16); d.poly([[-.93, .18, 0], [.83, .18, 0], [.83, 2.6, 0], [-.93, 2.6, 0]], '#39302a'); d.poly([[-.93, 2.2, .02], [.83, 2.2, .02], [.83, 2.6, .02], [-.93, 2.6, .02]], '#4d5a5c', 1);
  for (const [a, c, y0, y1] of [[-.93, .83, 2.12, 2.2], [-.93, .83, 2.55, 2.6], [-.08, -.02, 2.2, 2.6], [-.93, -.86, .18, 2.6], [.77, .83, .18, 2.6], [-.02, .05, .18, 2.12], [.05, .77, .18, .95], [.05, .77, 2.02, 2.12], [.7, .77, .95, 2.02]]) d.box(a, c, y0, y1, 0, .05, '#c9ccc8', { skip: 'n' });
  d.poly([[.05, .95, .02], [.7, .95, .02], [.7, 2.02, .02], [.05, 2.02, .02]], '#5a6668', 1); g.box(1.3, 1.58, 1.62, 1.9, 0, .03, '#5a4a35', { skip: 'n' });
  // The hood: a slab whose front edge rises to a low peak, with a sunk line along its foot.
  const O = PW + .42, z1 = PZ + .5, z0 = ZF - .2, y = H, e = .42, r = .98, P = [[-O, y], [O, y], [O, y + e], [0, y + r], [-O, y + e]], c = k.v('#8f8d84', .02), wet = c.map(v => v * .5);
  k.poly(P.map(([u, v]) => [u, v, z1]), [c, c, wet, wet, wet]); k.poly([[-O, y, z0], [O, y, z0], [O, y, z1], [-O, y, z1]], '#a19f96');
  for (const s of [-1, 1]) { const A = [[s * O, y, z1], [s * O, y, z0], [s * O, y + e, z0], [s * O, y + e, z1]], T = [[s * O, y + e, z1], [s * O, y + e, z0], [0, y + r, z0], [0, y + r, z1]]; k.poly(s > 0 ? A : A.reverse(), [c, c, wet, wet]); k.poly(s > 0 ? T : T.reverse(), '#77756d'); }
  k.box(-O, O, y + .08, y + .12, z1, z1 + .03, '#b5b3a9', { skip: 'n' }); k.poly([[O, y, z0], [-O, y, z0], [-O, y + e, z0], [0, y + r, z0], [O, y + e, z0]], c);
  cross(k, 0, z1 - .35, y + r - .06, .8, '#8b897f', { t: .055, arm: .25, at: .62 });
  k.box(-1.3, 1.2, -1, .18, PZ, PZ + .42, CON);
}
// ---- small yard: a concrete strip before the front, bushes, a board --------------------------------------------------
k.box(-X, X, -2, .02, ZF + .07, PZ - .4, '#9b988f', { skip: 'b' });
for (const [x, z, r] of [[-15.8, -6.4, .8], [-9, -6.6, .6], [7.5, -6.7, .7], [15.9, -5.9, .8]]) shrub(k, x, z, .3, r, { seed: 5 + Math.round(x), hex: '#4b6638' });
board(k, 4.6, 5.6, 0, .15);

await publish(k, {
  id: 'goheung-sorokdo-seongsil-bible-school', name: '고흥 소록도 구 성실중고등성경학교 교사', en: 'Former Seongsil Bible School, Sorokdo, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.510137, lon: 127.119075, ry: 1.865, town: false,
  yard: { level: 16.1, outline: [[-16, -6], [16, -6], [16, 6], [-16, 6]], edge: 1.5, reach: 9 },
  footprint: [[-17.2, -6], [16, -6], [16, 6], [-17.2, 6]],
  coll: [[-X, X, ZB, ZF, 4.6], [-PW, PW, ZF, PZ, 3.8], [-1.3, 1.2, PZ, PZ + .42, .18], [-X, X, ZF, PZ - .4, .02], [-X - 1.6, -X, ZB, ZB + 2.1, .2]],
  code: '79/0000740000000/36',
  documented: 'school of 1957, set up by the Presbyterian congregations of the island to train church workers from among the residents; one storey, 224.8 m2, classrooms in front, corridor behind, timber boards outside, a porch in the middle whose canopy is shaped like a gable and carries a small cross. The bands of white sashes with frosted and missing panes, the stained hood, the gable window and the rusty sheet over the side door follow the official photographs.',
  estimated: 'the mapped outline of 31 by 10.5 m gives length, heading and, less the porch, a depth that agrees with the recorded area. That the front looks east to the road follows from the wooded slope behind it. Heights, the back and the right end are assumed.',
});

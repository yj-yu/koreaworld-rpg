// Rainbow gate and old guard house of Pusan National University by Kim Jung-up: a slender white arch over the campus road whose
// feet open for the pavements, and a little ship-like house with a curved band of windows that seems to float over boulders.
import { addBox, addPolyFrustum, bar, jitter, mulberry32, panel, shade } from '../../../lib/honam-kit.mjs';
import { flat, letters } from '../../../lib/modern-kit.mjs';
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { plaque } from '../modern-west/parts-yard.mjs';
import { placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded } from '../schools-west/parts-walls.mjs';
import { WHITE, between } from './parts-modern.mjs';
import { bamboo } from './parts-trees.mjs';

const { PI, abs, cos, sin } = Math, b = start(1957), CEMENT = 0x96938a, FRAME = 0x9ba1a2;

// ---- arch: outer and inner curve part towards the feet, where a round headed passage cuts through each of them ----
{
  const D = .42, foot = -4, N = 44, ground = [.45, -.55], half = [[11.6, 13.4], [8.5, 12.72]];
  const curve = ([a, h]) => Array.from({ length: N + 1 }, (_, i) => { const t = PI * (1 - i / N); return [a * cos(t), h * sin(t)]; });
  const pass = s => { const c = 10.02, r = .66, y = ground[s < 0 ? 0 : 1] + 2; return [[c - r, foot], ...Array.from({ length: 9 }, (_, i) => { const t = PI * (1 - i / 8); return [c + r * cos(t), y + r * sin(t)]; }), [c + r, foot]].map(([u, v]) => [s * u, v]); };
  const out = curve(half[0]), inn = curve(half[1]), P = [[-11.6, foot], ...out, [11.6, foot], ...pass(1).reverse(), [8.5, foot], ...[...inn].reverse(), [-8.5, foot], ...pass(-1)];
  const f = (u, y, d) => [u, y, d], r = (u, y, d) => [-u, y, -d], C = [...P].reverse();
  face(b, f, C, D, WHITE); face(b, r, P.map(([u, y]) => [-u, y]), D, WHITE);
  C.forEach((p, i) => { const q = C[(i + 1) % C.length]; if (abs(p[1] - foot) + abs(q[1] - foot) > .01) b.pushQuad(0, f(...p, -D), f(...q, -D), f(...q, D), f(...p, D), shade(WHITE, q[1] > 11 && abs(p[0]) > .1 && p[1] < q[1] ? .98 : .92)); });
  for (const s of [-1, 1]) addBox(b, s * 10.05 - 1.75, s * 10.05 + 1.75, foot, ground[s < 0 ? 0 : 1] - .02, -.75, .75, CEMENT);
  addBox(b, -.16, .16, 12.35, 12.72, -.16, .16, 0x565b5e, 0, { bottom: true }); // small signal box hung from the crown
}

// ---- guard house, west of the arch. Its nose with the band of windows looks down the road (+z), the door lies towards the arch ----
const G = 1, LOW = G + .55, HIGH = G + 4.1, wall = { hex: WHITE, row: 9, run: 40, amount: .012 };
const nose = Array.from({ length: 8 }, (_, i) => { const a = PI * (1.06 - .62 * i / 7); return [-17.4 + 2.75 * cos(a), .35 + 3.15 * sin(a)]; });
const plan = [[-19.9, -7.2], ...nose, [-13.5, 2.9], [-13.5, -.2], [-14.75, -.2], [-14.75, -2.7], [-14.75, -9.2], [-18.4, -9.2]];
const edge = i => between(plan[i], plan[(i + 1) % plan.length]);
for (let i = 0; i < plan.length; i++) {
  const { f, L } = edge(i), onNose = i >= 1 && i <= 7;
  if (onNose) { // sill wall, band of two rows of panes in deep frames, lintel wall
    const y0 = LOW + 1.05, y1 = LOW + 2.55, m = y0 + .52; panel(b, f, 0, L, LOW, y0, 0, WHITE); panel(b, f, 0, L, y1, HIGH, 0, WHITE);
    const q = (c, ...P) => b.pushQuad(0, ...P.map(p => f(...p)), c); q(shade(WHITE, 1.02), [0, y0, 0], [L, y0, 0], [L, y0, -.22], [0, y0, -.22]); q(shade(WHITE, .7), [0, y1, -.22], [L, y1, -.22], [L, y1, 0], [0, y1, 0]);
    panel(b, f, .05, L - .05, m, y1, -.2, 0x4f6a68, i % 3 ? 2 : 1); panel(b, f, .05, L - .05, y0, m, -.2, 0x3f5456, 1);
    for (const u of [.05, L - .05]) bar(b, f, u - .05, u + .05, y0, y1, -.22, -.1, FRAME); for (const y of [y0 + .04, m, y1 - .04]) bar(b, f, 0, L, y - .04, y + .04, -.22, -.12, FRAME);
    if (i > 2 && i < 7) { const o = .34, P = (u, y, d) => f(u, y, d), v = [P(.14, y0 + .1, o), P(L - .14, y0 + .1, o), P(L - .14, m - .06, -.08), P(.14, m - .06, -.08)]; b.pushQuad(1, ...v, 0x86a09c); b.pushQuad(0, ...[...v].reverse(), 0x5b6c6b); for (const [a, c] of [[v[0], v[1]], [v[3], v[2]]]) b.pushQuad(0, a, c, c.map((x, j) => x + (j === 1 ? .06 : 0)), a.map((x, j) => x + (j === 1 ? .06 : 0)), FRAME); }
    continue;
  }
  const hole = i === 8 ? [{ u: L * .52, y: LOW + 1, w: 1.15, h: 1.3, cols: 1, rows: 1, frame: FRAME, depth: .16, lit: 0 }] : i === 11 ? [{ u: L * .52, y: LOW, w: 1.15, h: 2.35, kind: 'door', leaves: 1, glass: .8, hex: 0x3b5548, lit: 1, depth: .12 }]
    : i === 9 ? [{ u: 1.5, y: LOW + 1.1, w: .6, h: 1.1, cols: 1, rows: 1, frame: FRAME, depth: .14, lit: .5 }] : i === plan.length - 1 ? [-1.1, 1.1].map(u => ({ u: L / 2 + u, y: LOW + 1.5, w: 1.2, h: .8, cols: 2, rows: 1, frame: FRAME, depth: .14 })) : [];
  banded(b, f, 0, L, LOW, HIGH, hole, wall);
}
// Hull below, planted roof behind a thin parapet, the dark foot far under the rim and the boulders that carry the nose.
flat(b, plan, LOW, shade(WHITE, .62), { up: false }); flat(b, plan, HIGH - .28, 0x7b6650);
plan.forEach((p, i) => { const { f, L } = edge(i); panel(b, (u, y, d) => f(L - u, y, -d), 0, L, HIGH - .28, HIGH, .16, shade(WHITE, .85)); b.pushQuad(0, f(0, HIGH, 0), f(L, HIGH, 0), f(L, HIGH, -.16), f(0, HIGH, -.16), WHITE); });
for (const [x, z] of [[-18.3, -5], [-16.6, -6.2], [-17.8, -1], [-16, .6], [-15.6, -4]]) addPolyFrustum(b, { cx: x, cz: z, y0: HIGH - .3, y1: HIGH + .16, r0: .75, r1: .3, sides: 6, hex: jitter(b, 0x6d8045, .15) });
addBox(b, -18.9, -14.95, -3, LOW, -9, -2.2, 0x6d6a63); addBox(b, -18.2, -15, -3, LOW, -2.2, 1.2, 0x55524c);
const rnd = mulberry32(12); for (const [x, z, r] of [[-18.9, 1.4, .5], [-17.9, 2.5, .62], [-16.9, 2.7, .55], [-15.9, 2.6, .6], [-14.7, 2.1, .5], [-14.2, .9, .45], [-19.2, -.4, .5], [-17.3, 3, .36]])
  addPolyFrustum(b, { cx: x, cz: z, y0: -1, y1: LOW + .02 - rnd() * .05, r0: r * 1.15, r1: r * .62, sides: 6, hex: jitter(b, 0x8d7f6b, .15), rotation: rnd() * 3 });
// Door in the notch: a thin slab reaches out over two broad steps.
{
  const { f } = edge(11); addBox(b, -14.78, -12.6, LOW + 2.62, LOW + 2.8, -3.1, -.18, WHITE, 0, { bottom: true });
  addBox(b, -14.75, -13.3, -3, LOW - .02, -2.75, -.25, 0x9b958a); addBox(b, -13.3, -12.8, -3, LOW - .27, -2.95, -.25, 0x908a80);
  panel(b, f, 2.05, 2.35, LOW + 1.5, LOW + 1.9, .02, 0xb53a35); addBox(b, -14, -13.8, LOW + 2.52, LOW + 2.62, -1.6, -1.4, 0xf2ead0, 2, { bottom: true });
  // The present use of the house, set on the long wall towards the road.
  letters(b, '부산대학교', { x: -14.75, y: LOW + 2.62, z: -5, h: .3, hex: '#3d5583', dir: [0, -1], depth: .04 }); letters(b, '종합상황실', { x: -14.75, y: LOW + 1.95, z: -5.6, h: .5, hex: '#33373a', dir: [0, -1], depth: .05 });
}

// Bamboo and pines close in on the house, as along the whole road.
const culms = mulberry32(5), thicket = (n, x0, x1, z0, z1) => Array.from({ length: n }, () => [x0 + (x1 - x0) * culms(), z0 + (z1 - z0) * culms(), 5.5 + culms() * 3]);
bamboo(b, thicket(15, -22.6, -20.8, -10, 2), { seed: 3, y: 1.2 }); bamboo(b, thicket(9, -19, -13.5, -13, -10.4), { seed: 4, y: .9 }); bamboo(b, thicket(16, 13.4, 16.6, -9, 7), { seed: 8, y: -.8, hex: 0x86a34c });
addKoreanPine(b, { x: -21.5, z: 5.5, scale: 1.15, y: 1, seed: 2 }); addKoreanPine(b, { x: 15, z: 10, scale: 1.2, y: -.9, seed: 4 });
plaque(b, -12.4, 3.6, .7);

await publish(b, {
  id: 'busan-pnu-rainbow-gate', record: '79-0006420000000-21', name: '부산대학교 무지개문 및 구 수위실', en: 'Rainbow Gate and Old Guard House of Pusan National University', gu: '부산 금정구', enGu: 'Geumjeong-gu, Busan',
  ...placeAt([35.230433, 129.082341], 0, [0, 0]), ry: -.315,
  footprint: [[-20.5, -10], [-12, -10], [-12, -1.2], [12.2, -1.2], [12.2, 1.2], [-12, 1.2], [-12, 4.2], [-20.5, 4.2]],
  coll: [{ pts: plan.filter((_, i) => ![2, 4, 6, 10, 11, 12].includes(i)), h: HIGH }, [-11.6, -10.7, -.45, .45, 6], [-9.3, -8.4, -.45, .45, 6], [10.7, 11.6, -.45, .45, 6], [8.4, 9.3, -.45, .45, 6]],
  documented: 'Rainbow gate (Hongmun, 22 m2), an arch that stands for harmony and mercy, and the old guard house (51 m2) lifted off the ground with large front windows, both by the architect Kim Jung-up.',
  estimated: 'proportions (read off the photographs), height and span of the arch, plan of the house, and the exact spot and heading: neither the gate nor the campus road below it is on the map, so the gate stands on the official point, square to the free lane between the mapped buildings. The company name beside the lettering on the wall is left out.',
});

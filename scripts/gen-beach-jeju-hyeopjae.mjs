// Hyeopjae beach, Hallim-eup, Jeju: the long single-storey beach building on its
// mapped 43.5 x 23 m outline behind the dune, with a basalt terrace, steps down
// to the shell sand and a lookout towards Biyangdo. The use of the rooms, the
// cladding, the openings, the tower and all heights are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2497), id = 'beach-jeju-hyeopjae';
const G = 4, F = G + .7, U = 21.7, V = 11.5, H = F + 3.7;      // pivot ground, floor and terrace, half plan, roof deck
const basalt = 0x57585a, pale = 0x7b7b79, plaster = 0xc3beb0, timber = 0x7f6b55, dark = 0x3b4347, steel = 0x838c8f, sea = 0x3f7480, conc = 0xa29f97, shell = 0xb9ae96;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Uneven basalt blocks with dark open joints, as in the island's field walls.
const rubble = (f, u0, u1, y0, y1, { d = .05, h = .34, w = .62, hex = basalt } = {}) => { panel(b, f, u0, u1, y0, y1, d - .03, 0x2f3032); const n = Math.max(1, Math.round((y1 - y0) / h)), c = (y1 - y0) / n;
  for (let j = 0; j < n; j++) { let u = u0; while (u < u1 - .02) { let l = w * (.65 + b.rng() * .8); if (u1 - u - l < .25) l = u1 - u; const s = () => b.rng() * .05; addQuad(b, f(u + .01 + s(), y0 + j * c + .01 + s() * .6, d), f(u + l - .01 - s(), y0 + j * c + .01 + s() * .6, d), f(u + l - .01 - s(), y0 + (j + 1) * c - .01 - s() * .6, d + b.rng() * .02), f(u + .01 + s(), y0 + (j + 1) * c - .01 - s() * .6, d + b.rng() * .02), jitter(b, hex, .2)); u += l; } } };
const front = wallFrame('front', 8.5), back = wallFrame('back', V), left = wallFrame('left', U), right = wallFrame('right', U);

// Body behind an open colonnade. The ground falls at the west end and in front.
addBox(b, -U + .05, U - .05, 0, H, -V + .05, 8.48, shade(plaster, .8));
slab(-U, U, 0, F - .02, 8.4, 18, 0x3a3a3b);
for (const [f, a, c] of [[back, -U, U], [left, -V, 8.5], [right, -8.5, V]]) { panel(b, f, a, c, F, H, 0, plaster); rubble(f, a, c, f === left ? G - 1.3 : G - .1, F + 1.25, { w: .95, h: .45 }); bar(b, f, a, c, F + 1.25, F + 1.33, 0, .1, pale); }
for (const f of [back, left, right]) { const L = f === back ? 21 : 10.4; for (let u = -L + 1.6; u < L - 1; u += 3.15) { if (f === back && Math.abs(u) < 2.4) continue; bar(b, f, u - .8, u + .8, F + 2.1, F + 2.95, -.02, .05, dark); const on = b.rng() < .22; for (const s of BOTH) panel(b, f, u + s * .38 - .35, u + s * .38 + .35, F + 2.16, F + 2.89, .055, on ? 0xcfc9ac : jitter(b, 0x4b6673, .15), on ? GLOW : 0); bar(b, f, u - .9, u + .9, F + 2.02, F + 2.1, 0, .12, pale); } }
// Road side entrance with a name plate.
bar(b, back, -2.2, 2.2, F, F + 3.1, 0, .35, basalt); panel(b, back, -1.5, 1.5, F, F + 2.3, .36, 0x49606b); for (const u of [-1.5, 0, 1.44]) bar(b, back, u, u + .06, F, F + 2.3, .36, .4, steel); bar(b, back, -2.5, 2.5, F + 3.1, F + 3.25, 0, 1.3, conc); signText(b, back, '협재해수욕장', 0, F + 2.52, .42, { d: .38, hex: 0xd8d4c6 }); slab(-2.4, 2.4, 0, F - .2, -V - 1.2, -V, conc); slab(-2.4, 2.4, 0, F - .45, -V - 1.6, -V - 1.2, conc);

// Shop and service bays, every shutter down.
panel(b, front, -U, U, F, H, 0, plaster);
const bays = [['화장실', 'door'], ['탈의실', 'door'], ['샤워장', 'shut'], ['종합상황실', 'glass'], ['매점', 'shut'], ['튜브 대여', 'shut'], ['파라솔 대여', 'shut']], W = 2 * U / 7;
bays.forEach(([name, kind], i) => { const c = -U + (i + .5) * W;
  rubble(front, c - W / 2, c - W / 2 + .75, F, F + 2.75, { w: .5 }); if (i === 6) rubble(front, c + W / 2 - .6, c + W / 2, F, F + 2.75, { w: .5 });
  const a = c - W / 2 + .95, e = c + W / 2 - .3;
  if (kind === 'shut') { panel(b, front, a, e, F, F + 2.35, .02, 0x59646a); const tone = [0x98a1a2, 0x8fa0a0, 0xa39c8e][i % 3]; for (let y = 0; y < 13; y++) bar(b, front, a + .05, e - .05, F + .02 + y * .178, F + .175 + y * .178, .02, .05, jitter(b, tone, .04)); for (const u of [a, (a + e) / 2 - .04, e - .08]) bar(b, front, u, u + .08, F, F + 2.35, .02, .09, steel); }
  if (kind === 'glass') { bar(b, front, a, e, F, F + 2.35, 0, .05, dark); const w = (e - a) / 4; for (let k = 0; k < 4; k++) { panel(b, front, a + k * w + .05, a + (k + 1) * w - .05, F + (k === 1 ? .08 : .8), F + 2.28, .055, k === 1 ? 0xc9c7ad : jitter(b, 0x4b6b78, .12), k === 1 ? GLOW : 0); if (k !== 1) for (let j = 0; j < 5; j++) panel(b, front, a + k * w + .07, a + (k + 1) * w - .07, F + 1.72 + j * .11, F + 1.79 + j * .11, .065, 0xafae9f); } bar(b, front, a + w + .12, a + w + .16, F + .9, F + 1.4, .055, .11, steel); }
  if (kind === 'door') for (const s of BOTH) { const u = (a + e) / 2 + s * 1.15; bar(b, front, u - .56, u + .56, F, F + 2.2, 0, .06, dark); panel(b, front, u - .47, u + .47, F + .06, F + 2.1, .07, s < 0 ? 0x8f584b : 0x4b6779); signText(b, front, s < 0 ? '여' : '남', u, F + 1.45, .3, { d: .08, hex: 0xdcd8ca }); }
  bar(b, front, a, e, F + 2.42, F + 2.98, 0, .14, i % 2 ? sea : 0x4d5a5e); signText(b, front, name, (a + e) / 2, F + 2.52, .36, { d: .15, hex: 0xdfdbce });
});
// Colonnade: basalt piers, a deep slab edge and lamps under it.
for (let i = 0; i <= 7; i++) { const x = Math.max(-U + .4, Math.min(U - .4, -U + i * W)); addBox(b, x - .36, x + .36, F, H - .3, V - .86, V - .14, 0x323335); for (const [side, d] of [['front', .37], ['left', .37], ['right', .37], ['back', .37]]) rubble(wallFrame(side, d, x, V - .5), -.36, .36, F, H - .3, { d: .015, w: .4, h: .38 }); slab(x - .42, x + .42, F, F + .12, V - .92, V - .08, pale); }
slab(-U - .3, U + .3, H - .3, H + .1, 8.3, V + .55, conc); for (let i = 0; i < 7; i++) slab(-U + (i + .5) * W - .6, -U + (i + .5) * W + .6, H - .35, H - .299, 9.7, 9.9, 0xe9dcb4, GLOW);
for (let x = -U; x < U; x += .7) panel(b, wallFrame('front', V + .55), x + .02, Math.min(U + .3, x + .68), H - .28, H + .08, .02, jitter(b, timber, .12));
// Roof: parapet, gravel, plant, tanks, skylights.
addQuad(b, [-U, H + .12, 8.4], [U, H + .12, 8.4], [U, H + .12, -V], [-U, H + .12, -V], 0x85847e); addQuad(b, [-U - .3, H + .11, V + .55], [U + .3, H + .11, V + .55], [U + .3, H + .11, 8.4], [-U - .3, H + .11, 8.4], 0x918f88);
for (const [x0, x1, z0, z1] of [[-U - .1, U + .1, -V - .1, -V + .18], [-U - .1, -U + .18, -V, 8.4], [U - .18, U + .1, -V, 8.4], [-U, U, 8.3, 8.55]]) slab(x0, x1, H - .1, H + .55, z0, z1, conc);
for (let i = 0; i < 4; i++) { const x = -15 + i * 3.2; slab(x - 1, x + 1, H + .12, H + .5, -3, -1, pale); slab(x - .9, x + .9, H + .5, H + .56, -2.9, -1.1, 0x5a7480); }
for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const x = 6 + i * 3.1, z = -8 + k * 3.6; addQuad(b, [x, H + .4, z + 1.1], [x + 2.9, H + .4, z + 1.1], [x + 2.9, H + 1.15, z - .6], [x, H + 1.15, z - .6], jitter(b, 0x2f4051, .08)); addQuad(b, [x + 2.9, H + .4, z + 1.08], [x, H + .4, z + 1.08], [x, H + 1.13, z - .62], [x + 2.9, H + 1.13, z - .62], 0x858a8b); for (const u of [.4, 2.4]) addStrut(b, [x + u, H + .1, z - .5], [x + u, H + 1.1, z - .55], .03, steel); }
for (const x of [-18.6, -16.4]) { addPolyFrustum(b, { cx: x, cz: -8.4, y0: H + .1, y1: H + 1.7, r0: .95, r1: .9, sides: 12, hex: 0x7f8f93 }); addPolyFrustum(b, { cx: x, cz: -8.4, y0: H + 1.7, y1: H + 1.95, r0: .9, r1: .3, sides: 12, hex: 0x73858a }); }
for (const x of [-12, -9.8, -7.6]) { slab(x - .5, x + .5, H + .2, H + 1.05, -9.6, -9.1, 0xb2b3ad); addPolyFrustum(b, { cx: x, cz: -9.08, y0: H + .3, y1: H + .31, r0: .02, r1: .02, sides: 4, hex: dark }); panel(b, wallFrame('front', -9.09), x - .36, x + .36, H + .3, H + .95, .01, 0x596164); }
// Name board standing on the slab edge above the situation room.
{ const c = 0, f = wallFrame('front', V + .4), k = wallFrame('back', -V - .4 + .24); for (const x of [-4.4, -1.5, 1.5, 4.4]) addStrut(b, [x, H + .1, V - .4], [x, H + 1.5, V + .28], .04, steel); bar(b, f, -5, 5, H + .22, H + 1.72, -.22, 0, 0x3a5e68); panel(b, k, -5, 5, H + .22, H + 1.72, 0, 0x33474e); panel(b, f, -4.9, 4.9, H + .3, H + .36, .012, 0xcbc6b6); signText(b, f, '협재해수욕장', c, H + .5, 1.02, { d: .04, hex: 0xe4dfd0, gap: .28, w: .12 }); }

// Terrace over a battered basalt wall; the dune meets it left of centre.
paving(b, -U, U, 8.5, 18, F, { size: 1.55, hex: 0x8b8983, bed: false });
const face = wallFrame('front', 18);
rubble(face, -U, 12, G - 1.4, F - .16, { w: 1, h: .46 }); rubble(face, 9, 12, 0, G - 1.4, { w: 1, h: .46 }); rubble(face, 18.4, U, 0, F - .16, { w: 1, h: .46 }); rubble(wallFrame('left', U), 8.5, 18, G - 2.2, F - .16, { w: 1, h: .46 }); rubble(wallFrame('right', U), -18, -8.5, 0, F - .16, { w: 1, h: .46 });
for (const [x0, x1, z0, z1] of [[-U - .08, -2, 17.55, 18.12], [2, 12, 17.55, 18.12], [18.4, U + .08, 17.55, 18.12], [-U - .08, -U + .5, 12, 17.55], [U - .5, U + .08, 12, 17.55]]) { slab(x0, x1, F, F + .42, z0, z1, 0x3a3b3c); for (const [f, a, c] of [[wallFrame('front', z1), x0, x1], [wallFrame('back', -z0), -x1, -x0], [wallFrame('left', -x0), z0, z1], [wallFrame('right', x1), -z1, -z0]]) rubble(f, a, c, F, F + .42, { d: .015, w: .7, h: .21 }); slab(x0 - .04, x1 + .04, F + .42, F + .52, z0 - .04, z1 + .04, pale); }
// Wide steps down to the sand, 22 risers with one landing.
{ let y = F, z = 18; for (let i = 0; i < 21; i++) { const d = i === 10 ? 1.3 : .3; y -= .172; slab(12.3, 18.1, 0, y, z, z + d, shade(conc, i % 2 ? 1.05 : .94)); z += d; } for (const x of [12.15, 18.25]) { for (let i = 0; i < 4; i++) { const z0 = 18 + i * 1.83; slab(x - .17, x + .17, 0, F + .1 - i * .9, z0, z0 + 1.83, 0x4a4b4d); rubble(wallFrame(x < 15 ? 'left' : 'right', .17, x, 0), x < 15 ? z0 : -z0 - 1.83, x < 15 ? z0 + 1.83 : -z0, .4, F + .1 - i * .9, { d: .015, w: .7, h: .4 }); slab(x - .22, x + .22, F + .1 - i * .9, F + .18 - i * .9, z0 - .03, z0 + 1.86, pale); } }
  handrail(b, [[15.2, F, 18], [15.2, F - 1.72, 20.9], [15.2, F - 1.72, 22], [15.2, F - 3.45, 25]], { h: .95, step: 1.6, rails: 2, hex: steel }); }

// Lookout tower: a round basalt drum with an open timber cabin on top.
{ const x = -17.4, z = 14.6, r = 1.75, y1 = F + 2.7; const n = 14;
  addPolyFrustum(b, { cx: x, cz: z, y0: F, y1, r0: r + .22, r1: r - .03, sides: n, hex: 0x343537 });
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * 6.2832, c = a + 6.2832 / n, R = t => r + .27 - .25 * (t / 7), p = (q, t, e) => [x + R(t) * Math.cos(q), F + t * .386 + e, z + R(t) * Math.sin(q)]; addQuad(b, p(c - .012, j, .014), p(a + .012, j, .014), p(a + .012, j + 1, -.014), p(c - .012, j + 1, -.014), jitter(b, basalt, .22)); }
  const f = wallFrame('back', r + .16, x, z); bar(b, f, -.55, .55, F, F + 2.1, -.2, .06, dark); panel(b, f, -.45, .45, F + .05, F + 2, .07, 0x6d5a45);
  addPolyFrustum(b, { cx: x, cz: z, y0: y1, y1: y1 + .22, r0: r + .55, r1: r + .6, sides: n, hex: pale, capBot: true });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + .2; addStrut(b, [x + 1.75 * Math.cos(a), y1 + .2, z + 1.75 * Math.sin(a)], [x + 1.75 * Math.cos(a), y1 + 2.7, z + 1.75 * Math.sin(a)], .08, timber); const c = (i + 1) / 7 * 6.2832 + .2; for (const h of [.35, .7, 1.05]) addStrut(b, [x + 1.75 * Math.cos(a), y1 + .2 + h, z + 1.75 * Math.sin(a)], [x + 1.75 * Math.cos(c), y1 + .2 + h, z + 1.75 * Math.sin(c)], h > 1 ? .05 : .025, h > 1 ? timber : steel); }
  addPolyFrustum(b, { cx: x, cz: z, y0: y1 + 2.7, y1: y1 + 2.86, r0: 2.35, r1: 2.38, sides: n, hex: timber, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: y1 + 2.86, y1: y1 + 3.75, r0: 2.4, r1: .12, sides: n, hex: 0x4d5c60, altHex: 0x56666a }); addPolyFrustum(b, { cx: x, cz: z, y0: y1 + 2.6, y1: y1 + 2.7, r0: .16, r1: .16, sides: 8, hex: 0xe9dcb4, bucket: GLOW, capBot: true }); }

// Open foot wash, benches, parasols stacked under netting, winter planting.
{ const x = 5.2, z = 15.2; slab(x - 1.7, x + 1.7, F, F + .08, z - 1.1, z + 1.1, 0x66675f); slab(x - .22, x + .22, F, F + 1.15, z - 1, z + 1, 0x3a3b3c); for (const s of ['left', 'right']) rubble(wallFrame(s, .22, x, z), -1, 1, F, F + 1.15, { d: .015, w: .5, h: .28 }); slab(x - .3, x + .3, F + 1.15, F + 1.24, z - 1.08, z + 1.08, pale); for (const s of BOTH) for (const v of [-.6, .1, .7]) { addStrut(b, [x + s * .23, F + .9, z + v], [x + s * .42, F + .84, z + v], .028, steel); } }
for (const x of [-10.5, -5.4, 9.6]) { for (const u of [-.8, .8]) slab(x + u - .15, x + u + .15, F, F + .4, 13.9, 14.4, basalt); for (let k = 0; k < 4; k++) slab(x - 1.15, x + 1.15, F + .4, F + .46, 13.86 + k * .15, 13.98 + k * .15, jitter(b, timber, .12)); }
for (const x of [13.4, 19.3]) for (let k = 0; k < 6; k++) { const y = F + .16 + Math.floor(k / 3) * .25, z = 9 + (k % 3) * .26; addStrut(b, [x - 1.2, y, z], [x + 1.2, y, z], .12, [0x91564a, 0xb8b09c, 0x4d7480][(k + (x > 15 ? 1 : 0)) % 3]); addStrut(b, [x + 1.2, y, z], [x + 1.6, y, z], .03, steel); }
for (const [x0, x1] of [[-14.6, -12.2], [-3.8, -2]]) for (let i = 0; i < 26; i++) { const x = x0 + b.rng() * (x1 - x0), z = 16.7 + b.rng() * .7, a = b.rng() * 3.14, h = .3 + b.rng() * .5, c = .09 * Math.cos(a), s = .09 * Math.sin(a), l = (b.rng() - .5) * .4, hex = jitter(b, i % 3 ? 0x647048 : 0x8d8156, .2); for (const m of BOTH) addTri(b, [x - m * c, F, z - m * s], [x + m * c, F, z + m * s], [x + l, F + h, z + l], hex); }

await finishModel(b, id, { fine: .8 });

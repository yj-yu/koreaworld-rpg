// Okcheon Catholic Church, 1955: white sprayed cement, bell tower in the middle of the front, three gabled porches, cross plan since 1991.
// Run: node scripts/regional-landmarks/heritage/churches-west/okcheon-catholic-church.mjs
import { createHeritageBuilder } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, prism, rect } from '../../../lib/modern-kit.mjs';
import { box, cornice, doorLeaves, downpipe, facing, hole, louvres, plane, skin, surround } from './parts-wall.mjs';
import { finial, gableRoof, slope, spire } from './parts-roof.mjs';
import { flight, shrub } from './parts-stone.mjs';

const b = createHeritageBuilder({ seed: 1955, emissive: [.8, .6, .32], matteOpts: { rough: .9, metal: 0 } });
const WALL = '#dcdcd3', TRIM = '#efede4', OLD = '#b9bbb4', FOOT = '#a9aaa3', GLASS = '#46525a', DARK = '#2c3a30', TILE = ['#82483f', '#7b443b', '#864c42', '#7f463d', '#4e2a25'], BROWN = '#4b3a34';
const F = .55, HW = 5.3, NF = 20.4, NB = -23.2, TZ = -10.8, TH = 5, TX = 14.3, EAVE = 6.1, RIDGE = 8.9;
const glass = { glass: GLASS, frame: '#ccd0cd', trim: TRIM };
const side = (x, z0, z1, s) => (s > 0 ? plane([x, z1], [x, z0]) : plane([-x, z0], [-x, z1]));
// Wall with a grey foot, its windows and white surrounds.
const plaster = (e, outline, holes, hex = WALL) => { skin(b, e, outline, holes, hex, { reveal: TRIM, trim: TRIM }); for (const h of holes) surround(b, e, h, .16, .06, TRIM); e.bar(b, 0, e.len, -4, F + .35, 0, .08, FOOT, { low: false }); };
const slim = (s, lit) => hole('round', s, F + 1.35, .72, 2.65, { ...glass, bars: [2, 5], lit });

// ---- nave: pairs of slim windows between flat piers, chimneys on every second pier ----------------------------------
for (const s of [-1, 1]) {
  const e = side(HW, TZ + TH, NF, s), n = 5, w = e.len / n, holes = [];
  for (let i = 0; i < n; i++) for (const k of [-.24, .24]) holes.push(slim((i + .5 + k) * w, (i * 3 + (k > 0)) % 4 === 1));
  plaster(e, box(0, e.len, -4, EAVE), holes);
  for (let i = 0; i <= n; i++) e.bar(b, Math.max(0, i * w - .24), Math.min(e.len, i * w + .24), 0, EAVE - .5, 0, .16, TRIM, { low: false });
  cornice(b, e, 0, e.len, [[EAVE - .62, EAVE - .4, .14], [EAVE - .4, EAVE - .12, .26]], TRIM, false);
  for (const i of [1, 3]) { // white chimney with a cap and two flues
    const [x, , z] = e.P(i * w, 0, 0), a = [x - s * .1, x + s * .42].sort((p, q) => p - q);
    prism(b, rect(a[0], a[1], z - .3, z + .3), 0, EAVE + 1.9, TRIM); prism(b, rect(a[0] - .08, a[1] + .08, z - .38, z + .38), EAVE + 1.62, EAVE + 1.78, TRIM, { bottom: true });
    prism(b, rect(a[0] + .12, a[1] - .12, z - .16, z + .16), EAVE + 1.9, EAVE + 2.05, '#5d5a55');
    downpipe(b, e, i * w + .5, .2, EAVE - .1, BROWN);
  }
  downpipe(b, e, s > 0 ? e.len - .4 : .4, .2, EAVE - .1, BROWN);
  const back = side(HW, NB, TZ - TH, s); plaster(back, box(0, back.len, -4, EAVE), [slim(back.len * .5, true)]);
  cornice(b, back, 0, back.len, [[EAVE - .4, EAVE - .12, .2]], TRIM, false);
}
const roof = { tones: TILE, edge: TRIM, soffit: '#b9b6ab', cap: '#6d3a32' };
const yr = gableRoof(b, { ...roof, hw: HW, from: NB, to: NF - .3, eave: EAVE, ridge: RIDGE, over: .42, ends: [.3, 0], rows: 9, cols: 14 });
const gable = (e, hw, y = RIDGE, k = .06) => [[0, -4], [e.len, -4], [e.len, EAVE - .1], [e.len / 2, y - k], [0, EAVE - .1]];
{ const e = plane([HW, NB], [-HW, NB]); plaster(e, gable(e, HW), [hole('eye', HW, 6.5, 1.3, 0, { ...glass, bars: [3, 3], lit: true })]); }

// ---- transept and altar end of 1991 -----------------------------------------------------------------------------------
for (const s of [-1, 1]) {
  for (const f of [-1, 1]) { // walls to the front and to the back
    const z = TZ + f * TH, e = f * s > 0 ? plane([f > 0 ? HW : TX, z], [f > 0 ? TX : HW, z]) : plane([f > 0 ? -TX : -HW, z], [f > 0 ? -HW : -TX, z]), L = e.len;
    const out = s * f > 0 === f > 0 ? L * .7 : L * .3, inn = L - out, front = f > 0;
    const holes = front ? [slim(inn - .45, false), slim(inn + .45, true), hole('round', out, F, 1.15, 2.3, { fill: DARK, sill: 0 })] : [slim(L * .3, true), slim(L * .7, false)];
    plaster(e, box(0, L, -4, EAVE), holes); cornice(b, e, 0, L, [[EAVE - .62, EAVE - .4, .14], [EAVE - .4, EAVE - .12, .24]], TRIM, false);
    if (front) { // gabled hood over the side door
      doorLeaves(b, e, out, F, 1.05, 1.75, -.18, '#3b4a3d', { cols: 2, rows: 3 });
      for (const k of [-1, 1]) { const A = e.P(out + k * 1.05, F + 2.65, 0), B = e.P(out, F + 3.35, 0), o = p => [p[0], p[1], p[2] + .5]; facing(b, [A, B, o(B), o(A)], TRIM, [k, 1, 0]); facing(b, [A, B, o(B), o(A)].map(p => [p[0], p[1] - .12, p[2]]), OLD, [-k, -1, 0]); facing(b, [o(A), o(B), o(B), o(A)].map((p, i) => [p[0], p[1] - (i > 1 ? .12 : 0), p[2]]), TRIM, [0, 0, 1]); }
      const m = e.P(out, 0, 0); flight(b, m[0], m[2], 1.7, F, 0, { n: 3 });
    }
  }
  const e = side(TX, TZ - TH, TZ + TH, s);
  plaster(e, gable(e), [slim(TH - 1.9), slim(TH + 1.9, true), hole('round', TH, F + 1.35, 1.05, 3.3, { ...glass, bars: [3, 5], lit: true }), hole('eye', TH, 6.75, 1.05, 0, { ...glass, bars: [3, 3] })]);
  for (const u of [.24, e.len - .24]) e.bar(b, u - .24, u + .24, 0, EAVE - .1, 0, .18, TRIM);
  for (const k of [-1, 1]) { const p = (u, y, o) => e.P(TH + k * u, y, o); facing(b, [p(5.1, EAVE - .35, .14), p(5.1, EAVE + .02, .14), p(0, RIDGE - .02, .14), p(0, RIDGE - .4, .14)], TRIM, e.n); }
  const a = s > 0 ? [HW - 1, TX] : [-TX, -HW + 1];
  gableRoof(b, { ...roof, axis: 'x', c: TZ, hw: TH, from: a[0], to: a[1], eave: EAVE, ridge: RIDGE, over: .42, ends: s > 0 ? [2.6, .28] : [.28, 2.6], rows: 9, cols: 4 });
}

// ---- front wall behind the tower, with round windows and corner blocks --------------------------------------------------
{
  const e = plane([-HW, NF], [HW, NF]), eyes = [-3.5, 3.5].map(x => hole('eye', HW + x, F + 5, .85, 0, { ...glass, bars: [2, 2], lit: x > 0 }));
  plaster(e, [[0, -4], [e.len, -4], [e.len, EAVE + .55], [HW, RIDGE + .55], [0, EAVE + .55]], eyes);
  for (const s of [-1, 1]) {
    const p = (d, y, z) => [s * d, y, z], y = d => yr(d) + .55;
    facing(b, [p(0, y(0), NF + .2), p(HW + .1, y(HW), NF + .2), p(HW + .1, y(HW), NF - .45), p(0, y(0), NF - .45)], TRIM, [0, 1, 0]);
    facing(b, [p(0, y(0), NF + .2), p(HW + .1, y(HW), NF + .2), p(HW + .1, y(HW) - .3, NF + .2), p(0, y(0) - .3, NF + .2)], TRIM, [0, 0, 1]);
    facing(b, [p(0, y(0), NF - .45), p(HW, y(HW), NF - .45), p(HW, yr(HW), NF - .45), p(0, yr(0), NF - .45)], OLD, [0, 0, -1]);
    const c = [s * (HW - .3), s * (HW + .25)].sort((q, r) => q - r); prism(b, rect(c[0], c[1], NF - .5, NF + .25), 0, EAVE + .75, TRIM); prism(b, rect(c[0] - .1, c[1] + .1, NF - .6, NF + .35), EAVE + .6, EAVE + .85, TRIM, { bottom: true });
  }
}
// ---- porches at both sides: arched doors under low gables, a round window in the flank ----------------------------------
const PZ = 23.3, PW = 6.05, TW = 2.15;
for (const s of [-1, 1]) {
  const a = s > 0 ? [TW, PW] : [-PW, -TW], m = (a[0] + a[1]) / 2, w = a[1] - a[0], e = plane([a[0], PZ], [a[1], PZ]), door = hole('round', w / 2, F, 1.3, 2.75, { fill: GLASS, frame: '#ccd0cd', bars: [1, 1], sill: 0 });
  plaster(e, [[0, -4], [w, -4], [w, 3.95], [w / 2, 4.95], [0, 3.95]], [door]);
  doorLeaves(b, e, w / 2, F, 1.24, 2.1, -.17, '#37483b', { cols: 2, rows: 3 });
  for (const u of [.2, w - .2]) e.bar(b, u - .2, u + .2, 0, 3.95, 0, .12, TRIM);
  for (const k of [-1, 1]) { // raised gable moulding with short returns
    const q = (u, y, o) => e.P(w / 2 + k * u, y, o), d = w / 2 + .14;
    facing(b, [q(d, 3.85, .2), q(d, 4.15, .2), q(0, 5.2, .2), q(0, 4.9, .2)], TRIM, e.n); facing(b, [q(d, 4.15, .2), q(0, 5.2, .2), q(0, 5.2, -.3), q(d, 4.15, -.3)], TRIM, [0, 1, 0]); facing(b, [q(d, 3.85, .2), q(0, 4.9, .2), q(0, 4.9, 0), q(d, 3.85, 0)], OLD, [0, -1, 0]);
  }
  const f = side(PW, NF, PZ, s); plaster(f, box(0, f.len, -4, 3.75), [hole('eye', f.len / 2, F + 1.95, .95, 0, { ...glass, bars: [3, 3] })], OLD);
  cornice(b, f, 0, f.len, [[3.45, 3.8, .14]], TRIM, false);
  // lean-to of tiles falling outwards from the tower
  const o = s * (PW + .35), i = s * TW, R = [[o, 3.8, PZ - .3], [o, 3.8, NF], [i, 4.85, NF], [i, 4.85, PZ - .3]]; slope(b, ...(s > 0 ? R : [R[1], R[0], R[3], R[2]]), TILE, { rows: 5, cols: 2 });
  shrub(b, m + s * 3.3, 0, 21.6, 1, 1.3, 7 + s, '#54713f');
}
// ---- tower ------------------------------------------------------------------------------------------------------------
{
  const z1 = 23.65, z0 = z1 - 2 * TW, c = z1 - TW, faces = [plane([-TW, z1], [TW, z1]), plane([TW, z1], [TW, z0]), plane([TW, z0], [-TW, z0]), plane([-TW, z0], [-TW, z1])];
  faces.forEach((e, i) => {
    const door = hole('round', TW, F, 1.95, 3.3, { fill: GLASS, frame: '#ccd0cd', bars: [1, 1], sill: 0, depth: .3 }), bells = [-.62, .62].map(k => hole('round', TW + k, 10.9, .68, 1.95, { fill: null, trim: TRIM }));
    skin(b, e, box(0, e.len, i ? (i === 2 ? RIDGE - 2 : -4) : -4, 13.7), i ? bells : [door, ...bells], WALL, { reveal: OLD });
    for (const h of bells) { louvres(b, e, h, '#54544f'); surround(b, e, h, .13, .05, TRIM); }
    for (const u of [.2, e.len - .2]) e.bar(b, u - .22, u + .22, i ? 5.4 : 0, 13.4, 0, .13, TRIM, { ends: true });
    cornice(b, e, 0, e.len, [[5.75, 5.95, .2], [10.05, 10.3, .18], [10.3, 10.42, .28], [13.35, 13.6, .18], [13.6, 13.95, .34]], TRIM);
    e.bar(b, 0, e.len, i ? 5.4 : -4, i ? 5.41 : F + .35, 0, .1, FOOT, { low: false });
    if (i) return;
    surround(b, e, door, .2, .1, TRIM); doorLeaves(b, e, TW, F, 1.85, 2.35, -.28, '#31423a', { cols: 4, rows: 3 });
    for (const k of [-1, 1]) { const q = (u, y, o) => e.P(TW + k * u, y, o); facing(b, [q(2.15, 4.25, .22), q(2.15, 4.5, .22), q(0, 5.65, .22), q(0, 5.4, .22)], TRIM, e.n); facing(b, [q(2.15, 4.5, .22), q(0, 5.65, .22), q(0, 5.65, 0), q(2.15, 4.5, 0)], TRIM, [0, 1, 0]); facing(b, [q(2.15, 4.25, .22), q(0, 5.4, .22), q(0, 5.4, 0), q(2.15, 4.25, 0)], OLD, [0, -1, 0]); }
    e.bar(b, TW + 1.3, TW + 1.62, 2.3, 2.62, 0, .05, '#6b6a62');
  });
  prism(b, rect(-TW - .34, TW + .34, z0 - .34, z1 + .34), 13.8, 13.95, TRIM);
  spire(b, 0, c, [[1.32, 13.95], [1.02, 15.2], [.52, 17.3], [.06, 19.1]], { tones: ['#6d5348', '#62493f', '#765b4e'], hip: '#4a372f', seams: 5 });
  finial(b, 0, 19.1, c, 1.35, '#8d9094');
}
// ---- forecourt steps along the whole front --------------------------------------------------------------------------
prism(b, rect(-6.9, 6.9, 20.2, 24.6), -4, F, '#b4b2a8'); flight(b, 0, 24.6, 13.8, F, -.2, { n: 5, tread: .36, hex: '#bdbbb1', deep: 3 });
prism(b, rect(-TX - .5, TX + .5, NB + 2, TZ + TH + .3), -4, .12, '#a5a299');
for (const s of [-1, 1]) for (const [z, r, h] of [[17.5, .9, 1.1], [14, 1.1, 1.5], [10.6, .8, .9], [6, 1, 1.2]]) shrub(b, s * (HW + 1.3), 0, z, r, h, z * 3 + s);

await finishSite(b, { id: 'okcheon-catholic-church', name: '옥천성당', en: 'Okcheon Catholic Church', gu: '옥천', enGu: 'Okcheon', lat: 36.304941, lon: 127.571108, ry: -1.0783, night: 1.1,
  footprint: [[-14.8, -16.3], [-6.3, -16.3], [-6.3, -23.9], [6.3, -23.9], [6.3, -16], [14.8, -16], [14.8, -5.4], [7, -5.4], [7, 24.6], [-7, 24.6], [-7, -5.4], [-14.8, -5.4]],
  coll: [[-HW, HW, NB, NF, 9], [-TX, TX, TZ - TH, TZ + TH, 9], [-PW, PW, NF, PZ, 5], [-TW, TW, PZ - 4, 23.65, 19]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0000070000000: rebuilt in 1955, transept and altar end added in 1991, cement brick with sprayed cement, gabled arched porches, tower in the middle, 749.3 m2. Plan and heading from the mapped outline. Forms and colours after the official photographs. Estimated: all heights, the number of window pairs, the back wall, the shrubs.' });

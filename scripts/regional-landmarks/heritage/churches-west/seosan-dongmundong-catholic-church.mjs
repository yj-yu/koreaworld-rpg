// Dongmun-dong Catholic Church, Seosan, 1937: one flat front that carries the bell tower, white walls over a grey ashlar base.
// Run: node scripts/regional-landmarks/heritage/churches-west/seosan-dongmundong-catholic-church.mjs
import { createHeritageBuilder } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, prism, rect } from '../../../lib/modern-kit.mjs';
import { box, cornice, doorLeaves, downpipe, facing, hole, louvres, plane, skin, surround } from './parts-wall.mjs';
import { finial, gableRoof, spire, ventilator } from './parts-roof.mjs';
import { ashlar, flight, lamp, shrub, statue, yard } from './parts-stone.mjs';

const b = createHeritageBuilder({ seed: 1937, emissive: [.8, .62, .36], matteOpts: { rough: .86, metal: 0 } });
const WHITE = '#e6e6e1', GREY = '#a3a29d', PALE = '#b3b2ac', JOINT = '#83827d', BLOCK = ['#9d9c97', '#a4a39e', '#989792'], DARK = '#2e2f30', GLASS = '#4f7f8d', ROOF = ['#4d4a49', '#494645', '#514e4c', '#2f2d2c'];
const F = .3, X = 6.95, ZF = 14.9, ZB = -14.9, BASE = 2.15, EAVE = 5.7, RIDGE = 9.5, TW = 2, TOP = 13;
const glass = { glass: GLASS, frame: '#ecece8', trim: PALE };

// White wall over ashlar: the base is faced block by block, a band divides the two.
function wall(e, outline, holes, eave) {
  skin(b, e, outline, holes, WHITE, { reveal: PALE, trim: PALE });
  const low = holes.filter(h => h.pts[0][1] < BASE).map(h => h.pts), cuts = low.map(p => [p[0][0] - .22, p[1][0] + .22]).sort((p, q) => p[0] - q[0]);
  let s = 0; for (const [a, c] of [...cuts, [e.len, 0]]) { if (a > s) { e.quad(b, s, a, -4, BASE, .03, JOINT); e.bar(b, s, a, BASE, BASE + .17, 0, .09, GREY); ashlar(b, e, box(s, a, 0, BASE), [], { row: .43, len: 1.05, o: .045, tones: BLOCK, wild: 0, gap: .035, clear: 0 }); } s = c; }
  for (const h of holes) surround(b, e, h, .2, .07, PALE);
  if (eave) { e.bar(b, 0, e.len, EAVE - .22, EAVE - .1, 0, .1, WHITE); for (let u = .3; u < e.len; u += .55) e.quad(b, u, u + .16, EAVE - .34, EAVE - .22, .06, PALE); }
}
const pier = (e, s, y1, w = .55, d = .16) => { for (let y = 0; y < y1 - .1; y += 1.15) e.bar(b, s - w / 2, s + w / 2, y ? y + .03 : -4, Math.min(y1, y + 1.15), 0, d, GREY, { low: false }); e.bar(b, s - w / 2 - .08, s + w / 2 + .08, -4, .5, 0, d + .08, GREY); };

// ---- long sides: ten arched windows with small casements below, one door, a pipe after every second window ------------
for (const s of [-1, 1]) {
  const e = s > 0 ? plane([X, ZF], [X, ZB]) : plane([-X, ZB], [-X, ZF]), n = 11, w = e.len / n, at = i => (s > 0 ? i + .5 : n - i - .5) * w, holes = [];
  for (let i = 0; i < n; i++) holes.push(i === 7 ? hole('round', at(i), F, 1.05, 2.6, { fill: DARK, sill: 0 }) : hole('round', at(i), BASE + .35, 1.02, 2.6, { ...glass, bars: [1, 1], lit: i % 3 === 1 }));
  wall(e, box(0, e.len, -4, EAVE), holes, true);
  for (let i = 0; i < n; i++) { // transom below the arch, two casements at the foot
    if (i === 7) { doorLeaves(b, e, at(i), F, .98, 2, -.17, '#4a3b33', { cols: 2, rows: 4 }); const m = e.P(at(i), 0, .05); flight(b, m[0], m[2], 1.6, F, 0, { n: 2, ry: s * Math.PI / 2, deep: 2 }); continue; }
    const y = BASE + .35, u = at(i); for (const [a, c] of [[.52, .6], [2.05, 2.13]]) e.quad(b, u - .5, u + .5, y + a, y + c, -.15, '#ecece8'); e.quad(b, u - .04, u + .04, y, y + .55, -.15, '#ecece8');
  }
  for (const i of [0, 2, 4, 6, 8, 10]) downpipe(b, e, at(i) + (s > 0 ? -1 : 1) * (i ? w / 2 : w * .42), .1, EAVE - .1, '#4b3d3a');
  for (const u of [.28, e.len - .28]) pier(e, u, EAVE);
}
const y = gableRoof(b, { hw: X, from: ZB, to: ZF - .35, eave: EAVE, ridge: RIDGE, over: .45, ends: [.3, 0], tones: ROOF, edge: '#4b3d3a', soffit: '#8c8b86', cap: '#3f3c3b', rows: 9, cols: 12 });
for (const s of [-1, 1]) for (const z of [-10.5, -4, 2.5, 9]) ventilator(b, s, 4.9, z, y, { w: 1.15, h: .85, hex: '#454241' });

// ---- front ------------------------------------------------------------------------------------------------------------
{
  const e = plane([-X, ZF], [X, ZF]), at = X, door = (k, w, h) => hole('round', at + k, F, w, h, { fill: DARK, sill: 0 }), eye = (k, yy, w, lit) => hole('eye', at + k, yy, w, 0, { ...glass, glass: '#6d7f88', bars: [3, 3], lit });
  const holes = [door(-4.35, 1.35, 2.75), door(0, 1.9, 3.5), door(4.35, 1.35, 2.75), eye(-4.35, 4.75, 1.05), eye(4.35, 4.75, 1.05, true), ...[-.62, .62].map(k => hole('round', at + k, 4.75, .72, 1.6, { ...glass, bars: [2, 3], lit: k > 0 }))];
  const rake = d => y(d) + .3;
  wall(e, [[0, -4], [e.len, -4], [e.len, rake(X)], [at + TW, rake(TW)], [at + TW, 7], [at - TW, 7], [at - TW, rake(TW)], [0, rake(X)]], holes);
  for (const k of [-1, 1]) {
    const q = (d, yy, o) => e.P(at + k * d, yy, o);
    facing(b, [q(X + .1, rake(X), .1), q(TW, rake(TW), .1), q(TW, rake(TW) - .28, .1), q(X + .1, rake(X) - .28, .1)], GREY, e.n); facing(b, [q(X + .1, rake(X), .1), q(TW, rake(TW), .1), q(TW, rake(TW), -.42), q(X + .1, rake(X), -.42)], GREY, [0, 1, 0]);
    facing(b, [q(X, rake(X), -.4), q(0, rake(0), -.4), q(0, y(0), -.4), q(X, y(X), -.4)], WHITE, [0, 0, -1]);
    pier(e, at + k * (X - .28), EAVE + .3); pier(e, at + k * (TW - .02), TOP - .5, .42);
    doorLeaves(b, e, at + k * 4.35, F, 1.28, 2, -.17, '#5a4437', { cols: 2, rows: 4 });
  }
  doorLeaves(b, e, at, F, 1.82, 2.5, -.17, '#5a4437', { cols: 4, rows: 4 });
}
// ---- tower over the front: round window, paired bells, grey corners ----------------------------------------------------
{
  const T = [plane([-TW, ZF], [TW, ZF]), plane([TW, ZF], [TW, ZF - 2 * TW]), plane([TW, ZF - 2 * TW], [-TW, ZF - 2 * TW]), plane([-TW, ZF - 2 * TW], [-TW, ZF])];
  T.forEach((e, i) => {
    const bells = [-.62, .62].map(k => hole('round', TW + k, 9.75, .82, 2.25, { fill: null, trim: PALE })), eye = hole('eye', TW, 8.15, 1.5, 0, { ...glass, glass: '#6d7f88', bars: [3, 3], lit: true });
    skin(b, e, box(0, e.len, i ? RIDGE - 2.4 : 7, TOP), i ? bells : [eye, ...bells], WHITE, { reveal: PALE });
    for (const h of i ? bells : [eye, ...bells]) surround(b, e, h, .15, .06, PALE);
    for (const h of bells) louvres(b, e, h, '#6b6966');
    if (i) for (const u of [.2, e.len - .2]) e.bar(b, u - .2, u + .2, RIDGE - 2.4, TOP - .5, 0, .12, GREY, { low: false });
    cornice(b, e, 0, e.len, [[9.35, 9.5, .1], [TOP - .5, TOP - .3, .12], [TOP - .3, TOP, .3]], GREY);
  });
  const c = ZF - TW; prism(b, rect(-TW - .3, TW + .3, c - TW - .3, c + TW + .3), TOP - .02, TOP + .05, '#6f6e6b');
  spire(b, 0, c, [[TW + .35, TOP + .05], [1.45, TOP + .55], [.75, TOP + 2.7], [.07, TOP + 5]], { tones: ['#a2a5a8', '#989b9e', '#a9acaf'], hip: '#7d8083', seams: 2 });
  finial(b, 0, TOP + 5, c, 1.4, '#6b6e71');
}
{ const e = plane([X, ZB], [-X, ZB]); wall(e, [[0, -4], [e.len, -4], [e.len, EAVE - .1], [X, RIDGE - .06], [0, EAVE - .1]], [-3.6, 3.6].map(k => hole('round', X + k, BASE + .35, 1, 2.4, { ...glass, bars: [2, 3], lit: k > 0 }))); for (const u of [.28, e.len - .28]) pier(e, u, EAVE); }

// ---- terrace with grey pavers, steps down the slope, Our Lady before the front --------------------------------------------
yard(b, rectWalk(-8.8, 8.8, ZB - 1, 19.6), F - .22, 6, '#8d8480', '#8b8a84');
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.pushQuad(0, ...[[7.3, i * 3.3 - 14.6 + 3.2], [8.6, i * 3.3 - 14.6 + 3.2], [8.6, i * 3.3 - 14.6], [7.3, i * 3.3 - 14.6]].map(([u, z]) => [s * u, F - .2, z])[s > 0 ? 'slice' : 'reverse'](), i % 2 ? '#968c87' : '#857c78');
flight(b, 0, ZF + .1, 11.6, F, F - .22, { n: 1, tread: .5, deep: .1 });
flight(b, 5.4, 19.6, 3.2, F - .22, -2.4, { n: 14, tread: .36, hex: '#b1afa8', deep: 3 });
for (const [x, z, r, h, k] of [[-6.8, 20.4, 1.3, 1.3, 1], [-4.4, 20.7, 1.5, 1.5, 2], [-1.6, 20.6, 1.4, 1.4, 3], [1, 20.5, 1.3, 1.2, 4]]) shrub(b, x, -1, z, r, h + .7, k, '#5a4b38');
prism(b, rect(-2.5, -1.3, 17.4, 18.6), -3, .75, '#a8a59c'); statue(b, -1.9, .75, 18, 1.9); lamp(b, 3.2, F - .22, 18.8);
{ const e = plane([-X, ZB], [-X, ZF]); e.bar(b, 24.4, 25.5, F - .1, .95, .3, .75, '#dcdcd8'); e.bar(b, 25.6, 26.4, F - .1, .75, .3, .7, '#cfcfca'); } // plain air conditioner boxes
function rectWalk(x0, x1, z0, z1) { return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; }

await finishSite(b, { id: 'seosan-dongmundong-catholic-church', name: '서산 동문동성당', en: 'Dongmun-dong Catholic Church, Seosan', gu: '서산', enGu: 'Seosan', lat: 36.787829, lon: 126.455331, ry: .3935, night: 1.1, town: false,
  footprint: [[-8.6, -15.8], [8.6, -15.8], [8.6, 20], [-8.6, 20]], coll: [[-X, X, ZB, ZF, 9.4], [-TW, TW, ZF - 2 * TW, ZF, 18], [-2.5, -1.3, 17.4, 18.6, 2.6]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0003210000000: completed in 1937, tower in the plane of the front, one arched door for the nave and each aisle with three round windows above at different heights, 358.08 m2 on the ground. Plan and heading from the mapped outline. Forms and colours after the official photographs. Estimated: heights, the doors behind the hedge, the back wall, terrace and steps.' });

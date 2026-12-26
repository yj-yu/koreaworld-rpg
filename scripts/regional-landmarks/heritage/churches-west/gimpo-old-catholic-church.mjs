// Former Gimpo Catholic Church, 1950s: granite hall church on a wooded hill, stepped tower with a green copper lantern dome.
// Run: node scripts/regional-landmarks/heritage/churches-west/gimpo-old-catholic-church.mjs
import { addKoreanPine, createHeritageBuilder } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, lathe, prism, rect } from '../../../lib/modern-kit.mjs';
import { box, buttress, cornice, doorLeaves, downpipe, facing, hole, jambs, louvres, plane, skin, surround, voussoirs } from './parts-wall.mjs';
import { cross, dome, gableRoof } from './parts-roof.mjs';
import { ashlar, flight, lamp } from './parts-stone.mjs';

const b = createHeritageBuilder({ seed: 1954, emissive: [.8, .6, .32], matteOpts: { rough: .92, metal: 0 } });
const ROCK = ['#8b8271', '#938a78', '#837a69', '#9b917e', '#7d7564', '#8f8674', '#968a75'], MORTAR = '#7f7665', TRIM = '#a59f91', CAP = '#b7ab8c', DARK = '#262422', WOOD = '#3a3029', GLASS = '#4d5a60', COPPER = ['#6f9384', '#668a7c', '#7a9d8d'], ROOF = ['#4a4e47', '#454942', '#4e524b', '#2c2f2b'];
const F = .6, HW = 6.1, NF = 12.3, NB = -10.2, EAVE = 6.35, RIDGE = 9.6, AW = 5.4, AB = -15.6, TW = 1.95, TF = 15.9, TOP = 14.2;
const glass = { glass: GLASS, frame: '#b9b8ae', trim: TRIM }, open = { fill: DARK, sill: 0 };
const side = (x, z0, z1, s) => (s > 0 ? plane([x, z1], [x, z0]) : plane([-x, z0], [-x, z1]));
// Mortar face with squared blocks in front, dressed wedges round every arch.
function stone(e, outline, holes, size = {}) {
  skin(b, e, outline, holes, MORTAR, { reveal: '#8f8878', trim: TRIM });
  const rings = holes.map(h => { const w = h.ring ?? .24, r = surround(b, e, h, w, .02, MORTAR, { edges: false }); voussoirs(b, e, h, w, .07, ROCK); if (w > .3) jambs(b, e, h, w, .06, ROCK, .5); return r; });
  ashlar(b, e, outline.map(([s, y]) => [s, Math.max(y, 0)]), rings, { row: .62, len: 1.12, tones: ROCK, o: .05, ...size });
}

// ---- hall: seven bays between weathered buttresses, pointed windows -----------------------------------------------------
for (const s of [-1, 1]) {
  const e = side(HW, NB, NF, s), n = 7, w = e.len / n, holes = Array.from({ length: n }, (_, i) => hole('gothic', (i + .5) * w, F + 1.35, 1.05, 3, { ...glass, bars: [2, 4], lit: i % 3 === 1, ring: .2 }));
  stone(e, box(0, e.len, -4, EAVE), holes, { row: .74, len: 1.6 });
  for (let i = 1; i < n; i++) buttress(b, e, i * w, -4, [[1.4, .62, .55], [4.7, .55, .34]], MORTAR, CAP);
  for (let i = 1; i < n; i++) for (const [y0, y1, d] of [[0, 1.4, .56], [1.4, 4.7, .35]]) for (let y = y0; y < y1 - .1; y += .7) e.quad(b, i * w - (d > .5 ? .29 : .25), i * w + (d > .5 ? .29 : .25), y + .03, Math.min(y1, y + .7) - .03, d + .01, ROCK[Math.floor(b.rng() * 7)]);
  e.bar(b, 0, e.len, EAVE - .3, EAVE - .08, 0, .18, TRIM); downpipe(b, e, s > 0 ? .35 : e.len - .35, .1, EAVE - .15, '#4c4038');
  const a = side(AW, AB, NB, s); stone(a, box(0, a.len, -4, EAVE - .7), [hole('gothic', a.len / 2, F + 1.2, .95, 2.6, { ...glass, bars: [2, 4], lit: true })], { row: .74, len: 1.6 });
  // low side porch near the altar with an arched door
  const x1 = HW + (s > 0 ? 1.7 : 1.1), z0 = -9.6, z1 = -5.6, p = side(x1, z0, z1, s), P = s > 0 ? rect(HW - .1, x1, z0, z1) : rect(-x1, .1 - HW, z0, z1);
  stone(p, box(0, 4, -4, 3.5), [hole('round', 2, F, 1.3, 2.4, open)], { row: .6, len: 1.1 }); doorLeaves(b, p, 2, F, 1.24, 1.75, -.17, WOOD, { cols: 2, rows: 3 });
  for (const f of [-1, 1]) { const q = plane([s * (f * s > 0 ? HW : x1), f > 0 ? z1 : z0], [s * (f * s > 0 ? x1 : HW), f > 0 ? z1 : z0]); stone(q, box(0, q.len, -4, 3.5), [], { row: .6, len: 1.1 }); }
  prism(b, P.map(([x, z]) => [x + Math.sign(x) * .15, z + Math.sign(z + 7.6) * .18]), 3.45, 3.65, ROOF[0], { bottom: true });
}
const y = gableRoof(b, { hw: HW, from: NB, to: NF - .4, eave: EAVE, ridge: RIDGE, over: .45, ends: [.25, 0], tones: ROOF, edge: '#4c4038', soffit: '#6e675a', cap: '#3a3d38', rows: 9, cols: 9 });
gableRoof(b, { hw: AW, from: AB, to: NB, eave: EAVE - .7, ridge: RIDGE - .9, over: .4, ends: [.3, 0], tones: ROOF, edge: '#4c4038', soffit: '#6e675a', cap: '#3a3d38', rows: 8, cols: 2 });
{ const e = plane([HW, NB], [-HW, NB]); skin(b, e, [[0, 0], [e.len, 0], [e.len, EAVE - .05], [HW, RIDGE - .08], [0, EAVE - .05]], [], MORTAR);
  const a = plane([AW, AB], [-AW, AB]); stone(a, [[0, -4], [a.len, -4], [a.len, EAVE - .75], [AW, RIDGE - 1], [0, EAVE - .75]], [hole('eye', AW, 5.6, 1.4, 0, { ...glass, bars: [3, 3], lit: true })], { row: .8, len: 1.6 }); }

// ---- front wall: an arched door and a small pair of windows on either side of the tower --------------------------------
{
  const e = plane([-HW, NF], [HW, NF]), rake = d => y(d) + .5, holes = [-1, 1].flatMap(k => [hole('round', HW + k * 3.95, F, 1.55, 3.15, { ...open, ring: .34 }), ...[-.4, .4].map(d => hole('flat', HW + k * 3.95 + d, 4.85, .58, 1.2, { ...glass, bars: [1, 2], ring: .1, lit: d * k > 0 }))]);
  stone(e, [[0, -4], [e.len, -4], [e.len, rake(HW)], [HW, rake(0)], [0, rake(HW)]], holes);
  for (const k of [-1, 1]) {
    const q = (d, yy, o) => e.P(HW + k * d, yy, o), E = HW + .12;
    facing(b, [q(E, rake(HW) + .14, .16), q(0, rake(0) + .14, .16), q(0, rake(0) + .14, -.55), q(E, rake(HW) + .14, -.55)], TRIM, [0, 1, 0]); facing(b, [q(E, rake(HW) + .14, .16), q(0, rake(0) + .14, .16), q(0, rake(0) - .04, .16), q(E, rake(HW) - .04, .16)], TRIM, e.n);
    facing(b, [q(HW, rake(HW), -.5), q(0, rake(0), -.5), q(0, y(0), -.5), q(HW, y(HW), -.5)], MORTAR, [0, 0, -1]); facing(b, [q(HW, y(HW) - .6, 0), q(HW, rake(HW), 0), q(HW, rake(HW), -.5), q(HW, y(HW) - .6, -.5)], ROCK[2], [k, 0, 0]);
    doorLeaves(b, e, HW + k * 3.95, F, 1.48, 2.3, -.17, WOOD, { cols: 2, rows: 4 }); const m = e.P(HW + k * 3.95, 0, .08); flight(b, m[0], m[2], 2.1, F, 0, { n: 2, tread: .4, deep: 3 });
    buttress(b, e, HW + k * (HW - .3), -4, [[1.6, .6, .5], [4.4, .56, .3]], ROCK[0], CAP);
  }
}
// ---- tower: open arches below, twin pointed lights above, corner buttresses that step back twice -----------------------------
{
  const T = [plane([-TW, TF], [TW, TF]), plane([TW, TF], [TW, NF]), plane([TW, TF - 2 * TW], [-TW, TF - 2 * TW]), plane([-TW, NF], [-TW, TF])], c = TF - TW;
  T.forEach((e, i) => {
    const m = i === 1 ? TW : i === 3 ? e.len - TW : TW, L = i % 2 ? 2 * TW : e.len, off = i === 3 ? e.len - 2 * TW : 0, up = i === 2 ? RIDGE - 1 : -4;
    const mid = [-.55, .55].map(k => hole('gothic', m + k, 7.35, .72, 2.45, { ...glass, bars: [1, 5], lit: k > 0, ring: .15 })), bell = [-.45, .45].map(k => hole('gothic', m + k, 11.05, .6, 1.95, { fill: null, ring: .14, trim: TRIM }));
    const door = hole('round', m, F, i ? 1.35 : 1.75, i ? 3.1 : 3.6, { ...open, depth: .45, ring: .38 });
    const flat = i % 2 ? (i === 1 ? [[0, up], [e.len, up], [e.len, 8.2], [L, 8.2], [L, TOP], [0, TOP]] : [[0, up], [e.len, up], [e.len, TOP], [off, TOP], [off, 8.2], [0, 8.2]]) : box(0, L, up, TOP);
    stone(e, flat, i === 2 ? bell : [door, ...mid, ...bell]); for (const h of bell) louvres(b, e, h, '#4f4a42');
    if (i !== 2) doorLeaves(b, e, m, F, i ? 1.28 : 1.68, i ? 2.35 : 2.6, -.44, WOOD, { cols: i ? 2 : 4, rows: 4 });
    if (i !== 2) e.bar(b, m - 1.05, m + 1.05, 7.12, 7.3, 0, .14, TRIM);
    for (const k of i === 2 ? [] : [-1, 1]) {
      const u = m + k * (TW - .33); if (i % 2 && (i === 1 ? k > 0 : k < 0)) continue; // the rear pier would stand in the hall front
      buttress(b, e, u, -4, [[6.1, .92, .72], [10.2, .66, .34]], MORTAR, CAP, .45);
      for (const [y0, y1, w, d] of [[0, 6.1, .92, .72], [6.45, 10.2, .66, .34]]) for (let v = y0; v < y1 - .15; v += .6) { const t = Math.min(y1, v + .6); for (const [a, z] of [[u - w / 2, u - .015], [u + .015, u + w / 2]]) e.quad(b, a + .02, z - .02, v + .02, t - .02, d + .025, ROCK[Math.floor(b.rng() * 7)]); }
    }
    cornice(b, e, off, off + L, [[TOP - .2, TOP - .05, .1], [TOP - .05, TOP + .12, .24]], TRIM);
  });
  prism(b, rect(-TW - .24, TW + .24, c - TW - .24, c + TW + .24), TOP + .1, TOP + .16, '#7d7768');
  // lantern: eight short piers round a dark core, copper dome with ribs, cross
  const oct = a => [1.32 * Math.cos(a), c + 1.32 * Math.sin(a)];
  lathe(b, 0, c, [[1.6, TOP + .16], [1.6, TOP + .4], [1.5, TOP + .4], [0, TOP + .42]], TRIM, { sides: 8, smooth: false, a0: Math.PI / 8, a1: 17 * Math.PI / 8 });
  lathe(b, 0, c, [[1, TOP + .4], [1, TOP + 1.45]], DARK, { sides: 8, smooth: false });
  for (let i = 0; i < 8; i++) { const [x, z] = oct((i + .5) * Math.PI / 4); lathe(b, x, z, [[.2, TOP + .4], [.17, TOP + 1.42]], TRIM, { sides: 6, smooth: false }); }
  lathe(b, 0, c, [[1.05, TOP + 1.4], [1.68, TOP + 1.4], [1.7, TOP + 1.56], [1.55, TOP + 1.62]], COPPER[1], { sides: 16 });
  dome(b, 0, c, 1.58, TOP + 1.6, 1.75, COPPER); lathe(b, 0, c, [[.22, TOP + 3.28], [.16, TOP + 3.5], [.02, TOP + 3.6]], COPPER[1], { sides: 8 }); cross(b, 0, TOP + 3.5, c, 1.35, '#4a4540', { t: .06 });
  flight(b, 0, TF + .05, 2.15, F, 0, { n: 3, tread: .38, hex: '#b1ada2', deep: 3 });
}
// ---- broad granite steps down the hill between low kerbs, pines --------------------------------------------------------------
{
  const z0 = 19, n = 11, tread = 1.15, y0 = -.35, y1 = -2.35; prism(b, rect(-2.3, 2.3, TF + 1.2, z0), -4, .02, '#b3a994');
  flight(b, 0, z0, 4, y0 + .37, y1, { n, tread, hex: '#b9b2a3', dark: '#8f897c', deep: 3 });
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const yy = .02 + (y1 - .02) * (i + .5) / n; prism(b, rect(s > 0 ? 2.02 : -2.34, s > 0 ? 2.34 : -2.02, z0 + i * tread, z0 + (i + 1) * tread), -5, yy + .32, '#a7a092'); }
  lamp(b, 3.1, -.4, 20.5, 3.6);
  for (const [x, z, h, k] of [[-9.6, 16.5, 1.35, 3], [9.4, 18.5, 1.5, 8]]) addKoreanPine(b, { x, z, y: -.9, scale: h, seed: k, detail: 'low' });
}
await finishSite(b, { id: 'gimpo-old-catholic-church', name: '구 김포성당', en: 'Former Gimpo Catholic Church', gu: '김포', enGu: 'Gimpo', lat: 37.630015, lon: 126.708454, ry: .885, night: 1, town: false,
  footprint: [[-5.9, -16.1], [5.9, -16.1], [8.4, -9.9], [8.4, -5], [6.7, -4.5], [6.7, 13.2], [2.9, 13.4], [2.9, 32], [-2.9, 32], [-2.9, 13.4], [-6.7, 13.2], [-7.6, -5], [-7.6, -9.9]],
  coll: [[-HW, HW, NB, NF, 9.4], [-AW, AW, AB, NB, 8.6], [-TW - .6, TW + .6, NF, TF + .6, 17], [HW, HW + 1.7, -9.6, -5.6, 3.6], [-HW - 1.1, -HW, -9.6, -5.6, 3.6]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0005420000000: stone church built just after the Korean War, bell tower, pointed windows, one hall without aisles, granite masonry, 374 m2. Plan and heading from the mapped outline. Front, tower, dome and steps after the official photographs. Estimated: heights, the number of bays, side porches, the back, the length of the steps.' });

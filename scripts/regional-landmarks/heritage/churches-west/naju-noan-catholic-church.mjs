// Noan Catholic Church, Naju, 1927: red brick, front tower on an open porch of rough granite, transept of 1957.
// Run: node scripts/regional-landmarks/heritage/churches-west/naju-noan-catholic-church.mjs
import { createHeritageBuilder } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, flat, prism, rect } from '../../../lib/modern-kit.mjs';
import { box, brickLines, cornice, doorLeaves, downpipe, facing, hole, jambs, louvres, plane, skin, surround, voussoirs } from './parts-wall.mjs';
import { gableRoof, spire } from './parts-roof.mjs';
import { ashlar, flight, shrub } from './parts-stone.mjs';

const b = createHeritageBuilder({ seed: 1927, emissive: [.85, .6, .3], matteOpts: { rough: .88, metal: 0 } });
const BRICK = '#9d5440', JOINT = '#904c3a', HEAD = ['#84392d', '#a5523f'], STONE = '#a7a196', TILE = ['#ac5b3e', '#a7573b', '#b06041', '#a35439', '#7c3d2a'], DARK = '#33251f', GLASS = '#5b6664';
const ROUGH = ['#a39e94', '#8f8a80', '#b2ada2', '#827d74', '#99948a'];
const F = .55, HW = 4.05, NF = 10, NB = -12.1, EAVE = 3.95, RIDGE = 6.85, TZ = -4.85, TH = 3.55, TX = 12.6, TE = 3.7;
const TW = 1.78, PF = 13.45, PT = 4.45, TT = 9.75;
const side = (x, z0, z1, s) => (s > 0 ? plane([x, z1], [x, z0]) : plane([-x, z0], [-x, z1]));
const win = (s, w = .95, h = 2, lit = false, y = F + .75) => hole('low', s, y, w, h, { glass: GLASS, frame: '#d5d2c6', bars: [2, 4], lit, trim: STONE });
// Brick wall on a granite foot: joints, flat arches of standing bricks over every opening.
function brick(e, outline, holes, top) {
  skin(b, e, outline, holes, BRICK, { reveal: JOINT, trim: STONE });
  brickLines(b, e, .02, e.len - .02, F + .3, top, holes, JOINT, .36);
  for (const h of holes) voussoirs(b, e, h, .32, .03, HEAD);
  e.bar(b, 0, e.len, -4, F, 0, .1, STONE, { low: false });
}
const roof = { tones: TILE, edge: '#6e4a3a', soffit: '#7d6a59', cap: '#95482f', over: .4 };

// ---- nave of four bays between brick piers ----------------------------------------------------------------------------
for (const s of [-1, 1]) {
  const e = side(HW, TZ + TH, NF, s), n = 4, w = e.len / n;
  brick(e, box(0, e.len, -4, EAVE), Array.from({ length: n }, (_, i) => win((i + .5) * w, 1.15, 2.25, i % 2 === 0)), EAVE - .4);
  for (let i = 1; i < n; i++) { e.bar(b, i * w - .24, i * w + .24, 0, EAVE - .5, 0, .24, BRICK, { low: false }); e.bar(b, i * w - .28, i * w + .28, EAVE - .5, EAVE - .4, 0, .28, STONE); }
  cornice(b, e, 0, e.len, [[EAVE - .4, EAVE - .28, .08], [EAVE - .28, EAVE - .1, .16]], JOINT, false);
  downpipe(b, e, s > 0 ? e.len - .3 : .3, .2, EAVE - .15);
  const k = side(HW, NB, TZ - TH, s); brick(k, box(0, k.len, -4, EAVE), [win(k.len / 2, .9, 1.9, true)], EAVE - .3);
}
gableRoof(b, { ...roof, hw: HW, from: NB, to: NF - .35, eave: EAVE, ridge: RIDGE, ends: [.35, 0], rows: 9, cols: 9 });
{ const e = plane([HW, NB], [-HW, NB]); brick(e, [[0, -4], [e.len, -4], [e.len, EAVE - .1], [HW, RIDGE - .06], [0, EAVE - .1]], [hole('eye', HW, 4.4, 1.1, 0, { glass: GLASS, bars: [2, 2] })], EAVE - .3); }

// ---- transept: lower eaves, three windows to the front, door and window in the ends -----------------------------------
for (const s of [-1, 1]) {
  for (const f of [-1, 1]) {
    const z = TZ + f * TH, e = f > 0 ? plane(s > 0 ? [HW, z] : [-TX, z], s > 0 ? [TX, z] : [-HW, z]) : plane(s > 0 ? [TX, z] : [-HW, z], s > 0 ? [HW, z] : [-TX, z]), w = e.len / 3;
    brick(e, box(0, e.len, -4, TE), [0, 1, 2].map(i => win((i + .5) * w, .9, 1.75, i === 1)), TE - .35);
    for (const u of [.22, w, 2 * w, e.len - .22]) e.bar(b, u - .22, u + .22, 0, TE - .3, 0, .16, BRICK, { low: false });
    cornice(b, e, 0, e.len, [[TE - .3, TE - .1, .2]], JOINT, false);
  }
  const e = side(TX, TZ - TH, TZ + TH, s), top = 6.45, door = hole('low', TH, F, 1.35, 2.35, { fill: DARK, sill: 0 });
  brick(e, [[0, -4], [e.len, -4], [e.len, TE - .1], [TH, top - .06], [0, TE - .1]], [win(TH - 2.2, .8, 1.75), door, win(TH + 2.2, .8, 1.75, true), hole('eye', TH, 4.55, .8, 0, { glass: GLASS, bars: [2, 2] })], TE - .2);
  doorLeaves(b, e, TH, F, 1.28, 1.95, -.17, '#5b4032', { cols: 4, rows: 3 });
  const m = e.P(TH, 0, .1); flight(b, m[0], m[2], 1.9, F, -.2, { n: 4, ry: s * Math.PI / 2, deep: 2 });
  gableRoof(b, { ...roof, axis: 'x', c: TZ, hw: TH, from: s > 0 ? HW - 1 : -TX, to: s > 0 ? TX : 1 - HW, eave: TE, ridge: top, ends: s > 0 ? [2, .25] : [.25, 2], rows: 8, cols: 6 });
}

// ---- front: stepped gable wall with a dark coping between tall corner piers -------------------------------------------
{
  const e = plane([-HW, NF], [HW, NF]), sideDoor = k => hole('low', HW + k * 2.85, F + .05, 1.05, 2.45, { fill: DARK, sill: .12 }), main = hole('round', HW, F, 1.9, 3.1, { fill: DARK, sill: 0, depth: .12 });
  brick(e, [[0, -4], [e.len, -4], [e.len, EAVE + .35], [HW, RIDGE + .35], [0, EAVE + .35]], [sideDoor(-1), main, sideDoor(1)], EAVE);
  doorLeaves(b, e, HW, F, 1.8, 2.35, -.1, '#4b372c', { cols: 4, rows: 6 });
  for (const k of [-1, 1]) {
    const u = HW + k * 2.85, q = (d, y, o) => e.P(HW + k * d, y, o); e.quad(b, u - .45, u + .45, F + .15, F + 2.15, -.15, '#c9a24e', 2); // panes in a dark frame
    for (const y of [.75, 1.35]) e.quad(b, u - .5, u + .5, F + y, F + y + .06, -.12, DARK); e.quad(b, u - .04, u + .04, F + .1, F + 2.2, -.12, DARK);
    facing(b, [q(HW, EAVE + .02, .1), q(HW, EAVE + .4, .1), q(0, RIDGE + .4, .1), q(0, RIDGE + .02, .1)], '#54403a', e.n); facing(b, [q(HW, EAVE + .4, .12), q(0, RIDGE + .4, .12), q(0, RIDGE + .4, -.4), q(HW, EAVE + .4, -.4)], '#5e4a42', [0, 1, 0]);
    facing(b, [q(HW, EAVE + .4, -.38), q(0, RIDGE + .4, -.38), q(0, RIDGE, -.38), q(HW, EAVE, -.38)], BRICK, [0, 0, -1]);
    const c = [k * (HW - .3), k * (HW + .5)].sort((p, r) => p - r); // corner pier and its granite cap
    prism(b, rect(c[0], c[1], NF - .45, NF + .4), 0, 5.05, BRICK); prism(b, rect(c[0] - .07, c[1] + .07, NF - .52, NF + .47), -4, F, STONE); prism(b, rect(c[0] - .08, c[1] + .08, NF - .53, NF + .48), 4.95, 5.2, STONE, { bottom: true });
    downpipe(b, e, HW + k * 3.55, .2, EAVE + .1, '#4a3029');
  }
}
// ---- tower: porch of rock-faced granite, open on three sides, brick storeys above ---------------------------------------
{
  const faces = [plane([-TW, PF], [TW, PF]), plane([TW, PF], [TW, NF]), plane([-TW, NF], [-TW, PF])];
  faces.forEach((e, i) => {
    const L = e.len, h = hole('round', i === 1 ? L / 2 + .1 : i ? L / 2 - .1 : L / 2, F, i ? 1.6 : 1.8, 3.05, { fill: null, sill: 0, depth: .55, deep: true });
    skin(b, e, box(0, L, -4, PT), [h], '#6f6a61', { reveal: '#8a857b' }); voussoirs(b, e, h, .5, .1, ROUGH); jambs(b, e, h, .48, .08, ROUGH);
    const ring = surround(b, e, h, .5, .015, '#6f6a61', { edges: false }); ashlar(b, e, box(0, L, 0, PT), [ring], { row: .4, len: .62, o: .07, tones: ROUGH });
    const lights = i ? [] : [win(L / 2, 1.15, 1.35, true, 5.05)], bell = hole('low', L / 2, 7.65, 1.25, 1.3, { fill: null, trim: STONE });
    brickTier(e, [...lights, bell], bell);
  });
  const back = plane([TW, NF - .1], [-TW, NF - .1]), bell = hole('low', TW, 7.65, 1.25, 1.3, { fill: null, trim: STONE }); brickTier(back, [bell], bell);
  flat(b, rect(-TW, TW, NF, PF), PT - .25, '#4d463e', { up: false }); prism(b, rect(-TW - .15, TW + .15, NF, PF + .15), -4, F, STONE);
  flight(b, 0, PF + .15, 2 * TW + .3, F, 0, { n: 3, deep: 3.5 });
  for (const s of [-1, 1]) { prism(b, rect(s > 0 ? 2.3 : -3.45, s > 0 ? 3.45 : -2.3, NF, NF + .9), -4, .3, STONE); prism(b, rect(s > 0 ? 2.3 : -3.45, s > 0 ? 3.45 : -2.3, NF, NF + .5), .3, F, STONE); }
  prism(b, rect(-TW - .2, TW + .2, NF - .3, PF + .2), TT - .12, TT + .02, '#4f4038', { bottom: true });
  spire(b, 0, (NF - .1 + PF) / 2, [[TW + .32, TT + .02], [TW - .25, TT + .5], [.85, 12], [.16, 13.75]], { tones: ['#8d6f5f', '#84675a', '#957767'], hip: '#6b5347', seams: 3 });
  prism(b, rect(-.2, .2, (NF + PF) / 2 - .25, (NF + PF) / 2 + .15), 13.7, 13.95, '#6b5347');
}
function brickTier(e, holes, bell) {
  const L = e.len; skin(b, e, box(0, L, PT, TT), holes, BRICK, { reveal: JOINT, trim: STONE }); brickLines(b, e, 0, L, PT + .35, TT - .35, holes, JOINT, .36);
  for (const h of holes) voussoirs(b, e, h, .3, .03, HEAD); louvres(b, e, bell, '#6d4a3a');
  cornice(b, e, 0, L, [[PT, PT + .2, .12]], STONE); cornice(b, e, 0, L, [[7, 7.1, .06], [7.1, 7.22, .12], [TT - .4, TT - .28, .07], [TT - .28, TT - .12, .14]], '#a5553f');
}
for (const [x, z, r, h] of [[6.2, .1, .8, 2.4], [8.6, .2, 1, 1.3], [11, .1, .7, 1], [-6.4, .1, .9, 1.4], [-9.4, .2, .9, 2.1]]) shrub(b, x, 0, z, r, h, x + 20, '#5d6f38');

await finishSite(b, { id: 'naju-noan-catholic-church', name: '나주 노안성당', en: 'Noan Catholic Church, Naju', gu: '나주', enGu: 'Naju', lat: 35.103981, lon: 126.67511, ry: -.3902, night: 1.1, town: false,
  footprint: [[-13.2, -8.9], [-4.6, -8.9], [-4.6, -12.6], [4.6, -12.6], [4.6, -8.9], [13.2, -8.9], [13.2, -.9], [5, -.9], [5, 11], [2.4, 14.8], [-2.4, 14.8], [-5, 11], [-5, -.9], [-13.2, -.9]],
  coll: [[-HW, HW, NB, NF, 6.8], [-TX, TX, TZ - TH, TZ + TH, 6.4], [-TW, -TW + .6, NF, PF, 13], [TW - .6, TW, NF, PF, 13]],
  notes: 'Korea Heritage Service open API (https://www.khs.go.kr), record 79-0000440000000: 1927, first church of the Naju area, transept added in 1957, ground floor of the tower in rough-faced granite, arches of several kinds, 310.45 m2. Plan and heading from the mapped outline, the porch stands before it. Tower, porch and roofs after the official photographs. Estimated: all heights, the flanks, the ends of the transept and the back.' });

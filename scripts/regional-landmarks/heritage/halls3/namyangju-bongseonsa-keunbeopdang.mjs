// Keunbeopdang of Bongseonsa in Namyangju, 1970: a hall of reinforced concrete in the shape of a bracketed timber hall, its name and verses written in Hangul.
// Run: node scripts/regional-landmarks/heritage/halls3/namyangju-bongseonsa-keunbeopdang.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { bannerPosts, block, pagoda, terrace, STONES } from '../halls-chungcheong/parts-yard.mjs';
import { LATTICE, plaster } from '../halls-yeongnam/parts-doors.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { shutEaves } from '../halls2-east/parts-eaves.mjs';
import { LIT } from '../../../lib/modern-kit.mjs';
import { hangulBoard, hangulVerse } from './parts-hangul.mjs';
import { EVEN, lines, open, publish, quad, walls } from './parts-site.mjs';

const at = { lat: 37.747582, lon: 127.183499, ry: 0.5032 }, { k, sea, ground } = await open({ ...at, seed: 522, wood: 'painted' });
const TIERS = [[0.34, 0.95], [0.68, 0.95], [1.02, 0.42], [1.36, 0.42]], Y = 1.7, f = k.at(0, 0, 0, Y), bx = [4.2, 4.6, 4.2], bz = [3.85, 3.85], RED = '#8e3a30', GOLD = '#d2a14a', TEAL = '#3f8f86', WHITE = '#ece9e0';
const p = { ...DANCHEONG, column: RED, beam: '#7a4a6a', plaster: WHITE, lintel: '#4f9a9a', bands: [GOLD, '#b0463a', '#7a5a9a'], tongue: ['#3f7f8c', '#4f9a86', '#a8553f'], arms: ['#4a8f9a', '#3f7f6c', '#8a4a5a'], lip: '#e0c98a', block: '#c98a4a', infill: '#3a5a5a', rafter: '#8a3a30', tip: '#6fb8a0', soffit: '#5f7a72', gable: '#7d3a30', barge: '#5b2a22' };

// Front bay: painted jambs, a pair of green transoms, white papered leaves folded back from a wide opening.
const wide = (lamp = false) => ({ draw: (b, w, y0, y1) => {
  const X = w / 2, T = y1 - 0.66, o = X - 0.62; quad(b, -X, X, y0, y1, 0, '#c9b27a'); quad(b, -o, o, y0, T, -0.02 + 0.03, '#17130f');
  for (const s of [-1, 1]) { [[GOLD, 0.2], ['#b8604a', 0.16], ['#4f8f86', 0.12]].reduce((x, [c, t]) => { quad(b, Math.min(s * x, s * (x - t)), Math.max(s * x, s * (x - t)), y0, y1, 0.02, c); return x - t; }, X); b.box(s * (o + 0.06) - 0.07, s * (o + 0.06) + 0.07, y0, T, 0, 0.1, RED, { skip: 'nb' }); }
  b.box(-X, X, T, T + 0.12, 0, 0.11, RED, { skip: 'n' }); b.box(-X, X, y0, y0 + 0.16, 0, 0.12, '#6d2c24', { skip: 'nb' });
  for (const s of [-1, 1]) { const a = Math.min(s * 0.08, s * (o - 0.02)), c = Math.max(s * 0.08, s * (o - 0.02)); quad(b, a - 0.05, c + 0.05, T + 0.15, y1 - 0.04, 0.03, '#3d9a72'); quad(b, a, c, T + 0.2, y1 - 0.1, 0.034, '#1f4a3a'); LATTICE.bias(b, [a, c, T + 0.2, y1 - 0.1], '#59b98c', { gap: 0.14 }); }
  for (const s of [-1, 1]) for (const [u, v] of [[o - 0.02, o - 0.52], [o - 0.54, o - 1.0]]) { const a = Math.min(s * u, s * v), c = Math.max(s * u, s * v), z = 0.07 + (u < o - 0.3 ? 0.03 : 0); quad(b, a, c, y0 + 0.16, T, z, '#7c6a52'); quad(b, a + 0.05, c - 0.05, y0 + 0.75, T - 0.06, z + 0.006, lamp ? '#efe6cf' : WHITE, lamp ? LIT : 0); quad(b, a + 0.05, c - 0.05, y0 + 0.22, y0 + 0.68, z + 0.006, TEAL); }
  quad(b, -0.4, 0.4, y0 + 0.9, y0 + 1.7, 0.02, '#8a6830', LIT); // gilt altar deep in the room
} });
const clay = { draw: plaster({ posts: [0.34, 0.66], rails: [0.4, 0.8], wood: RED, tone: WHITE, low: '#d9a25a' }) };
const hall = timberHall(f, {
  bx, bz, colH: 3.95, kind: 'paljak', over: [2.8, 2.65], rise: 4.9, r: 0.3, p, sides: 10, split: 0.5, lift: 0.8, pitch: 0.62, rafters: 0.85, bases: false,
  set: { steps: 3, out: 0.33, h: 0.32, tongues: ['up', 'up', 'up', 'blunt'], half: 0.42 }, between: { s: [2, 3, 2], n: [0, 1, 0], e: [2, 2], w: [2, 2] }, faces: { s: [wide(), wide(true), wide()], n: [clay, clay, clay], e: [clay, clay], w: [clay, clay] },
});
shutEaves(f, hall, p.infill); eaveTiles(f, hall, { sides: 'sew', pitch: 0.62, hex: '#a5a7a4' }); ridgeEnds(f, hall, { size: 0.95 });
for (const x of lines(bx)) f.box(x - 0.42, x + 0.42, -0.1, 0.16, hall.Z - 0.42, hall.Z + 0.46, '#c4c0b6', { low: 0.85 });
hangulBoard(f, '큰법당', { y: hall.y1 + 0.32, z: hall.Z + 1.22, w: 2.5, h: 0.95, size: 0.62 });
// The four lines of the verse, from the right hand column of the front to the left.
['온 누리 티끌 세어서 알고', '큰 바다 물을 모두 마시고', '허공을 재고 바람 얽어도', '부처님 공덕 다 말 못하고'].forEach((t, i) => hangulVerse(f, t, lines(bx)[3 - i], hall.Z + 0.42, 0.42, 3.55));

// Base in long low steps across the whole front, kerbs of dressed granite.
const W = 8.9, zb = -6.6, ashlar = { kind: 'ashlar', tone: STONES.ashlar, h: 0.34, w: 1.7, deep: 6 }; let zf = 6.2;
terrace(k, block(W, zf, zb), Y, EVEN, { ...ashlar, to: Y - 0.36, cap: 0.2, skip: [1, 2, 3], floorHex: '#bdb6a6' }); terrace(k, block(W, zf, zb), Y - 0.002, EVEN, { ...ashlar, skip: [0], cap: 0.2, floorHex: '#bdb6a6' });
const steps = [...TIERS].reverse().map(([h, d]) => { const z0 = zf; zf += d; k.box(-W, W, -6, h, z0 - 0.02, zf, '#b4afa3', { skip: 'nb', amt: 0.05, low: 0.9 }); for (let x = -W + 1.6; x < W - 0.4; x += 1.75) quad(k, x - 0.012, x + 0.012, h - 0.33, h, zf + 0.004, '#7f7a70'); return [-W, W, z0, zf, h]; });

// Tall stone pagoda on the axis inside a low stone rail, banner stones with two red poles to the right.
const pz = 12.2;
pagoda(k, 0, pz, 0, [[0.52, 0.95, 0.9], [0.43, 0.42, 0.76], [0.36, 0.36, 0.64], [0.3, 0.32, 0.53], [0.24, 0.28, 0.42]], { base: [[1.15, 0.28], [0.92, 0.75], [1.12, 0.16]], hex: '#c9c6bd', finial: 1.1 });
for (const s of [-1, 1]) for (const z of [pz - 1.9, pz + 1.9]) for (const x of [0.75, 2]) { k.box(s * x - 0.13, s * x + 0.13, -0.5, 0.85, z - 0.13, z + 0.13, '#b9b5aa'); if (x === 2) k.beam([s * 0.75, 0.55, z], [s * 2, 0.55, z], 0.13, 0.16, '#c2beb3'); }
for (const s of [-1, 1]) { for (const y of [0.55]) k.beam([s * 2, y, pz - 1.9], [s * 2, y, pz + 1.9], 0.13, 0.16, '#c2beb3'); k.box(s * 2 - 0.13, s * 2 + 0.13, -0.5, 0.85, pz - 0.13, pz + 0.13, '#b9b5aa'); }
for (const x of [5.6, 8.6]) { bannerPosts(k, x, 10.1, 0, { h: 1.6, gap: 0.24, w: 0.34, t: 0.26, hex: '#bdb9b0' }); k.cyl(x, 10.1, -0.5, 11.5, 0.085, 0.05, 7, '#a33a2c', { cap: true }); }

await publish(k, {
  id: 'namyangju-bongseonsa-keunbeopdang', name: '남양주 봉선사 큰법당', en: 'Keunbeopdang (Great Dharma Hall) of Bongseonsa Temple, Namyangju', gu: '경기 남양주시', enGu: 'Namyangju, Gyeonggi', ...at, code: '79-0005220000000-31', level: sea + ground(0, 10),
  footprint: [[-W - 0.4, zb - 0.6], [W + 0.2, zb - 0.6], [W + 0.2, 10.7], [2.6, 10.7], [2.6, 14.6], [-2.6, 14.6], [-2.6, 9.6], [-W - 0.4, 9.6]],
  coll: [[-W, W, zb, 6.2, Y], ...steps, walls(hall, Y, 7), [-1.2, 1.2, pz - 1.2, pz + 1.2, 6], ...[-1, 1].flatMap(s => [[s * 2 - 0.13, s * 2 + 0.13, pz - 2, pz + 2, 0.85], ...[-1.9, 1.9].map(z => [Math.min(s * 0.62, s * 2.1), Math.max(s * 0.62, s * 2.1), pz + z - 0.13, pz + z + 0.13, 0.85])]), [5.2, 6, 9.9, 10.3, 1.6], [8.2, 9, 9.9, 10.3, 1.6]],
  notes: {
    documented: 'reinforced concrete hall of 1970 in the bracketed style with a hip and gable roof, name board in Hangul (Keunbeopdang) in place of the usual Chinese name. The Heritage Wiki of the Academy of Korean Studies adds three bays by two and precast parts; the four lines of the Hangul verse on the columns are quoted in Aju News (ajunews.com, 24 February 2020), two of them can be read in the photographs.',
    seen: 'gilt letters on a dark board, white papered leaves folded back, green transoms, jambs in several colours, low steps across the whole front, five storey pagoda in a stone rail, banner stones with red poles.',
    estimated: 'bay widths and heights, number of bracket steps and of sets, side and rear walls, sizes of the pagoda and its distance. Letters are plain strokes, not the calligraphy. Which line hangs on which column is taken from the usual order. Place, heading and the 18.6 by 13 m of the eaves follow the mapped outline. The yard is levelled.',
    left: 'the banner across the front, lions, the flag, the buildings on both sides.',
  },
});

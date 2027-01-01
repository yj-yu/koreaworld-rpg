// Beomjongnu of Daegoksa, Uiseong: open bell pavilion of two storeys, 17th century. Crooked trunks below, straight columns above, a railing round the deck,
// crowded brackets with a carved cloud board in the middle of each side, doubled main beams inside and a hip and gable roof that dwarfs the frame.
// Run: node scripts/regional-landmarks/heritage/halls-yeongnam/uiseong-daegoksa-beomjongnu.mjs
import { addCurvedLogPillar } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, lathe } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { flowerBoard } from './parts-brackets.mjs';
import { BARE, hall } from './parts-hall.mjs';
import { notice, steps, terrace } from './parts-yard.mjs';

const k = new Kit({ seed: 2121 }), FLOOR = .85, DECK = 2.55, OLD = '#75604c', DARK = '#5e4b3a';
const pal = { ...BARE, col: '#7c6853', beam: '#77614b', plate: '#6d5844', wall: '#5a4837', rafter: '#6e5845', tip: '#8d7861', hip: '#66523f', eave: '#5a4838', soffit: '#7d6b55', cap: '#7f6a52', arm: ['#846e55', '#76614a'], side: ['#7c664e', '#6d5843'], block: '#8a745a', end: '#9a8468', gable: '#6f4634', barge: '#4a3a2d' };
const bays = [2.25, 2.7, 2.25], xs = [-3.6, -1.35, 1.35, 3.6];

// Earthen platform held by rough stones, broad steps on the approach.
terrace(k, { x0: -6, x1: 6, z0: -5.4, z1: 5.4, top: FLOOR, foot: { s: -.8, e: -.8, w: -1, n: .1 }, size: .72, hex: '#8f8674', cap: 0, ground: '#b09c7c' });
steps(k, 0, 5.42, 3.9, FLOOR, -.95, { rise: .2, tread: .33, color: '#8f8776' });
for (const s of [-1, 1]) terrace(k, { x0: s > 0 ? 2.1 : -2.7, x1: s > 0 ? 2.7 : -2.1, z0: 5.3, z1: 8.6, top: -.3, foot: { s: -1.3, e: -1.2, w: -1.2 }, size: .7, hex: '#8f8674', cap: 0, ground: '#76814f' });

// Lower storey: sixteen posts, most of them trunks left crooked, on boulders.
const f = k.at(0, 0, 0, FLOOR);
xs.forEach((x, i) => xs.forEach((z, j) => {
  const edge = !i || !j || i === 3 || j === 3, q = () => (k.rng() - .5) * .2, p = k.w([x, 0, z]);
  f.cyl(x, z, -.3, .2, .46 + k.rng() * .12, .36, 7, '#938b7b', { cap: true });
  if (edge) addCurvedLogPillar(k.b, p[0], p[2], FLOOR + .15, FLOOR + DECK - .3, .3 + k.rng() * .06, .23, q(), q(), i % 2 ? pal.col : '#86715b', 9); else f.cyl(x, z, .15, DECK - .3, .24, .22, 8, pal.col);
}));
for (const z of xs) { f.beam([-4.5, DECK - .42, z], [4.5, DECK - .42, z], .26, .32, OLD, { ends: 'both' }); f.beam([z, DECK - .2, -4.5], [z, DECK - .2, 4.5], .22, .22, DARK, { ends: 'both' }); }
// Deck boards, edge beam and railing.
const E = 4.45, n = 13;
for (let i = 0; i < n; i++) f.poly([[-E + 2 * E * i / n + .008, DECK, E], [-E + 2 * E * (i + 1) / n - .008, DECK, E], [-E + 2 * E * (i + 1) / n - .008, DECK, -E], [-E + 2 * E * i / n + .008, DECK, -E]], f.v('#8b7459', .1));
f.poly([[-E, DECK - .1, -E], [E, DECK - .1, -E], [E, DECK - .1, E], [-E, DECK - .1, E]], '#4a3b2d');
for (let a = 0; a < 4; a++) {
  const g = k.at(0, 0, a * Math.PI / 2, FLOOR + DECK), m = 6;
  g.box(-E - .06, E + .06, -.26, .04, E - .02, E + .1, OLD, { skip: 'new' });
  g.beam([-E, .66, E - .06], [E, .66, E - .06], .1, .09, '#8d7861', { ends: 'both' }); g.beam([-E, .34, E - .06], [E, .34, E - .06], .07, .07, OLD, { ends: '' });
  for (let i = 0; i <= m; i++) { const x = -E + 2 * E * i / m; g.box(x - .05, x + .05, .02, i % 3 ? .64 : .8, E - .11, E - .02, '#86715b', { skip: 'b' }); }
  for (let i = 0; i < m; i++) { const x = -E + 2 * E * (i + .5) / m; g.poly([[x - .6, .06, E - .07], [x + .6, .06, E - .07], [x + .6, .28, E - .07], [x - .6, .28, E - .07]], g.v('#6e5a46', .12)); g.box(x - .07, x + .07, .36, .62, E - .1, E - .03, OLD, { skip: 'ntb' }); }
}

// Upper storey, open on all sides. In the middle bays a cloud board stands where a bracket set would be, larger at the front and rear.
const up = k.at(0, 0, 0, FLOOR + DECK);
const cloud = (g, x, w, d, y, h, s, i) => {
  g.poly([[x + w / 2, y, d - .04], [x - w / 2, y, d - .04], [x - w / 2, y + h + .3, d - .04], [x + w / 2, y + h + .3, d - .04]], pal.wall);
  if (i === 2) { const big = s === 's' || s === 'n'; flowerBoard(g, x, d, y + .06, h * (big ? .82 : .66), { hex: '#8d7356', core: '#b08a62', w: big ? 1.35 : .95 }); }
};
const h = hall(up, {
  bx: bays, bz: bays, colH: 2.05, r: .2, over: 2.05, rise: 2.95, kind: 'paljak', split: .56, bh: 1.2, pal, lift: .72, pitch: .44, rafters: .6, footing: .02, stones: false, between: cloud,
  set: { tiers: 3, step: .29, tongue: 'up', lotus: '#97805f' }, sets: { s: [1, 0, 1], n: [1, 0, 1], e: [1, 0, 1], w: [1, 0, 1] },
});
// Inside: two beams one on the other along each inner column line, and the coffered ceiling.
for (const x of [-1.35, 1.35]) for (const y of [h.top + .28, h.top + .72]) up.beam([x, y, -h.Z], [x, y, h.Z], .34, .4, '#86694c', { ends: '' });
up.poly([[-h.X, h.plate + .28, -h.Z], [h.X, h.plate + .28, -h.Z], [h.X, h.plate + .28, h.Z], [-h.X, h.plate + .28, h.Z]], '#7d5138');
for (let i = -2; i <= 2; i++) { up.beam([i * 1.25, h.plate + .22, -h.Z], [i * 1.25, h.plate + .22, h.Z], .09, .1, '#8a5f42', { ends: '', top: false }); up.beam([-h.X, h.plate + .2, i * 1.25], [h.X, h.plate + .2, i * 1.25], .09, .1, '#8a5f42', { ends: '', top: false }); }
// Bronze bell on a low frame at the middle of the deck.
lathe(k.b, 0, 0, [[.36, 0], [.4, .06], [.385, .3], [.36, .7], [.28, .95], [.08, 1.04]].map(([r, y]) => [r, FLOOR + DECK + .42 + y]), ['#4d5a4c', '#5f6a55', '#566252'], { sides: 14 });
up.beam([-.75, 1.62, 0], [.75, 1.62, 0], .14, .16, DARK, { ends: 'both' }); up.box(-.05, .05, 1.44, 1.56, -.05, .05, '#4d5a4c'); for (const s of [-1, 1]) up.box(s * .68 - .07, s * .68 + .07, 0, 1.58, -.07, .07, DARK);
k.box(-.1, .1, FLOOR + DECK + 1.72, FLOOR + DECK + 1.9, -.1, .1, '#e8c27a', { bucket: 2 });
notice(k, 3.5, 6.6, -1, { w: 1.3, h: .8 });

const post = (x, z) => [x - .35, x + .35, z - .35, z + .35, FLOOR + DECK];
await finishSite(k.b, {
  id: 'uiseong-daegoksa-beomjongnu', name: '의성 대곡사 범종루', en: 'Beomjongnu Bell Pavilion of Daegoksa Temple, Uiseong', gu: '의성', enGu: 'Uiseong',
  lat: 36.490202, lon: 128.377664, ry: 1.7058, town: false, night: .6,
  footprint: [[-6.2, -5.7], [6.2, -5.7], [6.2, 5.6], [2.9, 8.8], [-2.9, 8.8], [-6.2, 5.6]],
  coll: [[-6, 6, -5.4, 5.4, FLOOR], ...xs.flatMap(x => xs.map(z => post(x, z)))],
  notes: 'Bell pavilion of Daegoksa in Uiseong. Documented by the Korea Heritage Service open API (https://www.khs.go.kr, record 1123721210000): rebuilt between 1644 and 1683, 3 by 3 bays, two storeys, crooked natural posts below and round tapered columns above, two main beams laid one on the other, and carved boards instead of bracket sets in the middle bay of each side, larger at the front and rear. A hip and gable roof is given by the Encyclopedia of Korean Culture (E0014020). The official photographs show bare timber, the railing round the deck, the coffered ceiling and broad stone steps. Place and heading follow the mapped outline (8.5 by 7.5 m, about the size of the deck); the front looks east along the documented axis of the temple. Estimated: bay widths, heights, the bend of each post, the bell and its frame, a small lamp and the ground levels.',
});

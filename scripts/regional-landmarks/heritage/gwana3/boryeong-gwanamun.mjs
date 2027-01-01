// Haesallu, the south gate of the walled town of Boryeong (wall finished in 1430): a hall of 3 by 2 bays over the passage, whose outer posts stand on the stumps of the town
// wall. No outline is mapped. It stands at the official point, turned to the road that comes up from the south-west; the size follows the 71 m2 of the record, read as the eaves.
import { addKoreanPine } from '../../../lib/heritage-park-kit.mjs';
import { tallBase } from '../gwana-east/parts-gate.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { bush, stele } from '../houses/parts-yard.mjs';
import { nameBoard } from './parts-names.mjs';
import { bands } from './parts-office.mjs';
import { rampart } from './parts-stone.mjs';
import { slotRail, tower } from './parts-tower.mjs';
import { floor, open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.415872, lon: 126.58986, ry: -0.93 };
const RED = '#8a2f28', DEEP = '#3b6c58', DARK = '#5d2a24';
const s = await open({ ...at, seed: 401, wood: 'painted', tint: { timber: RED, red: '#6b3a2e', redDark: '#4a231d', green: DEEP, greenHi: '#d9cdb8', soffit: '#7a7a62', board: '#6d3028' } }), { k } = s;
const pal = { seat: '#7a3a2f', wing: '#4b8a72', wing2: '#a8503c', arm: DEEP, block: '#b98a4c', beam: '#4a6b52' };

// ==== hall over the passage: four long stones carry the posts of the middle bay, the outer posts rise from the wall ===============================
const bx = [2, 3.3, 2], Z = 1.65, X = 3.65, YS = 1.2, F = 3.3, TOP = 2.75;
const t = tower(k, {
  frame: { bx, bz: [Z, Z], y: YS, H: 3.85, B: 0.5, r: 0.19, col: RED, beam: DEEP, plateCol: '#46705a', zone: '#93432f', colN: 8, inner: [[1, 1], [2, 1]] },
  roof: { over: 1.7, rise: 2.05, lift: 0.7, split: 0.48, gable: '#5a4a3c', tiles: 'sewn', tileHex: '#c9bda8', course: 0.34, rearCourse: 0.5, rafters: 0.42 },
  extra: { crest: 0.5, heads: { pal, front: 's', back: 'enw', reach: 0.45, wings: 2, between: 2, board: { hex: '#4b7f66', heart: '#a8503c', w: 0.28 } } },
  F, out: 0.14, wood: { beam: DARK, board: '#7a4434' }, rafters: { wood: '#6b4a38', carved: '#4f7f68', plaster: '#b9b39c', pitch: 0.55 }, frames: [-1.65, 1.65], gap: 0.4,
});
for (const S of Object.values(t.S)) bands(S, t.top - 0.3, 0.24, ['#a8503c', '#d9cdb0', '#3b5a78'], 0.07);
const px = [-1.65, 1.65], stones = px.flatMap(x => [-Z, 0, Z].map(z => [x, z]));
for (const [x, z] of stones) tallBase(k, x, z, 0, YS + 0.02, { w0: 0.56, w1: 0.46, hex: '#b9a68a' });
for (const S of Object.values(t.S)) S.P.slice(1).forEach((b, i) => slotRail(S.f, S.P[i] + 0.16, b - 0.16, F, S.d, { hex: '#93382f', h: 0.62 }));
nameBoard(k, '海山樓', { y: t.top - 0.36, z: Z + 0.4, size: 0.5, lean: 0.24, ground: '#1b1a1c', ink: '#efeadd', rim: '#5a3a2c' });

// ==== town wall: a stump on either side of the passage, large stones below, grass and earth on top =================================================
const PX = 1.95, FZ = Z + 0.42, L = 11.2, R = 14.4, stone = { size: 0.66, row: 0.36, hex: '#8d7c67', back: -3.2 };
rampart(k, -L, -PX, { ...stone, front: FZ, tops: [2.55, TOP], ends: 'ew' });
rampart(k, PX, 3.9, { ...stone, front: FZ, tops: [TOP, TOP], ends: 'ew' });
rampart(k.at(3.9, FZ, -0.07), 0, R - 3.9, { ...stone, front: 0.35, back: -4, tops: [TOP + 0.1, 2.5], ends: 'ew', hex: '#97806a' });
for (const [x, z] of [-X, X].flatMap(x => [-Z, 0, Z].map(z => [x, z]))) k.cyl(x, z, TOP - 0.1, TOP + 0.16, 0.34, 0.28, 7, '#a99b86', { cap: true });
for (const [x, z, r, q] of [[-6.4, -0.6, 0.6, 2], [-9.8, 0.1, 0.45, 3], [7.2, -0.9, 0.65, 4], [10.6, 0.2, 0.5, 5]]) bush(k, x, z, TOP - 0.25, r, { h: r * 0.6, seed: q, midHex: '#6f7440', sunHex: '#8d8c52' });

// ==== paved way through the gate, boundary markers, notice under a small roof ===================================================================
k.poly([[-PX, 0.05, FZ + 2.6], [PX, 0.05, FZ + 2.6], [PX, 0.05, -4.6], [-PX, 0.05, -4.6]], '#6f6d69'); quad(k, -PX, PX, -1.2, 0.05, FZ + 2.6, '#6f6d69');
path(k, 0, 0.5, -4.5, FZ + 2.5, 0.06, { step: 1, hex: '#a39c8d' });
stele(k, -5.6, FZ + 0.7, 0, { w: 0.3, h: 0.95, hex: '#a7a59c' }); stele(k, 7.6, FZ + 1.3, 0, { w: 0.3, h: 1.05, hex: '#7f7d78' }); infoBoard(k, -4.1, FZ + 0.8, 0, { post: '#3b332c', w: 1.3, face: '#e6e4e6' });
k.box(-4.95, -3.25, 1.84, 1.95, FZ + 0.5, FZ + 1.1, '#3b332c', { skip: '' });
for (const [x, z, q, c] of [[9.2, -6.6, 3, 1.25], [5.2, -7.6, 5, 1.15]]) { addKoreanPine(k.b, { x, z, y: 0, scale: c, leanX: 0.1, leanZ: 0.1, seed: q, detail: 'low' }); s.solid(k, x - 0.3, x + 0.3, z - 0.3, z + 0.3, 3); }

s.solid(k, -PX, PX, -4.6, FZ + 2.6, 0.05); s.solid(k, -L, -PX, -3.2, FZ, TOP - 0.1); s.solid(k, PX, 3.9, -3.2, FZ, TOP); s.solid(k.at(3.9, FZ, -0.07), 0, R - 3.9, -4, 0.35, TOP - 0.05);
s.solid(k, -X - 0.14, X + 0.14, -Z - 0.14, Z + 0.14, F, F - 0.42); s.poles(k, stones, F, 0.25); s.poles(k, t.S.s.P.flatMap(x => [-Z, Z].map(z => [x, z])), t.top, 0.2, F);
for (const [a, b, c, d] of [[-X, X, Z - 0.05, Z + 0.05], [-X, X, -Z - 0.05, -Z + 0.05], [-X - 0.05, -X + 0.05, -Z, Z], [X - 0.05, X + 0.05, -Z, Z]]) s.solid(k, a, b, c, d, F + 0.62, F);

await publish(k, {
  id: 'boryeong-gwanamun', name: '보령관아문', en: 'Boryeong Government Office Gate (Haesallu)', gu: '보령', enGu: 'Boryeong', ...at, code: '21-0000400000000-34', level: 48.9, reach: 9,
  footprint: [[-L - 0.3, -4.2], [L + 1.6, -4.2], [L + 1.6, FZ + 1.6], [PX + 0.6, FZ + 2.8], [-PX - 0.6, FZ + 2.8], [-L - 0.3, FZ + 1.4]], coll: s.coll,
  notes: {
    documented: 'the south gate of the walled town: a hall of 3 by 2 bays on two floors whose posts stand on long stones, the board Haesallu on the front, the town wall finished in 1430.',
    seen: 'a wide middle bay over the passage and narrow outer bays whose posts rise from the stumps of the wall, red posts, low red railings with long slots between the posts, green and red painted lintels, pale worn tiles, eaves that sweep up strongly, walls of large field stones, small marker stones and a notice before them, evergreen trees behind.',
    estimated: 'the heading (turned to the road junction in the south-west), the bay widths from the proportions in the photographs and the area in the record, all heights, the length and height of the wall stumps, the rear, the level ground round it, the painted bands.',
    left: 'the way up to the floor, which no photograph shows, the movable barrier and the school behind.',
  },
});

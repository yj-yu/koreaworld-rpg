// Geungnakjeon of Bogwangsa in Cheongsong, 1615: gable roof over two step bracket sets, beaked in front and cut plain behind, a carved pendant on each gable.
// Run: node scripts/regional-landmarks/heritage/halls3/cheongsong-bogwangsa-geungnakjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, block, flight, shrub, terrace } from '../halls-chungcheong/parts-yard.mjs';
import { verse } from '../halls-yeongnam/parts-boards.mjs';
import { lantern } from '../halls-yeongnam/parts-yard.mjs';
import { stele } from '../halls-jeonbuk/parts-yard.mjs';
import { eaveBoards, eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { setRows, shutEaves } from '../halls2-east/parts-eaves.mjs';
import { field, fold, octagon, scrolls } from './parts-doors.mjs';
import { levelBoards, pendant } from './parts-gable.mjs';
import { board } from './parts-names.mjs';
import { EVEN, lines, open, publish, spread, treads, walls } from './parts-site.mjs';

const at = { lat: 36.4177, lon: 129.044208, ry: 0.5522 }, { k, sea, ground } = await open({ ...at, seed: 1615, wood: 'painted' });
const Y = 1.5, f = k.at(0, 0, 0, Y), bx = [2.75, 3.35, 2.75], bz = [2.3, 2.4, 2.3], RED = '#7c3024', JADE = '#4f9a84';
const p = { ...DANCHEONG, column: RED, beam: '#6f2a20', plaster: '#d9c9a4', lintel: '#2c6a5a', tongue: ['#2f7360', '#37806a', '#2c5f74'], arms: ['#3f8a72', '#2f6656'], block: '#b8573c', infill: '#2b4f45', rafter: '#7c3426', tip: '#5fae90', soffit: '#6c7a62', gable: '#6b4a38', barge: '#55281e', gableWall: '#d4c39c' };

const leafy = { frame: RED, wood: JADE, paper: '#d5e0d6', panel: '#3f8672', lintel: '#3c6f86', sill: 0.24, head: 0.34 }, clay = field({ posts: [0.5], rails: [0.42], wood: RED, tone: p.plaster });
const side = fold({ ...leafy, leaves: 2, foot: 0.24, lattice: 'comb', opt: { n: 9 }, jamb: 0.3 });
const mid = fold({ ...leafy, leaves: 4, foot: 0.3, lattice: octagon, tile: scrolls('#d9b45c', '#c4553c'), glow: [1, 2] }), rear = fold({ ...leafy, leaves: 2, foot: 0.3, lattice: 'comb', jamb: 0.75, lintel: p.plaster });
const hall = timberHall(f, { bx, bz, colH: 2.95, over: [1.75, 2.45], rise: 3.55, r: 0.23, p, lift: 0.42, pitch: 0.42, rafters: 0.42, set: { steps: 2, out: 0.3, h: 0.28 }, bracketSides: ' ', gableReach: 0.01, faces: { s: [side, mid, side], n: [clay, rear, clay], e: [clay, clay, clay], w: [clay, clay, clay] } });
// Front sets carry curved beaks, the rear ones only cut arms; both stand on and between the columns.
const set = { steps: 2, out: 0.3, h: 0.28, half: 0.42 };
setRows(f, hall, p, { ...set, tongues: ['up', 'up', 'blunt'] }, { s: spread(bx, [1, 2, 1]) }, { corners: false });
setRows(f, hall, { ...p, tongue: ['#46806c'], arms: ['#5a8b74', '#3f7462'] }, { ...set, tongues: ['blunt'] }, { n: spread(bx, [1, 2, 1]) }, { corners: false });
shutEaves(f, hall, p.infill, 'sn'); eaveTiles(f, hall, { sides: 's', pitch: 0.42, hex: '#a9aaa5' }); ridgeEnds(f, hall, { size: 0.55 }); eaveBoards(f, hall, p.gable);
levelBoards(f, hall, hall.plate + 0.5, p.gable); pendant(f, hall, { high: 0.95 });

for (const x of lines(bx)) verse(f, x, hall.Z + 0.31, 0.3, 2.5, { ground: '#1f2422', ink: '#ece8dc', w: 0.25 });
board(f, '極樂殿', { y: hall.y1 + 0.16, z: hall.Z + 0.86, size: 0.42, ground: '#1c1a18', ink: '#efe9da', rim: '#d9d2bf', edge: 0.06, lean: 0.32, weight: 0.12 });

// High base of warm field stone, a broad flight with side stones up its middle, plants along the foot.
const W = 6.3, zf = 5.5, zb = -5.2;
terrace(k, block(W, zf, zb), Y, EVEN, { tone: STONES.warm, w: 0.62, h: 0.34, cap: 0.18, deep: 6, floorHex: '#b9ab8e' });
flight(k, 0, zf, 3.5, Y, 0, { rise: 0.19, tread: 0.33, hex: '#c2beb4', cheek: '#cbc7bd' });
for (const s of [-1, 1]) { lantern(k, s * 2.95, 9.2, 0, 1.28, { hex: '#cfcbc1' }); const f0 = k.at(s * 1.95, 8.75); f0.cyl(0, 0, -0.3, 0.12, 0.3, 0.3, 10, '#4f3429'); f0.cyl(0, 0, 0.12, 0.62, 0.3, 0.55, 10, '#6a4636'); f0.cyl(0, 0, 0.55, 0.56, 0.48, 0.48, 10, '#39443a', { cap: true }); }
k.box(-W, -2.6, -0.5, 0.42, zf + 0.7, zf + 1.6, '#aaa69b', { amt: 0.08 }); stele(k, -4.6, zf + 1.15, 0.42, 1.25, 0.42); k.box(2.6, W, -0.5, 0.22, zf + 1.3, zf + 1.5, '#b3afa4');
for (const [x, z, r] of [[-2.7, 6.0, 0.5], [2.75, 6.1, 0.62], [3.7, 6.2, 0.7], [4.6, 6.1, 0.5], [-5.8, 6.0, 0.45], [5.7, 6.1, 0.42]]) shrub(k, x, z, 0.02, r, r > 0.55 ? '#4a7a35' : '#6a8a3e');
infoBoard(k, 5, 8.6, 0, { w: 1.5, post: '#b5692f', turn: 0 });

await publish(k, {
  id: 'cheongsong-bogwangsa-geungnakjeon', name: '청송 보광사 극락전', en: 'Geungnakjeon Hall of Bogwangsa Temple, Cheongsong', gu: '청송', enGu: 'Cheongsong', ...at, code: '12-0018400000000-37', level: sea + ground(0, 8),
  footprint: [[-7, zb - 0.9], [7, zb - 0.9], [7, 10.2], [-7, 10.2]],
  coll: [[-W, W, zb, zf, Y], walls(hall, Y), ...treads(0, zf, 3.5, Y, 0, { rise: 0.19 }), [-W, -2.6, zf + 0.7, zf + 1.6, 0.42], ...[-1, 1].flatMap(s => [[s * 2.95 - 0.5, s * 2.95 + 0.5, 8.7, 9.7, 3.3], [s * 1.95 - 0.5, s * 1.95 + 0.5, 8.25, 9.25, 0.6]])],
  notes: {
    documented: 'gable roof, eaves with flying rafters in front and single ones behind, bracket sets of two steps, curved beaks in front and arms cut plain behind, a carved wooden pendant on each gable, a base that is high in front (ridge beam inscription of 1615). The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0023220) adds three bays by three, round columns with a slight swelling, slatted doors in the side bays, an octagon lattice in the middle, wind boards cut level at the purlins.',
    seen: 'jade doors with pale paper, dark verse boards, black name board with a white rim, broad flight, field stone base with plants, two lanterns, two bowls, inscribed stone, notice board.',
    estimated: 'bay widths and heights, sets between the columns, outline of the pendant, rear and side walls. Place, heading and the 12.4 by 12 m of the eaves follow the mapped outline, the front looks down the slope. The yard is levelled.',
    left: 'the slope of the base along its left side, the small shrine to the left, the interior.',
  },
});

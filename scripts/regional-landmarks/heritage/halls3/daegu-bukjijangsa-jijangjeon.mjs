// Jijangjeon of Bukjijangsa in Daegu: a single wide bay under a roof twice its width, four bracket steps, square posts that make the bay look like three, props at the corners.
// Run: node scripts/regional-landmarks/heritage/halls3/daegu-bukjijangsa-jijangjeon.mjs
import { DANCHEONG, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, block, flight, shrub, terrace } from '../halls-chungcheong/parts-yard.mjs';
import { doors, plaster } from '../halls-yeongnam/parts-doors.mjs';
import { nameBoard, verse } from '../halls-yeongnam/parts-boards.mjs';
import { lantern } from '../halls-yeongnam/parts-yard.mjs';
import { dragon } from '../halls-south/parts-brackets.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { shutEaves } from '../halls2-east/parts-eaves.mjs';
import { oldTree, stele } from '../houses/parts-yard.mjs';
import { blossomNet, scrolls } from './parts-doors.mjs';
import { EVEN, open, publish, quad, treads, walls } from './parts-site.mjs';

const at = { lat: 35.976444, lon: 128.7151, ry: -0.2086 }, { k, sea, ground } = await open({ ...at, seed: 805, wood: 'painted' });
const Y = 1.45, Y2 = 0.95, f = k.at(0, 0, 0, Y), RED = '#7d3327', JADE = '#2f7460', BLUE = '#5fa9b4', PINK = '#cf9f86';
const p = { ...DANCHEONG, column: RED, beam: '#2f4f66', plaster: PINK, lintel: '#2f5f78', bands: ['#c9a04a', '#b04a38', '#4f9a84'], tongue: ['#2f7360', '#3d5f7c', '#37806a'], arms: ['#3f8a72', '#2f5f78', '#4a9a80'], block: '#b0683f', infill: '#26443c', rafter: '#7a3527', tip: '#5fae90', soffit: '#4f6656', gable: '#8f3a30', barge: '#5b2a20' };

// One bay across the front: two square posts carry no beam, they only divide it into three pairs of leaves.
const POST = 1.02, net = { frame: '#3b4d3f', wood: JADE, paper: '#31463d', panel: '#5b382b', lattice: blossomNet({ gap: 0.2, petals: '#5f9f86', core: '#a9c4a0' }), foot: 0.27, head: 0.14, sill: 0.16, jamb: 0.08, tile: scrolls('#8fc0b0', '#d98a6a') };
const parted = make => ({ draw: (b, w, y0, y1) => {
  const x = w / 2, cuts = [[-x, -POST - 0.11], [-POST + 0.11, POST - 0.11], [POST + 0.11, x]];
  cuts.forEach(([a, c], i) => make(i)(b.at((a + c) / 2, 0), c - a, y0, y1)); for (const s of [-1, 1]) b.box(s * POST - 0.11, s * POST + 0.11, y0 - 0.1, y1 + 0.03, -0.11, 0.13, RED, { skip: 'nb' });
} });
const leaves = i => doors({ ...net, leaves: 2, glow: i === 1 ? [0] : [] }), slats = doors({ leaves: 2, lattice: 'comb', wood: JADE, paper: '#9fc4bd', frame: RED, foot: 0.3, jamb: 0.5, lintel: PINK });
const sky = (b, x0, x1, y0, y1) => { quad(b, x0, x1, y0, y1, 0.02, BLUE); for (const [a, c, d, e] of [[x0 - 0.06, x1 + 0.06, y0 - 0.07, y0], [x0 - 0.06, x1 + 0.06, y1, y1 + 0.07], [x0 - 0.06, x0, y0, y1], [x1, x1 + 0.06, y0, y1]]) b.box(a, c, d, e, 0, 0.06, JADE, { skip: 'n' }); };
const panes = { draw: (b, w, y0, y1) => { plaster({ posts: [0.5], rails: [0.46], wood: RED, tone: '#dfe7e2', low: PINK })(b, w, y0, y1); const m = y0 + (y1 - y0) * 0.46; for (const s of [-1, 1]) sky(b, s * w / 4 - w * 0.19, s * w / 4 + w * 0.19, m + 0.16, y1 - 0.12); } };
const door = m => ({ draw: (b, w, y0, y1) => { plaster({ posts: [0.5], rails: [0.46], wood: RED, tone: '#dfe7e2', low: PINK })(b, w, y0, y1); quad(b, m * w / 4 - w * 0.22, m * w / 4 + w * 0.22, y0 + 0.1, y1, 0.08, '#3a5f52'); doors({ leaves: 1, lattice: 'comb', wood: JADE, paper: BLUE, frame: JADE, foot: 0.4, jamb: 0.03, sill: 0.1, head: 0.2 })(b.at(m * w / 4, 0.08), w * 0.44, y0, y1); } });

const hall = timberHall(f, {
  bx: [5.3], bz: [2.15, 2.15], colH: 2.9, kind: 'paljak', over: [2.35, 1.98], rise: 2.95, r: 0.3, p, sides: 9, split: 0.5, lift: 0.62, pitch: 0.5, rafters: 0.7, props: true,
  set: { steps: 4, out: 0.27, h: 0.255, tongues: ['up', 'up', 'up', 'up', 'blunt'], half: 0.4 }, between: { s: [4], n: [4], e: [1, 1], w: [1, 1] },
  faces: { s: [parted(leaves)], n: [parted(i => (i === 1 ? slats : plaster({ posts: [], rails: [0.46], wood: RED, tone: '#dfe7e2', low: PINK })))], e: [panes, door(1)], w: [door(-1), panes] },
});
shutEaves(f, hall, p.infill); eaveTiles(f, hall, { sides: 'sew', pitch: 0.5, hex: '#a3a5a1' }); ridgeEnds(f, hall, { size: 0.6 });
for (const s of [-1, 1]) dragon(f, s * hall.X, hall.plate + 0.02, hall.Z + 1.0, 0.62, '#4f8f78', { mouth: '#a8402f', eye: '#e8dfc4' });
for (const [x, z] of [[-hall.X, 0.33], [-POST, 0.15], [POST, 0.15], [hall.X, 0.33]]) verse(f, x, hall.Z + z, 0.35, 2.4, { ground: '#2c3a52', ink: '#f1eee4', w: 0.22 });
nameBoard(f, '大雄殿', { y: hall.y1 + 0.02, z: hall.Z + 0.8, size: 0.4, ground: '#23201d', ink: '#efe6c8', frame: '#4b2f25', lean: 0.34 });

// Two steps of the base, then the bank of field stone with the flight, lanterns and shrubs before it.
const W = 4.85, zf = 4.2, zb = -4.1, z2 = 7.2, W2 = 7.2, grey = { tone: STONES.rubble, w: 1.05, h: 0.3, deep: 6 };
terrace(k, block(W, zf, zb), Y, EVEN, { ...grey, cap: 0.16, floorHex: '#b8a98a' }); terrace(k, block(W2, z2, zb - 0.4), Y2, EVEN, { ...grey, cap: 0.12, floorHex: '#a8936c' });
flight(k, 0, zf, 2.2, Y, Y2, { rise: 0.17, tread: 0.34, hex: '#b0a48c' }); flight(k, 0, z2, 2.1, Y2, 0, { rise: 0.19, tread: 0.36, hex: '#aa9c82' }); flight(k, 5.9, z2, 1.5, Y2, 0, { rise: 0.19, tread: 0.36, hex: '#a3957c' });
for (const s of [-1, 1]) lantern(k, s * 3.15, 8.1, 0, 1.0, { hex: '#a9a498', sides: 8 });
for (const [x, z, r, c] of [[-1.75, 7.75, 0.62, '#6f7443'], [1.75, 7.75, 0.6, '#7a7a45'], [-1.7, 6.3, 0.55, '#5f7a3a'], [2.1, 6.4, 0.5, '#6a7d3d'], [4.4, 6.4, 0.5, '#7d7446'], [-4.6, 6.3, 0.55, '#6a7a3f']]) shrub(k, x, z, z > z2 ? 0 : Y2, r, c);
stele(k, -4.7, 8, 0, { w: 0.36, h: 0.95 }); stele(k, -1.5, zf + 0.9, Y2, { w: 0.4, h: 1.25, hex: '#c3b7a0' }); infoBoard(k, -6.1, 8.3, 0, { w: 1.3, post: '#8b8a86' });
oldTree(k, -6.2, 4.6, Y2, { h: 4.4, r: 1.3, girth: 0.16, seed: 8, sunHex: '#a08a45', midHex: '#7a7238', shadeHex: '#4d4d28' });

await publish(k, {
  id: 'daegu-bukjijangsa-jijangjeon', name: '대구 북지장사 지장전', en: 'Jijangjeon Hall of Bukjijangsa Temple, Daegu', gu: '대구 동구', enGu: 'Dong-gu, Daegu', ...at, code: '12-0008050000000-22', level: sea + ground(0, 8),
  footprint: [[-W2 - 0.5, zb - 1], [W2 + 0.5, zb - 1], [W2 + 0.5, 9.1], [-W2 - 0.5, 9.1]],
  coll: [[-W, W, zb, zf, Y], [-W2, W2, zb - 0.4, z2, Y2], walls(hall, Y), ...treads(0, zf, 2.2, Y, Y2, { rise: 0.17, tread: 0.34 }), ...[[0, 2.1], [5.9, 1.5]].flatMap(([x, w]) => treads(x, z2, w, Y2, 0, { rise: 0.19, tread: 0.36 })), [-3.6, -2.7, 7.6, 8.6, 2.8], [2.7, 3.6, 7.6, 8.6, 2.8]],
  notes: {
    documented: 'one bay by two with square posts between the front columns that make it look like three bays, hip and gable roof that is large for the building, bracket sets on and between the columns, dragon heads over them, thin props under the four corners, ridge beam of 1761. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0024741) adds four bracket steps, flower lattice in every front bay, slatted doors at the ends and the rear, a base in two steps.',
    seen: 'jade leaves with scrolls painted on their feet, turquoise panes over pink plaster at the ends, dark boards with white verses, two lanterns, shrubs, bank with a second flight on the right, notice board. The photographs show the name board Daeungjeon, which the hall carried until its old name was found again, and so does the model.',
    estimated: 'which mapped outline is this hall: of those round the official point the one of 10 by 8.2 m has the proportion of the photographs and faces down the slope, it lies 28 m east of the point. Bay widths, heights, sets a side, rear wall, dragon heads drawn at the front corners only. The yard is levelled.',
    left: 'the Buddhist sign on the gables, the twin pagodas and the other halls, the coffered ceiling.',
  },
});

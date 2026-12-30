// Former Samnye pump house, Wanju, 1920s: a small red brick waterworks building above the river. A gabled pavilion stands forward of two
// low wings, brick piers mark every corner, corbelled bands run under the eaves, tall barred windows sit under flat brick arches.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { finish, groundLevel, onEdge } from '../industry/parts-site.mjs';
import { RED, bond } from '../industry/parts-brick.mjs';
import { gableWall, line, pitched } from '../industry/parts-gables.mjs';
import { box, pierce } from '../churches-east/parts-walls.mjs';
import { leaves } from '../churches-east/parts-openings.mjs';
import { COVER, gable } from '../modern-east/parts-roofs.mjs';
import { arborvitae, planter } from '../modern-east/parts-yard.mjs';
import { extendSite, range } from '../works/parts-site.mjs';
import { barredWindow, brickCap, flatArch } from './parts-brickwork.mjs';
import { ramp } from './parts-sheds.mjs';

const { PI } = Math, at = onEdge(35.901663, 127.073212, [3.4, 6.1], [4.9, -6.3], 5.2), { lat, lon, ry } = at;
const k = new Kit({ seed: 221, rough: .84 }), F = .35, WX = 4.55, WZ = 2.05, GX = 2.55, FZ = 4.35, EAVE = 3.35, TOP = 3.75, PEAK = 5.55;
const BRICK = '#7d3c33', TONES = ['#7d3c33', '#864338', '#743730', '#8c4a3f', '#793c35', '#824036'], COPE = '#5c6350', LINE = '#a88b78';
const SHEET = { ...COVER.tin, step: .4, rows: 2, round: .45, lo: '#66705f', hi: '#7d8774', ridge: '#4d5547', under: '#5f5145', edge: '#4a4f42', rw: .3, rh: .12 };
const [gf, gb, gs] = groundLevel(lat, lon, ry, [[0, FZ + 2], [0, -WZ - 2], [WX + 2.6, -.6]]);

/** Brick face with openings: mortar backing with reveals and the bond in front of it. */
function brick(f, x0, x1, y0, y1, holes = [], t = .28) { const P = box((x0 + x1) / 2, y0, x1 - x0, y1 - y0); pierce(f, P, holes, BRICK, { t, reveal: '#6f352e' }); bond(f, P, holes, { h: .15, w: .46, tones: TONES, joint: .02, line: LINE }); }
k.box(-WX - .08, WX + .08, -4, F, -WZ - .08, WZ + .08, '#8d8a81', { skip: 'b' }); k.box(-GX - .08, GX + .08, -4, F, WZ, FZ + .08, '#8d8a81', { skip: 'bn' });

// ---- gabled pavilion: two tall windows, an attic light, piers and a coped gable that ends on kneelers -------------------------------------------
const front = k.at(0, FZ), tall = [[-1, 1.05], [.95, 1.05]].map(([x, w]) => box(x, F + 1.15, w, 2.05));
brick(front, -GX, GX, F, TOP, tall); for (const P of tall) { barredWindow(front, P, { rows: 3, cols: 3 }); flatArch(front, P, { tones: RED }); }
const rake = line([-GX, TOP], [0, PEAK], [GX, TOP]); gableWall(front, -GX, GX, TOP, rake, 0, BRICK, { drop: 0 });
range(12, i => { const y = TOP + i * .15, w = GX * (1 - (y + .15 - TOP) / (PEAK - TOP)); if (w > .1) range(Math.max(1, Math.round(w * 2 / .5)), (j, n = Math.max(1, Math.round(w * 2 / .5))) => front.box(-w + 2 * w * j / n, -w + 2 * w * (j + 1) / n - .015, y, y + .135, 0, .01, TONES[k.rng() * 6 | 0], { skip: 'newtb' })); });
front.box(-.32, .32, 4.35, 4.98, .012, .07, '#d9d5c8', { skip: 'n' }); front.poly([[-.24, 4.43, .074], [.24, 4.43, .074], [.24, 4.9, .074], [-.24, 4.9, .074]], '#5b6f7c', 1); front.box(-.02, .02, 4.43, 4.9, .074, .09, '#d9d5c8', { skip: 'nb' });
for (const s of [-1, 1]) {
  const side = k.at(s * GX, (WZ + FZ) / 2, s * PI / 2), h = (FZ - WZ) / 2; brick(side, -h, h, F, TOP);
  front.box(s * GX - (s > 0 ? .42 : 0), s * GX + (s > 0 ? 0 : .42), F, TOP - .3, 0, .07, TONES[1], { skip: 'nb' }); // corner piers
  brickCap(front, s > 0 ? GX - .5 : -GX - .08, s > 0 ? GX + .08 : -GX + .5, TOP - .3, TONES); brickCap(side, -h, h, TOP - .44, TONES);
  front.beam([0, PEAK + .08, -.05], [s * (GX + .28), TOP - .1, -.05], .42, .2, COPE, { ends: 'q' }); front.beam([0, PEAK - .06, .1], [s * (GX + .1), TOP - .13, .1], .16, .12, TONES[2], { ends: 'q' });
}
pitched(k, { L: [-GX - .22, TOP - .06], R: [0, PEAK + .04], E: [GX + .22, TOP - .06], zf: FZ - .2, zb: -.1, cover: SHEET, thick: .1 });

// ---- wings: lower eaves, parapets on their end gables, one small window each, corbelled band ----------------------------------------------------
gable(k, { X: WX - .2, Z: WZ, top: EAVE, pitch: .72, over: .24, end: 0, cover: SHEET, board: COPE }); const ridge = EAVE + .17 + .72 * WZ;
for (const s of [-1, 1]) {
  const m = s * (GX + WX) / 2, w = WX - GX, f = k.at(m, WZ), P = box(0, F + 1.1, .95, 1.05); brick(f, -w / 2, w / 2, F, EAVE, [P]); barredWindow(f, P, { rows: 2, cols: 3 }); flatArch(f, P, { tones: RED });
  brickCap(f, -w / 2, w / 2, EAVE - .3, TONES); f.box(-w / 2, w / 2, F + .62, F + .74, 0, .05, TONES[2], { skip: 'nb' });
  f.box(s * w / 2 - (s > 0 ? .36 : 0), s * w / 2 + (s > 0 ? 0 : .36), F, EAVE - .3, 0, .08, TONES[3], { skip: 'nb' });
  f.box(s * .72 - .045, s * .72 + .045, F, EAVE - .1, .08, .17, '#b9b3a4', { skip: 'nb' });
}

// ---- end walls: the south one has the entrance under a brick porch hood, the north one a blind arch ------------------------------------------------
for (const s of [-1, 1]) {
  const f = k.at(s * WX, 0, s * PI / 2), door = box(0, F, 1.25, 2.2), roof = line([-WZ, EAVE], [0, ridge + .1], [WZ, EAVE]); brick(f, -WZ, WZ, F, EAVE, s < 0 ? [door] : []); gableWall(f, -WZ, WZ, EAVE, roof, 0, BRICK, { drop: 0 }); bond(f, [[-WZ, EAVE], [WZ, EAVE], [0, ridge + .1]], [], { h: .15, w: .46, tones: TONES, joint: .02, line: LINE });
  for (const e of [-1, 1]) { f.box(e * WZ - (e > 0 ? .36 : 0), e * WZ + (e > 0 ? 0 : .36), F, EAVE - .1, 0, .08, TONES[3], { skip: 'nb' }); brickCap(f, e > 0 ? WZ - .42 : -WZ - .08, e > 0 ? WZ + .08 : -WZ + .42, EAVE - .1, TONES); f.beam([0, ridge + .2, -.08], [e * (WZ + .3), EAVE + .02, -.08], .38, .2, COPE, { ends: 'q' }); }
  if (s > 0) { const P = box(0, F + 1.1, 1, 1.5); f.box(-.5, .5, F + 1.1, F + 2.6, .012, .02, TONES[2], { skip: 'n' }); bond(f.at(0, .02), P, [], { h: .15, w: .4, tones: TONES }); flatArch(f, P, { tones: RED }); continue; }
  leaves(f, 0, F, 1.25, 2.2, { d: .24, hex: '#5d6a5c', panels: [[.05, .42, 'panel'], [.48, .94, 'grid']], lit: true });
  for (const e of [-1, 1]) f.box(e * .9 - .2, e * .9 + .2, F - 1, F + 2.35, 0, .62, TONES[1], { skip: 'nbt' });
  range(4, i => f.box(-1.12 - i * .05, 1.12 + i * .05, F + 2.35 + i * .13, F + 2.35 + (i + 1) * .13 - .012, 0, .64 + i * .05, TONES[i + 1], { skip: 'n' })); f.box(-1.36, 1.36, F + 2.86, F + 2.96, 0, .88, COPE, { skip: 'n' });
  f.box(-.09, .09, F + 2.22, F + 2.33, .25, .43, '#efe2bd', { bucket: 2, skip: 't' }); ramp(f, -.7, .7, F, Math.min(gs, F - .15) + .03, 2.2);
}
// Rear: plain, two blocked windows and the stub of the rising main that went up the slope.
const rear = k.at(0, -WZ, PI); brick(rear, -WX, WX, F, EAVE); brickCap(rear, -WX, WX, EAVE - .3, TONES); for (const x of [-2.6, 0, 2.6]) { const P = box(x, F + 1.1, 1, 1.2); rear.box(x - .5, x + .5, F + 1.1, F + 2.3, .012, .02, '#9b9184', { skip: 'n' }); flatArch(rear, P, { tones: RED }); }
k.beam([1.6, Math.max(gb, F) + .55, -WZ], [1.6, Math.max(gb, F) + .55, -WZ - 1.1], .34, .34, '#5b4a40'); k.cyl(1.6, -WZ - 1.1, -1, Math.max(gb, F) + .75, .2, .2, 8, '#5b4a40', { cap: true });

// ---- yard: a slab on legs before the left wing, an old conifer, a low bed ----------------------------------------------------------------------
{ const g = k.at(-WX + .75, WZ + 1.05); g.box(-.95, .95, F + .78, F + .92, -.45, .45, '#8f8b80', { skip: '' }); for (const x of [-.85, .85]) for (const z of [-.35, .35]) g.box(x - .05, x + .05, -2, F + .78, z - .05, z + .05, '#5a5148', { skip: 'bt' }); g.box(-.93, .93, F + .92, F + 1, -.44, -.38, '#8f8b80'); }
arborvitae(k, WX + 1.6, WZ + 2.2, 6.2, { seed: 4, y: Math.min(0, gf), r: 1.1, clear: 1 }); planter(k, GX + .5, WX + .2, WZ + .5, WZ + 1.3, .42, { hex: '#8a5a4c' });

const entry = await finish(k, { id: 'wanju-samnye-pump-house', name: '완주 구 삼례양수장', en: 'Former Samnye Pump House, Wanju', gu: '완주', lat, lon, ry, code: '79-221, Wanju', near: 1300,
  footprint: [[-6.3, -5.4], [6.3, -5.4], [6.3, 5.3], [-6.3, 5.3]], coll: [[-WX, WX, -WZ, WZ, EAVE], [-GX, GX, WZ, FZ, TOP], [-WX - .65, -WX, -1.1, -.7, 2.6], [-WX - .65, -WX, .7, 1.1, 2.6]],
  known: 'pump house of the 1920s for the water supply of Samnye and Iksan, one storey, 50.58 m2. Flat arches over every opening, bricks laid in level bands above the entrance porch and corners raised like pillars are in the record. The gabled middle with two tall barred windows and an attic light, the low wings and the greenish sheet roof follow the one photograph.',
  guess: 'the photograph shows one side only. The building (about 9 by 6.5 m) stands in the middle of a larger mapped outline (131 m2) and faces down the slope to the river. Porch and door on the south end, the other walls, the pipe, all heights and the planting are estimates. Machinery is not modelled.' });
extendSite(entry, { plat: [{ pts: [[-WX, -.7], [-WX, .7], [-WX - 2.2, .7], [-WX - 2.2, -.7]], slope: [F, -WX, 0, (F - Math.min(gs, F - .15) - .03) / 2.2, 0] }] });

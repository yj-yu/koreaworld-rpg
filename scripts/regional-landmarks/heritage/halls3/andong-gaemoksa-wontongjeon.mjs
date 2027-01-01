// Wontongjeon of Gaemoksa in Andong, 1457: small gable hall with an open boarded porch across its front and plain brackets on the columns only.
// Run: node scripts/regional-landmarks/heritage/halls3/andong-gaemoksa-wontongjeon.mjs
import { bay, quad } from '../halls-chungcheong/parts-doors.mjs';
import { DANCHEONG, timberHall, trunk } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, block, shrub, terrace } from '../halls-chungcheong/parts-yard.mjs';
import { doors, sideDoor } from '../halls-yeongnam/parts-doors.mjs';
import { eaveBoards, eaveTiles } from '../halls2-south/parts-roof.mjs';
import { rafterCeiling, underside } from '../halls2-south/parts-truss.mjs';
import { middles, setRows, shutEaves, strut } from '../halls2-east/parts-eaves.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { vent } from '../gwana-west/parts-base.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { field } from './parts-doors.mjs';
import { EVEN, keep, lines, open, publish } from './parts-site.mjs';

const at = { lat: 36.658016, lon: 128.667955, ry: 0.0246 }, { k, sea, ground } = await open({ ...at, seed: 1457, wood: 'painted' });
const Y = 0.72, H = 2.35, FLOOR = 0.38, PORCH = 1.4, f = k.at(0, 0, 0, Y), bx = [2.2, 2.25, 2.2], bz = [1.9, 1.9, PORCH], RED = '#a4452c', JADE = '#5f8f82', CLAY = '#d8c6a2';
const p = { ...DANCHEONG, column: RED, beam: '#8c3a28', plaster: CLAY, lintel: '#3f7d66', bands: ['#c9a04a', '#b04a34', '#3f6c8a'], tongue: ['#3f8068', '#4b8a72'], arms: ['#4a8a70', '#3f7a64'], lip: '#d8c48a', block: '#b5603c', infill: '#8f9a78', rafter: '#5d7a58', tip: '#8fb58a', soffit: '#8c9474', gable: '#6e4a36', barge: '#52301f', gableWall: CLAY, stone: '#b5aa96' };

const hole = { t: 'open' }, clay = field({ posts: [0.5], rails: [0.42], wood: RED, tone: CLAY }), set = { steps: 1, out: 0.36, h: 0.27, half: 0.4 };
const hall = timberHall(f, {
  bx, bz, colH: H, over: [1.45, 1.65], rise: 2.75, r: 0.18, p, lift: 0.3, pitch: 0.37, rafters: 0.37, double: false, bracketSides: '', set,
  faces: { s: [hole, hole, hole], n: [{ draw: sideDoor({ dw: 0.8, dh: 1.55, lattice: 'grid', wood: RED, bars: JADE, paper: '#b9cabd', tone: CLAY }) }, clay, clay], e: [hole, clay, clay], w: [clay, clay, hole] },
});
setRows(f, hall, p, { ...set, tongues: ['up', 'down'] }, { s: lines(bx) }, { corners: false }); setRows(f, hall, p, { ...set, tongues: ['blunt'] }, { n: lines(bx) }, { corners: false });
middles(bx).forEach(x => strut(f.at(x, hall.Z), H + 0.05, hall.plate - H - 0.05, { hex: '#4b8a72', petals: ['#d08a72', '#d8b46a'], block: p.block, w: 0.36 }));
shutEaves(f, hall, p.infill, 'sn'); eaveTiles(f, hall, { sides: 's', pitch: 0.37, r: 0.075, hex: '#77797a' }); eaveBoards(f, hall, p.gable);

// Porch: boards on a sill with vent holes, rafters in view, the wall behind it with grid lattice leaves, a plain door that shuts its right end.
const zi = hall.Z - PORCH, inner = f.at(0, zi), xs = lines(bx), top = underside({ eave: hall.eave, rise: hall.rise, EZ: hall.EZ }, 0.36);
deck(f, [-hall.X, hall.X], [zi, hall.Z + 0.1], FLOOR, { hex: '#a3764f', gap: 0.33, edges: 's', under: false }); f.box(-hall.X, hall.X, 0.04, FLOOR - 0.16, hall.Z - 0.08, hall.Z + 0.06, '#8f5a3c', { skip: 'nb' }); hollow(f, -hall.X, hall.X, -0.1, 0.05, hall.Z - 0.05);
keep(f, (x, y, z) => z > zi - 0.1, () => rafterCeiling(f, { x0: -hall.X, x1: hall.X, Z: hall.Z, top, plaster: '#a9ad8a', wood: '#5d7a58', pitch: 0.42, w: 0.13 }));
for (const x of middles(bx)) for (const s of [-0.12, 0.12]) vent(f, x + s, 0.14, hall.Z + 0.07, 0.045);
for (const x of xs) { if (Math.abs(x) < hall.X - 0.1) trunk(inner, [[x, 0, 0, 0.18], [x, top(zi) - 0.1, 0, 0.16]], RED, 8); f.beam([x, H - 0.05, hall.Z], [x, H - 0.05, zi], 0.18, 0.26, '#4b8a72', { ends: '' }); }
quad(inner, -hall.X, hall.X, H - 0.42, top(zi), -0.02, CLAY); inner.box(-hall.X, hall.X, H - 0.46, H - 0.26, -0.05, 0.09, p.beam, { skip: 'new' });
const grid = { lattice: 'grid', opt: { gap: 0.15 }, wood: JADE, paper: '#b9cabd', panel: '#4b8070', frame: RED, foot: 0.24, head: 0.04, sill: 0.1 };
middles(bx).forEach((x, i) => doors({ ...grid, leaves: i === 1 ? 4 : 2, jamb: i === 1 ? 0.08 : 0.3, glow: i === 1 ? [1] : [], lintel: CLAY })(inner.at(x, 0.01), bx[i] - 0.34, FLOOR, H - 0.42));
bay(f.at(hall.X, zi + PORCH / 2, Math.PI / 2), PORCH - 0.36, FLOOR - 0.18, H - 0.3, { ...p, paper: '#e4e4da', lattice: '#e4e4da', door: '#d9d9cd', panel: '#4b8a80', motif: '#4b8a80' }, { t: 'door', leaves: 1, lattice: 'slat', foot: 0.24, head: 0.1 });
quad(f.at(hall.X - 0.06, zi + PORCH / 2, -Math.PI / 2), -PORCH / 2 + 0.18, PORCH / 2 - 0.18, FLOOR, H - 0.3, 0, '#dfe1d8');

// Base of field stone under long dressed slabs, two blocks as steps, a post with an inscription beside them.
const W = 4.65, zf = 4.0, zb = -4.1;
terrace(k, block(W, zf, zb), Y, EVEN, { tone: STONES.warm, w: 0.42, h: 0.2, cap: 0.24, deep: 6, floorHex: '#b8ab92' });
k.box(-0.55, 0.55, -0.6, 0.5, zf + 0.02, zf + 0.42, '#c9c4b8', { amt: 0.05 }); k.box(-0.62, 0.62, -0.6, 0.26, zf + 0.42, zf + 0.82, '#bdb7aa', { amt: 0.05 });
k.box(-1.42, -1.1, -0.6, 0.95, zf + 0.45, zf + 0.62, '#cfcabe'); quad(k, -1.3, -1.22, 0.2, 0.82, zf + 0.626, '#6f6a62');
// Yard: slab path between two beds that are edged with roof tiles, a stone trough with taps, clipped bushes.
path(k, 0, 1.15, zf + 0.85, 11.2, 0.04, { irregular: true, step: 1.15, hex: '#b5ab98' });
for (const s of [-1, 1]) {
  const a = s * 0.85, b = s * 4.7, edge = [[a, zf + 1.2], [a, 7.2], [s * 1.6, 7.7], [b, 7.6]];
  k.poly((s > 0 ? [[a, zf + 0.4], [b, zf + 0.4], [b, 7.6], [s * 1.6, 7.7], [a, 7.2]] : [[a, zf + 0.4], [a, 7.2], [s * 1.6, 7.7], [b, 7.6], [b, zf + 0.4]]).map(([x, z]) => [x, 0.05, z]).reverse(), '#a07f58');
  edge.slice(1).forEach(([x1, z1], i) => { const [x0, z0] = edge[i], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.42), g = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)); for (let j = 0; j < n; j++) g.box(j * L / n, (j + 1) * L / n - 0.03, -0.1, 0.13, -0.07, 0.07, '#4d565e', { skip: 'b', amt: 0.2 }); });
  shrub(k, s * 5.3, 5.3, 0, 0.85, '#4b5f35');
}
for (const [x, z, r, c] of [[1.7, 5.6, 0.35, '#a8794a'], [2.8, 6.2, 0.3, '#97723f'], [-2.6, 6.1, 0.32, '#a3834e'], [-3.6, 5.5, 0.35, '#8d7a45']]) shrub(k, x, z, 0.03, r, c);
{ const g = k.at(-3, 9.3); for (const [a, b, c, d] of [[-1.1, 1.1, 0.35, 0.55], [-1.1, 1.1, -0.55, -0.35], [-1.1, -0.9, -0.35, 0.35], [0.9, 1.1, -0.35, 0.35]]) g.box(a, b, -0.4, 0.36, c, d, '#b9b3a6'); quad(g.at(0, 0), -0.9, 0.9, -0.3, 0.2, -0.34, '#8f897d'); g.poly([[-0.9, 0.24, 0.35], [0.9, 0.24, 0.35], [0.9, 0.24, -0.35], [-0.9, 0.24, -0.35]], '#6d7d80'); for (const x of [-0.25, 0.1]) { g.cyl(x, -0.62, -0.3, 0.95, 0.035, 0.03, 6, '#9aa0a2'); g.beam([x, 0.92, -0.62], [x, 0.86, -0.3], 0.05, 0.05, '#9aa0a2'); } for (let i = 0; i < 5; i++) g.box(1.35 + (i % 2) * 0.55, 1.8 + (i % 2) * 0.55, -0.2, 0.05, -0.8 + i * 0.34, -0.5 + i * 0.34, '#5f6a78', { amt: 0.15 }); }

await publish(k, {
  id: 'andong-gaemoksa-wontongjeon', name: '안동 개목사 원통전', en: 'Wontongjeon Hall of Gaemoksa Temple, Andong', gu: '안동', enGu: 'Andong', ...at, code: '12-0002420000000-37', level: sea + ground(0, 7),
  footprint: [[-5.2, -4.7], [5.2, -4.7], [5.2, 8], [1, 11.3], [-4.4, 11.3], [-5.2, 8]],
  coll: [[-W, W, zb, zf, Y], [-hall.X, hall.X, -hall.Z, zi, Y + 5], [-hall.X, hall.X, zi, hall.Z + 0.1, Y + FLOOR], [hall.X - 0.1, hall.X + 0.1, zi, hall.Z, Y + H], ...xs.map(x => [x - 0.18, x + 0.18, hall.Z - 0.18, hall.Z + 0.18, Y + H]), [-0.55, 0.55, zf, zf + 0.42, 0.5], [-0.62, 0.62, zf + 0.42, zf + 0.82, 0.26], [-1.42, -1.1, zf + 0.45, zf + 0.62, 0.95], [-4.1, -1.9, 8.75, 9.85, 0.36], [-0.6, 0.6, zf + 0.85, 11.2, 0.04]],
  notes: {
    documented: 'three bays by three, gable roof, light brackets on the columns only, timbers dated 1457. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0001624) adds the boarded porch, grid lattice in every front bay, four leaves in the middle and two at the sides, plain walls on the other sides with one lattice door in the rear.',
    seen: 'red columns, green brackets and rafters, single eaves, long slabs over field stone, two blocks as steps, inscribed post, slab path, beds edged with roof tiles, stone trough with taps, bushes, a pale door that shuts the right end of the porch.',
    estimated: 'bay widths, heights, depth of the porch, form of the struts between the columns, which bay of the rear has the door. Place, heading and the 9.5 by 8.4 m of the eaves follow the mapped outline. The yard is levelled.',
    left: 'the heated floor, the open ceiling and the altar inside, the small shrine behind the hall.',
  },
});

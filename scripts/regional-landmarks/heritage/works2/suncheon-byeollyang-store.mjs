// Farm cooperative store at Byeollyang, Suncheon, about 1933: a wide timber truss hall under one low gable, wrapped in red painted
// sheets over a concrete base, white leaves in the gable to the yard, slatted vents under the eaves and dormers on the roof.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { finish, groundLevel, onEdge } from '../industry/parts-site.mjs';
import { line, pitched } from '../industry/parts-gables.mjs';
import { canopy, railDoor } from '../industry/parts-stores.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { extendSite, range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { bigLeaves, dormer, ramp, rampFloor, sheets, slats } from './parts-sheds.mjs';

const { PI } = Math, D = 21.8, at = onEdge(34.87289, 127.452545, [-8.1, -10.2], [-12.2, 4.8], D / 2 + .35);
const k = new Kit({ seed: 224, rough: .7 }), X = at.w / 2 - .35, Z = D / 2, OVER = .4, EAVE = 5.7, PEAK = 8.9;
const [gl, gr, sl] = groundLevel(at.lat, at.lon, at.ry, [[-X, Z], [X, Z], [X, 0]]), F = .75, yard = Math.min(gl, gr);
const RED = '#ad3b26', TRIM = '#8d2f20', BASE = '#a4a49d', GREY = { ...COVER.tin, step: .34, rows: 3, round: .5, lo: '#4a4846', hi: '#5f5c58', ridge: '#454341', under: '#5d4a3b', edge: '#3a3431', rw: .4, rh: .1 };
const roofY = line([-X - OVER, EAVE - .2], [0, PEAK], [X + OVER, EAVE - .2]), pitch = (PEAK - EAVE + .2) / (X + OVER);
const front = k.at(0, Z), back = k.at(0, -Z, PI), right = k.at(X, 0, PI / 2), left = k.at(-X, 0, -PI / 2);

// ---- base and cladding in three tiers, corner boards -------------------------------------------------------------------------------
k.box(-X - .12, X + .12, -4, F, -Z - .12, Z + .12, BASE, { skip: 'b', amt: .02, low: .75 });
for (const f of [front, back]) sheets(f, -X, X, [F + .02, F + 1.95, F + 3.7, F + 5.4], x => roofY(x) - .1, { hex: RED, at: [0] });
for (const f of [right, left]) {
  sheets(f, -Z, Z, [F + .02, F + 1.95, F + 3.7], roofY(X) - .14, { hex: RED });
  range(8, i => slats(f, -Z + 1.6 + i * (D - 3.2) / 7, EAVE - .95, .95, .5, { hex: TRIM }));
}
for (const x of [-X, X]) for (const z of [-Z, Z]) k.box(x - .07, x + .07, F, EAVE - .1, z - .07, z + .07, TRIM, { skip: 'bt' });

// ---- gable to the yard: white leaves, canopy, vent, notices on the base; the other gable is closed ----------------------------------------
const gate = -1.9, GW = 4.1, GH = 3.75;
front.poly([[gate - GW / 2 - .1, F, .05], [gate + GW / 2 + .1, F, .05], [gate + GW / 2 + .1, F + GH + .1, .05], [gate - GW / 2 - .1, F + GH + .1, .05]], '#241b18');
bigLeaves(front, gate, F, GW, GH, { run: 1.9, rail: TRIM });
canopy(front, gate - GW / 2 - .5, gate + GW / 2 + .4, F + GH + .75, F + GH + .42, 1.15, { cover: { ...GREY, lo: '#8a3022', hi: '#9d3827', edge: TRIM }, wood: TRIM });
slats(front, 0, PEAK - 1.75, 2, .6, { hex: TRIM }); slats(back, 0, PEAK - 1.75, 2, .6, { hex: TRIM });
ramp(front, gate - GW / 2 - .7, gate + GW / 2 + .7, F, yard + .04, 4.6);
for (const s of [-1, 1]) front.box(gate + s * (GW / 2 + .3) - .1, gate + s * (GW / 2 + .3) + .1, F, F + 1, .25, .45, '#2f2d2c', { skip: 'b' }); // guard posts beside the opening
for (const [x, w, c] of [[5.1, .5, '#d9d4c8'], [5.75, .4, '#cfc6b0']]) front.box(x, x + w, F + .5, F + 1.1, .04, .07, c, { skip: 'n' });

// ---- side door with a short canopy, a sheet hatch and the eave line --------------------------------------------------------------------
railDoor(right, -.6, 1.7, 2.3, { y: F, tones: ['#7a3a2c', '#6c3327', '#8a4433'], rail: TRIM });
canopy(right, -1.9, .8, F + 3, F + 2.72, 1.05, { cover: { ...GREY, lo: '#8a3022', hi: '#9d3827', edge: TRIM }, wood: TRIM }); ramp(right, -1.7, .5, F, Math.min(sl, F - .1), 1.1);
slats(right, -7.4, F + 1.6, .8, .9, { hex: TRIM }); slats(left, 3.4, F + 1.6, .8, .9, { hex: TRIM });
for (const f of [right, left]) range(12, i => { const x = -Z + .4 + i * (D - .8) / 11; strut(f, [x, EAVE - .28, .02], [x, EAVE - .4, OVER - .06], .09, '#5d3a2c'); });

// ---- roof of small corrugated sheets with four dormers a side ------------------------------------------------------------------------------
pitched(k, { L: [-X - OVER, EAVE - .2], R: [0, PEAK], E: [X + OVER, EAVE - .2], zf: Z + .45, zb: -Z - .45, cover: GREY, barge: RED, board: .3, thick: .1 });
for (const s of [1, -1]) range(3, i => dormer(k.at(s * X * .52, 0, s * PI / 2, roofY(X * .52) + .02), -6.6 + i * 6.6, { pitch, cover: GREY, hex: RED, w: 1.25, h: .7 }));
strut(front, [X - .4, EAVE + .4, .1], [X - .4, EAVE + .1, .75], .05, '#8e9294'); front.box(X - .55, X - .25, EAVE - .04, EAVE + .1, .6, .95, '#c9c6b8', { skip: '' }); front.poly([[X - .52, EAVE - .05, .63], [X - .28, EAVE - .05, .63], [X - .28, EAVE - .05, .92], [X - .52, EAVE - .05, .92]], '#e8dfc4', 2); // yard lamp

const entry = await finish(k, { id: 'suncheon-byeollyang-store', name: '순천 별량농협 창고', en: 'Byeollyang Farm Cooperative Store, Suncheon', gu: '순천', enGu: 'Suncheon', lat: at.lat, lon: at.lon, ry: at.ry, code: '79-224, Suncheon', near: 1500,
  footprint: rect(-X - .6, X + .6, -Z - .6, Z + 1), coll: [[-X, X, -Z, Z, EAVE]],
  known: 'store of about 1933 built when a financial cooperative opened here, one storey of 330.58 m2, timber trusses without inner columns, boarded walls covered with corrugated sheets, and dormers for light and air. Red sheets in tiers on a concrete base, white leaves under a canopy in the gable, small vents in a row under the eaves and the side door follow the two photographs.',
  guess: 'plan from the mapped outline (349 m2 with eaves). Which gable faces west, heights, the number of dormers and vents, the closed east gable and the north side are estimates. The timber structure inside is not modelled.' });
extendSite(entry, { plat: [rampFloor(gate - GW / 2 - .7, gate + GW / 2 + .7, Z, F, yard + .04, 4.6)] });

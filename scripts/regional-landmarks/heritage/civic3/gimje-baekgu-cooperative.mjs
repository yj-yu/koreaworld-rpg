// Former Baekgu Financial Cooperative, Gimje: a small roughcast office under a rusted sheet roof whose gable tips are cut by short
// hips, with a gabled entrance standing out to the road, tall windows of many panes and boarded gables with louvres.
import { addBox, addStrut, bar, jitter, panel, shade, steps } from '../../../lib/honam-kit.mjs';
import { courses } from '../modern-west/parts-walls.mjs';
import { drawOpening, holeOf, row } from '../modern-west/parts-openings.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { cutGable, gableField } from '../civic-east/parts-roofs.mjs';
import { slatLight } from '../civic-east/parts-fittings.mjs';
import { gateLeaf } from '../civic-east/parts-gate.mjs';
import { face } from '../civic-west/parts-front.mjs';
import { anchor, publish, sides, start } from './parts-site.mjs';

const k = start(26), b = k.b, CAST = 0xa6a39a, SMOOTH = 0xc6c4bd, GREEN = 0x6d817b, BOARD = '#77877f', STEEL = 0x85898c, X = 7, Z = 3.95, TOP = 4.35, PX = -2.15, PW = 1.85, PZ = Z + 1.65, FLOOR = .3;
// Pebble dash: small patches of changing grey; the foot is smoother and stained by damp.
const cast = { hex: CAST, row: .42, run: .95, amount: .075, bond: .02 }, foot = { hex: 0xaaa69b, row: .52, run: 1.5, amount: .1, bond: -.1 };
const tall = { y: 1.45, w: .88, h: 2.25, cols: 3, rows: 6, meet: .5, frame: GREEN, depth: .1, lit: .12, wallHex: SMOOTH };
const RUST = { ...COVER.tin, step: .6, rows: 3, lo: '#553229', hi: '#6a4136', ridge: '#48291f', under: '#8c7a66', edge: '#5c5a52' };

/** Roughcast wall with a smooth foot, a band below the sills and a flat frieze under the eave. */
function rough(f, a, c, O) {
  const D = O.filter(o => o.kind === 'door'), W = O.filter(o => o.kind !== 'door'), split = 1.12;
  courses(b, f, a, c, FLOOR, split, { ...foot, holes: D.map(o => [o.u - o.w / 2, o.u + o.w / 2, o.y, split]) });
  courses(b, f, a, c, split, 3.95, { ...cast, holes: O.map(holeOf) }); for (const o of O) drawOpening(b, f, o); courses(b, f, a, c, 3.95, TOP, { ...cast, hex: SMOOTH, row: .5, run: 3 });
  bar(b, f, a, c, -3, FLOOR, 0, .06, 0x99958b); bar(b, f, a, c, 3.9, 3.99, 0, .05, SMOOTH);
  const cuts = [a, ...D.flatMap(o => [o.u - o.w / 2, o.u + o.w / 2]), c]; for (let i = 0; i < cuts.length; i += 2) bar(b, f, cuts[i], cuts[i + 1], split - .03, split + .06, 0, .05, SMOOTH);
  for (const o of W) { bar(b, f, o.u - .58, o.u + .58, o.y - .12, o.y, 0, .09, SMOOTH); for (const s of [-1, 1]) bar(b, f, o.u + s * .49 - .05, o.u + s * .49 + .05, o.y, o.y + o.h, -.06, .03, GREEN); }
}
/** Boarded gable field with posts, a tie beam on small brackets and a pair of louvres. */
function gable(f, line, y, u = 0, h = .85) {
  const at = (v, h, d) => f(u + v, h, d), P = gableField(line, TOP); face(b, at, P, .01, 0xb0afa7);
  bar(b, at, line[0][0] + .1, line.at(-1)[0] - .1, TOP + .02, TOP + .16, 0, .07, GREEN);
  for (const v of [-.72, .72]) bar(b, at, v - .05, v + .05, TOP + .16, y + h + .1, 0, .05, GREEN);
  for (const v of [-.72, 0, .72]) addStrut(b, at(v, TOP - .12, .02), at(v, TOP + .1, .16), .035, GREEN);
  for (const s of [-1, 1]) slatLight(b, at, Math.min(s * .06, s * .6), Math.max(s * .06, s * .6), y, y + h, { slat: 0x59685f, dark: 0x22221f });
  bar(b, at, -.72, .72, y - .1, y, 0, .07, GREEN); bar(b, at, -.72, .72, y + h, y + h + .1, 0, .07, GREEN); bar(b, at, -.05, .05, y, y + h, 0, .07, GREEN);
}

// ---- office ----
const S = sides(-X, X, -Z, Z), P = sides(PX - PW, PX + PW, Z, PZ);
rough(S.front, -X, PX - PW, row([-6.05, -4.5], tall)); rough(S.front, PX + PW, X, row([1.05, 2.9, 4.75], tall));
rough(S.left, -Z, Z, row([.65, 2.25], tall)); rough(S.right, -Z, Z, row([-2, 0, 2], tall));
rough(S.back, -X, X, [...row([-5, -3, 3, 5], tall), { kind: 'door', u: 0, y: FLOOR, w: 1, h: 2.2, leaves: 1, hex: 0x6f6458, glass: .3, wallHex: SMOOTH }]);
const main = cutGable(k, { X, Z, top: TOP, pitch: .66, over: .5, end: .5, cut: 1.15, hipPitch: .8, cover: RUST, board: BOARD });
for (const f of [S.left, S.right]) gable(f, main.line, 5.05);

// ---- entrance: its own gable, steel doors under a lattice light, a thin canopy on brackets ----
rough(P.left, Z, PZ, []); rough(P.right, -PZ, -Z, []);
{
  const f = P.front, w = 1.9, h = 3.2, D = { kind: 'door', u: PX, y: FLOOR, w, h, leaves: 1, hex: 0x26292a, depth: .22, wallHex: SMOOTH };
  rough(f, PX - PW, PX + PW, [D]);
  const at = (u, y, d) => f(PX + u, y, d - .2), split = FLOOR + 2.45;
  // Right leaf shut, left leaf standing ajar over the dark room.
  bar(b, at, .02, w / 2 - .04, FLOOR + .03, split, 0, .06, STEEL); for (const y of [.75, 1.6]) bar(b, at, .1, w / 2 - .12, FLOOR + y, FLOOR + y + .03, .06, .08, shade(STEEL, .8));
  const q = [at(-w / 2 + .04, FLOOR + .03, .04), at(-w / 2 + .34, FLOOR + .03, -.6 + .62), at(-w / 2 + .34, split, .02), at(-w / 2 + .04, split, .04)]; b.pushQuad(0, ...q, shade(STEEL, .75));
  bar(b, at, .1, .16, FLOOR + 1.05, FLOOR + 1.3, .06, .11, 0x3b3e40);
  bar(b, at, -w / 2, w / 2, split, split + .1, 0, .14, GREEN); panel(b, at, -w / 2, w / 2, split + .1, FLOOR + h, .02, 0x77827e, 2);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const u = -w / 2 + .08 + i * (w - .16) / 11, y0 = split + .12, y1 = FLOOR + h - .02, v = Math.max(-w / 2 + .02, Math.min(w / 2 - .02, u + s * .5)), t = Math.abs(v - u) / .5; addStrut(b, at(u, y0, .05), at(v, y0 + (y1 - y0) * t, .05), .013, GREEN); }
  for (const s of [-1, 0, 1]) bar(b, at, s * (w / 2 - .04) - .05, s * (w / 2 - .04) + .05, s ? FLOOR : split, FLOOR + h, 0, .16, GREEN);
  const y = 3.72, out = .75; for (let i = 0; i < 11; i++) { const a = PX - 1.55 + i * .282; b.pushQuad(0, f(a, y - .14, out), f(a + .282, y - .14, out), f(a + .282, y, .02), f(a, y, .02), jitter(b, i % 2 ? 0x707b73 : 0x5d6761, .06)); }
  b.pushQuad(0, f(PX - 1.55, y - .03, .02), f(PX + 1.55, y - .03, .02), f(PX + 1.55, y - .17, out), f(PX - 1.55, y - .17, out), 0x4a4f4a); bar(b, f, PX - 1.55, PX + 1.55, y - .2, y - .12, out - .04, out + .02, GREEN);
  for (const s of [-1.3, 1.3]) { addStrut(b, f(PX + s, 2.95, .03), f(PX + s, y - .18, out - .08), .035, GREEN); addStrut(b, f(PX + s, y - .1, .03), f(PX + s, y - .19, out - .05), .03, GREEN); }
  bar(b, f, PX + 1.08, PX + 1.5, 1.28, 1.48, 0, .03, 0x2b2c2c); // plate of the registered heritage, without its text
  steps(b, { u: PX, w: 2.7, edge: PZ + .08, y0: 0, y1: FLOOR, n: 2, tread: .36, hex: 0xa19c92 });
  const len = (PZ + .2) / 2, roof = cutGable(k.at(PX, PZ - len, -Math.PI / 2), { X: len, Z: PW, top: TOP, pitch: 1.02, over: .42, end: .5, cut: .62, hipPitch: .95, cover: { ...RUST, step: .5 }, board: BOARD, ends: 'r' });
  gable(f, roof.line, 4.68, PX, .66);
}
// Holes of the sheet roof, where the pale boards under it lie open, left of the entrance and at the right end.
for (const [x0, x1, t0, t1, n] of [[-6.2, -4.5, .1, .82, 6], [.35, .95, .06, .4, 3]]) for (let i = 0; i < n; i++) {
  const p = (x, t) => { const z = (Z + .5) * (1 - t); return [x, main.height(z) + .035, z]; }, a = t0 + (t1 - t0) * i / n, c = a + (t1 - t0) / n * .9, e = b.rng() * .25;
  b.pushQuad(0, p(x0 + e, a), p(x1 + e, a), p(x1 + e, c), p(x0 + e, c), jitter(b, 0x978a76, .14));
}
// Gate at the left end: rendered pier, a rusty leaf of iron bars standing open to the yard.
addBox(b, -7.75, -7.3, -2, 1.85, Z - .1, Z + .35, CAST); addBox(b, -7.82, -7.23, 1.85, 1.98, Z - .17, Z + .42, SMOOTH); addBox(b, -10.3, -9.9, -2, 1.85, Z - .1, Z + .3, 0x7d776c);
gateLeaf(b, [-7.8, Z + .1], [-9.1, Z - .9], { h: 1.75, iron: 0x6a4a3c });

const MAP = 1.782;
await publish(k, {
  id: 'gimje-baekgu-cooperative', town: 'gimje', record: '79-0001860000000-35', name: '김제 구 백구금융조합', en: 'Former Baekgu Financial Cooperative, Gimje',
  ...anchor([35.878923, 126.944122], MAP, [.3, .65], MAP),
  footprint: [[-7.6, -4.5], [7.6, -4.5], [7.6, 4.6], [.2, 4.6], [.2, 6.2], [-4.5, 6.2], [-4.5, 4.6], [-7.6, 4.6]],
  coll: [[-X, X, -Z, Z, 6], [PX - PW, PX + PW, Z, PZ, 6], [-7.75, -7.3, Z - .1, Z + .35, 1.9]],
  documented: 'Small cooperative of the colonial period with a T-shaped plan, the entrance standing out, a sheet metal roof and 119.83 m2 on one storey. Cut gables, louvres, windows, canopy, gate and the open patches of the roof follow the photographs, the outline and heading the regional map.',
  estimated: 'that the entrance faces the road in the east (read from the map), heights, the rear and the right end.',
});

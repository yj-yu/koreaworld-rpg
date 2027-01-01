// Upper station of the Eoreumgol valley cable car, Miryang, about 1,020 m up.
// Published: 1,751 m line opened 2012, two 50-person cabins, upper stop at 1,020 m, timber walk to the
// Noksandae lookout (news-wa.com 2026-12-07). Plan from aerial views (Esri World Imagery,
// viewed only): flat grey roofed hall, open cable dock with a pale cross beam on the valley side,
// a narrow lower roof along the east, a small annex and an angled view deck to the south-west.
// Estimated: heights, floors, cladding, windows, cabin shape and colours, first support.
// Frame: +z uphill toward the ridge walk, -z down the line; origin at the old map pivot.
import { createLeveled, addBox, addStrut, lathe, ribbon, walls, slab, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, glazing, rail, bench, floor, steps, tone } from './parts.mjs';

export const F = { ry: .268 };
const PANEL = 0xbfc2bb, CONC = 0xa29d94, ROOF = 0x66756e, EASTROOF = 0x48605f, PALE = 0xbdb69f, DARK = 0x3a4043, STEEL = 0x8b9396, WOOD = 0x93704e, RED = 0xb9483a;
const P = 7.1, EAVE = 13.4, CX = -12.65, DX = 7.35, Z0 = -18.3, ZI = -10;
const HALL = [[-20, ZI], [2, ZI], [2, 9.4], [-16.6, 9.4]], BOX = [[-23.4, -6.5], [-19.7, -6.5], [-17.1, 8.2], [-21.3, 8.2]];
const DECK = [[-40.3, 2.6], [-23.6, -2.8], [-21.3, 8.2], [-16.6, 9.4], [2, 9.4], [2.3, 12.9], [-21.3, 19.1], [-30.8, 21]];

/** Large tram cabin with its hanger and carriage; rope at y. */
function cabin(L, x, z, y, body) {
  const { b, d } = L, w = 1.35, l = 2.6, y0 = P + .02, ring = [[-w, -l + .5], [-w + .45, -l], [w - .45, -l], [w, -l + .5], [w, l - .5], [w - .45, l], [-w + .45, l], [-w, l - .5]];
  const lv = [[.9, 0], [1, .3], [1, 1.05], [.98, 2.2], [.94, 2.5]], hex = [DARK, body, 0x51656f, 0xe0dfd8];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const p = ring[i], q = ring[(i + 1) % 8], [r, u] = lv[k], [s, v] = lv[k + 1]; b.pushQuad(0, [x + p[0] * r, y0 + u, z + p[1] * r], [x + q[0] * r, y0 + u, z + q[1] * r], [x + q[0] * s, y0 + v, z + q[1] * s], [x + p[0] * s, y0 + v, z + p[1] * s], hex[k], [p[0] + q[0], .05, (p[1] + q[1]) / 2]); }
  for (const [u, n, h] of [[2.5, 1, 0xd8d8d2], [0, -1, DARK]]) for (let i = 1; i < 7; i++) b.pushTri(0, ...[0, i, i + 1].map(j => [x + ring[j][0] * .93, y0 + u, z + ring[j][1] * .93]), h, [0, n, 0]);
  for (const s of [-1, 1]) { for (let t = -1.5; t <= 1.6; t += 1) addBox(d, x + s * (w - .01), x + s * (w + .02), y0 + 1.05, y0 + 2.2, z + t - .04, z + t + .04, 0xe0dfd8); ribbon(d, [[x + s * (w + .015), y0 + .8, z - l + .5], [x + s * (w + .015), y0 + .8, z + l - .5]], .12, 0xe8e4d8); }
  addBox(d, x - .04, x + .04, y0 + 1.05, y0 + 2.2, z - l - .03, z - l + .03, 0xe0dfd8);
  for (const s of [-1, 1]) addStrut(b, [x + s * .75, y0 + 2.45, z], [x, y0 + 4.2, z], .07, STEEL); addStrut(b, [x, y0 + 4.1, z], [x, y - .1, z], .11, STEEL);
  addBox(b, x - .42, x + .42, y - .02, y + .3, z - 1.7, z + 1.7, DARK, 0, { bottom: true }); for (let i = 0; i < 6; i++) addBox(d, x - .5, x + .5, y + .02, y + .34, z - 1.5 + i * .6 - .16, z - 1.5 + i * .6 + .16, 0x2a2d2f);
}

/** Flat slab with an edge band. */
function plate(b, ring, y0, y1, hex, edgeHex) { walls(ring, e => e.quad(b, 0, e.len, y0, y1, 0, edgeHex)); slab(b, ring, y1, hex); slab(b, ring, y0, tone(edgeHex, .7), { down: true }); }

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .74, metal: .06 }, emissive: [1, .82, .55], seed: 51 });
  place(L, F, L => {
    const { b, d } = L;
    // Hall on a tall concrete base that follows the slope.
    walls(HALL, (e, i) => {
      e.quad(b, 0, e.len, -15, P, 0, CONC); e.bar(b, 0, e.len, P - .3, P, 0, .25, tone(CONC, 1.12)); for (let y = -8; y < P; y += 1.6) e.quad(d, 0, e.len, y, y + .04, .012, tone(CONC, .8));
      if (i !== 2) for (let k = 0; k <= 4; k++) { const s = Math.min(e.len - .6, k * e.len / 4); e.bar(b, s, s + .6, -15, P - .3, 0, .35, tone(CONC, .92)); }
      e.quad(b, 0, e.len, P, EAVE, 0, PANEL);
      if (i === 1) { glazing(L, e, { s0: 1.2, s1: e.len - 1.2, y0: P + 1, y1: P + 3.4, n: 7, o: .04, lit: j => j % 3 === 1, rows: [.7] }); for (const s of [4, 10, 16]) glazing(L, e, { s0: s - 1.3, s1: s + 1.3, y0: 2.4, y1: 4, n: 2, o: .03, rows: [] }); }
      if (i === 2) { glazing(L, e, { s0: 1.4, s1: e.len - 1.4, y0: P + .03, y1: P + 3.5, n: 9, o: .04, lit: j => j > 0 && j < 8 && j !== 4, rows: [.7] }); e.bar(b, 1, e.len - 1, P + 3.55, P + 3.8, 0, 1.5, tone(ROOF, .8)); e.bar(b, 6, 13, P + 4.3, P + 5.2, 0, .12, 0x46565c); }
      if (i === 3) glazing(L, e, { s0: .8, s1: 4, y0: P + 1, y1: P + 3.4, n: 2, o: .04, rows: [.7] });
      for (let s = 1.2; s < e.len; s += 1.2) e.quad(d, s, s + .025, P + 3.9, EAVE, .011, tone(PANEL, .8));
    });
    plate(b, [[-20.5, -12.3], [-3.5, -12.3], [-3.5, 9.9], [-16.9, 9.9]], EAVE, EAVE + .55, ROOF, tone(ROOF, .75)); for (let z = -11; z < 9; z += 2.2) d.pushQuad(0, [-19 + (z + 12.3) * .14, EAVE + .57, z], [-19 + (z + 12.3) * .14, EAVE + .57, z + .05], [-3.6, EAVE + .57, z + .05], [-3.6, EAVE + .57, z], tone(ROOF, .86), [0, 1, 0]);
    for (const [x, z] of [[-14, 4], [-9, 4]]) { addBox(b, x - .9, x + .9, EAVE + .5, EAVE + 1.5, z - .7, z + .7, STEEL); for (let k = 0; k < 3; k++) addBox(d, x - .8, x + .8, EAVE + .7 + k * .22, EAVE + .8 + k * .22, z + .7, z + .74, DARK); }
    // Closed east wing beside the dock, with a lower roof along the whole side.
    const wing = [[-5.3, -18.6], [2, -18.6], [2, ZI], [-5.3, ZI]]; walls(wing, (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, -17, P, 0, CONC); e.quad(b, 0, e.len, P, EAVE - .7, 0, PANEL); e.bar(b, 0, e.len, P - .3, P, 0, .25, tone(CONC, 1.12)); if (i === 0) glazing(L, e, { s0: 1, s1: 6.3, y0: P + 1, y1: P + 3.4, n: 4, o: .04, lit: j => j === 1, rows: [.7] }); if (i === 1) glazing(L, e, { s0: 1, s1: 7.6, y0: P + 1, y1: P + 3.4, n: 4, o: .04, rows: [.7] }); });
    plate(b, [[-3.5, -18.95], [2.45, -18.95], [2.45, 9.9], [-3.5, 9.9]], EAVE - .7, EAVE - .3, EASTROOF, PALE); addBox(b, -5.4, -3.5, EAVE - .7, EAVE - .3, -18.95, -12.3, EASTROOF, 0, { bottom: true });

    // Dock open to the valley: pit, platforms, back wall, wheels; pale beam across the front.
    b.pushQuad(0, [CX - DX, -17, Z0], [CX - DX, 2.8, Z0], [CX + DX, 2.8, Z0], [CX + DX, -17, Z0], CONC, [0, 0, -1]); for (const s of [0, 4.7, 9.4, 14.1]) addBox(b, CX - DX + s, CX - DX + s + .6, -17, 2.7, Z0 - .35, Z0, tone(CONC, .92));
    floor(b, CX - DX, CX + DX, Z0, ZI, 2.8, 0x77736c); b.pushQuad(0, [CX - DX, 2.8, ZI - .02], [CX + DX, 2.8, ZI - .02], [CX + DX, EAVE, ZI - .02], [CX - DX, EAVE, ZI - .02], 0x8b8d8a, [0, 0, -1]);
    addBox(b, -20.3, -20, -15, EAVE, Z0, ZI, PANEL); b.pushQuad(0, [-20, 2.8, Z0], [-20, 2.8, ZI], [-20, EAVE, ZI], [-20, EAVE, Z0], 0xa9a8a1, [1, 0, 0]); b.pushQuad(0, [-5.31, 2.8, Z0], [-5.31, 2.8, ZI], [-5.31, EAVE - .7, ZI], [-5.31, EAVE - .7, Z0], 0xa9a8a1, [-1, 0, 0]);
    addBox(b, -20.6, -5, EAVE - .1, EAVE + .55, -18.7, -15.7, PALE, 0, { bottom: true }); addBox(b, -20.6, -19.8, EAVE - .1, EAVE + .55, -15.7, -12.3, PALE, 0, { bottom: true }); addBox(b, -5.4, -4.8, EAVE - .1, EAVE + .55, -15.7, -12.3, PALE, 0, { bottom: true });
    for (const [p, q] of [[-1.3, 1.3], [4.6, 7.2], [-7.2, -4.6]]) { addBox(b, CX + p, CX + q, 2.8, P, Z0 + .4, ZI, CONC); ribbon(b, [[CX + p, P - .1, Z0 + .38], [CX + q, P - .1, Z0 + .38]], .2, 0xd2ab35); }
    for (const s of [-1, 1]) { const x = CX + s * 2.95; rail(b, [[CX + s * 7, P, Z0 + .5], [CX + s * 4.7, P, Z0 + .5]], { hex: 0xd2ab35, gap: 1.2 }); addBox(b, x - 1.1, x + 1.1, P, P + 2.6, ZI - .1, ZI - .04, 0x50636c);
      lathe(b, x, -11.6, [[.9, 12.35], [1.15, 12.45], [1.15, 12.65], [.9, 12.75]], DARK, { sides: 14 }); addBox(b, x - .5, x + .5, 11.85, 12.15, Z0 - .9, Z0 + 1.1, DARK, 0, { bottom: true }); addBox(b, x - .14, x + .14, 12.1, EAVE, Z0 - .2, Z0 + .1, STEEL); }
    rail(b, [[CX - 1.2, P, Z0 + .5], [CX + 1.2, P, Z0 + .5]], { hex: 0xd2ab35, gap: 1.2 }); for (const x of [-6, 0, 6]) b.pushQuad(GLOW, [CX + x - .5, EAVE - .12, -11.3], [CX + x + .5, EAVE - .12, -11.3], [CX + x + .5, EAVE - .12, -10.9], [CX + x - .5, EAVE - .12, -10.9], 0xf0e2c0, [0, -1, 0]);
    cabin(L, CX + 2.95, -15.2, 12.2, RED);
    // Track and haul ropes to the first support.
    const T = [-36.5, 1.6], k = z => (z - Z0) / (T[0] - Z0), ry = z => z > Z0 ? 12.2 : 12.2 + (T[1] - 12.2) * k(z) - 1.8 * k(z) * (1 - k(z));
    for (const s of [-1, 1]) for (const [o, h] of [[-.3, 0], [.3, 0], [0, -.35]]) { const pts = [ZI - .2, Z0, -23, -27.5, -32, T[0]].map(z => [CX + s * 2.95 + o, ry(z) + h, z]); ribbon(b, pts, .1, 0x44494b); ribbon(b, pts, .1, 0x44494b, { across: [1, 0, 0] }); }
    for (const s of [-1, 1]) { addBox(b, CX + s * 4 - .9, CX + s * 4 + .9, -20, -15.6, T[0] - .9, T[0] + .9, CONC); addStrut(b, [CX + s * 4, -16, T[0]], [CX + s * 2.8, 1.2, T[0]], .3, STEEL); for (const z of [-1, 1]) ribbon(d, [[CX + s * 3.9, -15, T[0]], [CX - s * 3.1, -6, T[0]]], .14, STEEL); addBox(b, CX + s * 2.95 - .6, CX + s * 2.95 + .6, T[1] - .35, T[1] - .06, T[0] - 1.3, T[0] + 1.3, DARK, 0, { bottom: true }); }
    addBox(b, CX - 4, CX + 4, .7, 1.25, T[0] - .28, T[0] + .28, STEEL, 0, { bottom: true }); for (const y of [-6, -13]) addBox(b, CX - 3.8, CX + 3.8, y - .18, y + .18, T[0] - .15, T[0] + .15, STEEL, 0, { bottom: true });

    // Small annex between hall and deck, white edge round a teal roof.
    walls(BOX, (e, i) => { e.quad(b, 0, e.len, -9, P, 0, CONC); e.quad(b, 0, e.len, P, P + 3.5, 0, PANEL); if (i === 3) glazing(L, e, { s0: 2, s1: e.len - 1, y0: P + .1, y1: P + 2.7, n: 6, o: .04, lit: j => j === 2, rows: [.8] }); if (i === 2) glazing(L, e, { s0: .8, s1: e.len - .8, y0: P + .1, y1: P + 2.7, n: 2, o: .04, rows: [.8] }); e.bar(b, 0, e.len, P + 3.3, P + 3.85, -.3, .15, 0xdadcd6); }); slab(b, BOX, P + 3.5, EASTROOF);

    // View deck on posts over the slope, level with the hall floor.
    plate(b, DECK, P - .35, P, 0xaaa58c, 0xcfd0c8); walls(DECK, (e, i) => { if (i > 0 && i < 4) return; const n = Math.round(e.len / 3.6); for (let j = 0; j <= n; j++) { const p = e.p(Math.min(e.len - .2, Math.max(.2, j * e.len / n)), 0, -.35); addBox(b, p[0] - .15, p[0] + .15, i === 0 || i === 7 ? -9 : -1, P - .3, p[2] - .15, p[2] + .15, 0x7c7f79); } });
    for (const pts of [[DECK[1], DECK[0], DECK[7], [-26.6, 20.1]], [[-22.4, 19.2], DECK[6], DECK[5]]]) rail(b, pts.map(([x, z]) => [x * .995, P, z * .99]), { hex: 0xd4d6d0, gap: 2 });
    for (let i = 1; i < 26; i++) { const x = -40 + i * .9; if (x < -23) { const t = (x + 40.3) / 9.5, zb = t < 1 ? 2.6 + 18.4 * t : 21 - (x + 30.8) * .2, za = 2.6 - (x + 40.3) * .323; d.pushQuad(0, [x, P + .008, za], [x, P + .008, zb], [x + .03, P + .008, zb], [x + .03, P + .008, za], 0x8b8670, [0, 1, 0]); } }
    for (const [x, z] of [[-34.5, 5], [-30.5, 3.6], [-26.6, 1.5], [-33, 9.4], [-26, 7.4], [-25, 12.2], [-29.6, 14.4]]) { addBox(b, x - .5, x + .5, P + .68, P + .76, z - .95, z + .95, WOOD, 0, { bottom: true }); addBox(b, x - .09, x + .09, P, P + .7, z - .6, z + .6, 0x5c5143); for (const s of [-1, 1]) addBox(b, x + s * .95 - .18, x + s * .95 + .18, P + .38, P + .45, z - .95, z + .95, WOOD, 0, { bottom: true }); for (const s of [-1, 1]) for (const v of [-.7, .7]) addBox(d, x + s * .95 - .04, x + s * .95 + .04, P, P + .4, z + v - .04, z + v + .04, 0x5c5143); }
    for (const x of [-12, -4]) bench(L, x, 12.2, P); steps(b, -26.4, -22.6, 20, 21.6, P - .9, P - .04, 4, 0x8a8570, 2);
    for (const [x, z] of [[-37.5, 6.4], [-32.4, 17.6]]) { addStrut(b, [x, P, z], [x, P + 1.15, z], .06, STEEL); addBox(b, x - .16, x + .16, P + 1.15, P + 1.45, z - .28, z + .28, 0x52727c, 0, { bottom: true }); }
    addBox(b, -28.7, -27.3, P, P + 1.5, 9.6, 10, 0x8f8b84); b.pushQuad(0, [-28.55, P + .3, 10.01], [-27.45, P + .3, 10.01], [-27.45, P + 1.35, 10.01], [-28.55, P + 1.35, 10.01], 0xc6c2b8, [0, 0, 1]); // blank marker stone
    // Lower roofed terrace under the deck edge.
    plate(b, [[-34.6, -4.2], [-20.2, -9.9], [-20.2, -4.2], [-24, -2.6], [-37.6, 1.6]], P - 2.9, P - 2.6, EASTROOF, PALE); for (const [x, z] of [[-34.2, -4], [-29.6, -5.9], [-25, -7.7], [-20.6, -9.4]]) addBox(b, x - .15, x + .15, -12, P - 2.8, z - .15, z + .15, 0x7c7f79);
  });
  const c = (pts, h) => ({ pts: pts.map(p => at(F, p)), h });
  return { L, plat: [{ pts: DECK.map(p => at(F, p)), h: P }], coll: [c(HALL, 13.4), c([[-20.3, -18.6], [2, -18.6], [2, ZI], [-20.3, ZI]], 13.4), c(BOX, P + 3.8), ...[-1, 1].map(s => ({ pts: boxPts(F, CX + s * 4 - 1.1, CX + s * 4 + 1.1, -37.5, -35.5), h: 1.6 }))],
    poly: [[-42, 2], [-35, -5.5], [-21.5, -11], [-21.5, -20], [-18, -20], [-18, -38], [-7.5, -38], [-7.5, -20], [3.5, -20], [3.5, 14], [-21, 20.6], [-24, 23], [-31.5, 22.4]].map(p => at(F, p)) };
}

// Samseonghyeon History and Culture Museum, Gyeongsan (2015): white two storey museum under dark
// tiled roofs, a glazed hall behind six tall columns and four corner pavilions with balconies.
// Outline, ridges, gables, roof lights: aerial view and OpenStreetMap (ODbL). East front: photograph
// on korean.visitkorea.or.kr. Estimated: heights (from the photograph with the plan), the other three
// sides, service doors and vents.
import { createLeveled, ribbon, lathe } from '../leveled-kit.mjs';
import { facing } from './frame.mjs';
import { roof, shade, mix } from './hall.mjs';

const WHITE = 0xcdccc6, PANEL = 0xc2c0b8, PIL = 0xd6d5cf, GLASS = 0x3b454b, GREEN = 0x3f7a76, TILE = 0x3e4247, SOFT = 0xd0cdc2;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 17, matte: { rough: .6, metal: .02 } }), { b, d } = L, OX = 10, FL = .35;
  // Frames keep the plan of the aerial view: x east, z south, from the middle of the building.
  const east = (x, z, y = FL) => facing(x - OX, z, 1, 0, y), south = (x, z, y = FL) => facing(x - OX, z, 0, 1, y);
  const rf = { tile: TILE, rim: 0xc9c6bb, under: SOFT, gable: 0x6a6e70, rafters: 0, rows: 1.1, fascia: .34, cap: .3, sag: .2, crest: 0xbdbbb2 };
  const F1 = 4.8, EAVE = 9.7;

  /** Wing wall: slit windows below, wide panes between pilasters above. n bays, s0..s1. */
  const wing = (e, s0, s1, n, { y0 = -3, slits = true, upper = true, joints = true } = {}) => {
    const w = (s1 - s0) / n; e.quad(b, s0, s1, y0, EAVE, 0, WHITE); e.quad(b, s0, s1, F1 - .25, F1 + .15, .06, PIL); e.quad(b, s0, s1, -.6, .5, .05, 0x9d9b94);
    for (let k = 0; k <= n; k++) e.quad(b, Math.max(s0, s0 + k * w - .28), Math.min(s1, s0 + k * w + .28), .5, EAVE, .12, PIL);
    for (let k = 0; k < n; k++) { const a = s0 + k * w;
      if (upper) { e.quad(b, a + .45, a + w - .45, F1 + 1.1, EAVE - 1.05, .03, shade(GLASS, .92 + (k * 7 % 4) * .06)); for (let m = 1; m < 3; m++) e.quad(d, a + .45 + (w - .9) * m / 3 - .035, a + .45 + (w - .9) * m / 3 + .035, F1 + 1.1, EAVE - 1.05, .05, 0xa9aca9); e.quad(d, a + .35, a + w - .35, F1 + .98, F1 + 1.1, .09, PIL); }
      if (slits) for (let m = 0; m < 3; m++) { const c = a + w * (m + 1) / 4; e.quad(b, c - .19, c + .19, 1.1, 2.9, .03, shade(GLASS, .85)); e.quad(d, c - .27, c + .27, 1, 1.1, .08, PIL); }
      if (joints) { for (const y of [1.9, 3.3]) e.quad(d, a + .28, a + w - .28, y, y + .025, .012, 0xa5a39b); e.quad(d, a + w / 2 - .012, a + w / 2 + .012, .5, F1 - .25, .012, 0xa5a39b); } }
    e.quad(b, s0, s1, EAVE - .6, EAVE, .14, PIL);
  };
  const door = (e, s, w, h, hex = 0x7f8584) => { e.quad(b, s - w / 2 - .12, s + w / 2 + .12, 0, h + .12, .05, 0xa5a7a3); e.quad(b, s - w / 2, s + w / 2, 0, h, .07, hex); e.quad(d, s - .02, s + .02, 0, h, .08, 0x565b5b); e.bar(b, s - w / 2 - .4, s + w / 2 + .4, h + .35, h + .5, 0, 1.1, 0xb9bab5); };
  const vent = (e, s, y, w = 1.4, h = .8) => { e.quad(b, s - w / 2, s + w / 2, y, y + h, .05, 0x8d918f); for (let k = 1; k < 4; k++) e.quad(d, s - w / 2, s + w / 2, y + h * k / 4 - .03, y + h * k / 4, .07, 0x5f6463); };

  // Outer walls of the long sides and the ends.
  const X1 = 16.6, X0 = -17, Z = 35.4;
  const E = south(0, 0).sides(X0, X1, -Z, Z); // south, east, north, west
  const e1 = E[1]; wing(e1, 13, 23.4, 3); wing(e1, 2 * Z - 23.4, 2 * Z - 13, 3);
  wing(E[3], 0, 2 * Z, 14, { slits: false, joints: true }); for (const [s, w] of [[9, 1.1], [36, 2.6], [62, 1.1]]) door(E[3], s, w, 2.3); for (const s of [17, 27, 47, 55]) vent(E[3], s, 2.6);
  for (const s of [5.1, 25.4, 45.6, 65.8]) { E[3].bar(b, s - .07, s + .07, -.5, EAVE, .12, .26, 0xa9aba7); }
  for (const i of [0, 2]) { wing(E[i], 0, E[i].len, 7, { slits: i === 0 }); door(E[i], E[i].len / 2, 2, 2.4, i ? 0x7f8584 : GLASS); if (i) for (const s of [7, 25]) vent(E[i], s, 2.4); }

  // Entrance hall: six columns, curtain wall in green glass, three doors, wide steps.
  const H = east(17, 0), hw = 12.2, hf = H.sides(-hw, hw, -2, 0)[0];
  hf.quad(b, 0, 2 * hw, 0, EAVE + .3, 0, shade(GREEN, .72));
  for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const w = 2 * hw / 5, v = shade(GREEN, .74 + ((k * 5 + j * 3) % 4) * .1); hf.quad(b, k * w + .2, (k + 1) * w - .2, [0, 3.1, 6.2][j] + .08, [3.1, 6.2, 9.4][j] - .06, .02, v); }
  for (let k = 0; k <= 15; k++) { const s = k * 2 * hw / 15; hf.quad(k % 3 ? d : b, s - .06, s + .06, 0, 9.6, .06, 0xc3c8c5); } for (const y of [3.1, 4.65, 6.2, 7.8]) hf.quad(y > 3.2 && y < 6 ? d : b, 0, 2 * hw, y - .06, y + .06, .07, 0xc3c8c5);
  for (const c of [-1, 0, 1]) hf.quad(b, hw + c * 4.88 - 1.1, hw + c * 4.88 + 1.1, .05, 2.5, .09, 0x20292b);
  for (const s of [1, -1]) H.quad(b, [H.p(s * hw, -.5, -.4), H.p(s * hw, 9.8, -.4), H.p(s * hw, 9.8, .1), H.p(s * hw, -.5, .1)], PIL, [s, 0, 0]);
  for (let k = 0; k < 6; k++) { const p = H.p((k - 2.5) * 4.75, 0, 3.7); lathe(b, p[0], p[2], [[.66, FL], [.66, FL + .35], [.48, FL + .42], [.46, FL + 8.9], [.7, FL + 9.3], [.72, FL + 9.75]], PIL, { sides: 10 }); }
  H.box(b, -12.6, 12.6, 9.1, 9.8, 3.35, 4.05, PIL, { bottom: true }); H.quad(b, [H.p(-13, 9.75, 0), H.p(13, 9.75, 0), H.p(13, 9.75, 4), H.p(-13, 9.75, 4)], SOFT, [0, -1, 0]);
  for (const [w, v, y] of [[13.4, 5, 0], [13.8, 5.4, -.17], [14.2, 5.8, -.34], [14.6, 6.2, -.51]]) { H.quad(b, [H.p(-w, y - .3, v), H.p(w, y - .3, v), H.p(w, y, v), H.p(-w, y, v)], 0xa9a79f, [0, 0, 1]); H.quad(b, [H.p(-w, y, v - (y ? .4 : 5)), H.p(w, y, v - (y ? .4 : 5)), H.p(w, y, v), H.p(-w, y, v)], 0xbab8b0, [0, 1, 0]); for (const s of [1, -1]) H.quad(b, [H.p(s * w, y - .9, -.3), H.p(s * w, y - .9, v), H.p(s * w, y, v), H.p(s * w, y, -.3)], 0xa5a39b, [s, 0, 0]); }

  // Corner pavilions of the front, balcony floor and rail between white columns.
  for (const s of [1, -1]) {
    const P = facing(11.6 - OX, s * 30.8, 1, 0, FL), cz = 6.7, cv = 7, wv = 5, y = F1 - .1;
    P.box(b, -cz - .4, cz + .4, y - .5, y, wv - .2, cv + .5, PIL, { bottom: true }); const out = s > 0 ? -1 : 1; // side away from the middle
    P.box(b, ...(out > 0 ? [4.2, cz + .4] : [-cz - .4, -4.2]), y - .5, y, -cv, wv, PIL, { bottom: true });
    const cols = [[-cz, cv], [-cz / 3, cv], [cz / 3, cv], [cz, cv], [out * cz, 2.2], [out * cz, -2.4], [out * cz, -6.6]];
    for (const [u, v] of cols) { const p = P.p(u, 0, v); lathe(b, p[0], p[2], [[.36, FL - 2.4], [.34, FL + EAVE - .3], [.52, FL + EAVE]], PIL, { sides: 8 }); }
    const rail = (p0, p1, o) => { const q = (t, yy, k = 0) => { const a = P.p(...p0), c = P.p(...p1); return [mix(a[0], c[0], t), a[1] + yy, mix(a[2], c[2], t)].map((x, i) => x + (P.p(...o)[i] - P.p(0, 0, 0)[i]) * k); }, l = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = Math.round(l / 1.2), dir = [0, 1, 2].map(i => i === 1 ? 0 : (q(1, 0)[i] - q(0, 0)[i]) / l);
      for (const [h, t] of [[1.1, .16], [.75, .09], [.18, .12]]) ribbon(b, [q(0, h), q(1, h)], t, PIL); P.quad(b, [q(0, .18), q(1, .18), q(1, .7), q(0, .7)], 0xaeb0ab, o); for (let k = 0; k <= n; k++) ribbon(d, [q(k / n, 0, .03), q(k / n, 1.1, .03)], .12, PIL, { across: dir }); };
    rail([-cz - .3, y, cv + .4], [cz + .3, y, cv + .4], [0, 0, 1]); rail([out * (cz + .3), y, cv + .4], [out * (cz + .3), y, -cv], [out, 0, 0]);
    P.box(b, -cz - .35, cz + .35, EAVE - .55, EAVE, cv - .3, cv + .35, PIL, { bottom: true, top: false }); P.box(b, ...(out > 0 ? [cz - .3, cz + .35] : [-cz - .35, -cz + .3]), EAVE - .55, EAVE, -cv, cv - .3, PIL, { bottom: true, top: false });
    // Wall behind the balcony.
    const e = P.sides(-4.6 - (out < 0 ? 0 : 2.4), 4.6 + (out < 0 ? 2.4 : 0), -5, wv)[0]; e.quad(b, 0, e.len, -1, EAVE, .02, WHITE); for (let k = 0; k < 3; k++) { const w = e.len / 3; e.quad(b, k * w + .4, (k + 1) * w - .4, F1 + .2, EAVE - 1, .05, shade(GLASS, .9 + k * .08)); e.quad(d, (k + .5) * w - .04, (k + .5) * w + .04, F1 + .2, EAVE - 1, .07, 0xa9aca9); for (const c of [.35, .65]) e.quad(b, (k + c) * w - .2, (k + c) * w + .2, 1, 3, .05, shade(GLASS, .85)); }
  }

  // Roofs. Ridges and gables follow the aerial view.
  const small = { ...rf, y0: EAVE + .15, y1: 14, wy: EAVE, lift: 1, split: .45, S: [-1, -.62, .62, 1] };
  for (const s of [1, -1]) { roof(L, south(11.6, s * 30.8), { ...small, U: 8.6, V: 8.4, ru: 4.4, wu: 7.2, wv: 6.9 }); roof(L, south(-12.3, s * 30.8), { ...small, U: 8.1, V: 8.4, ru: 4.4, wu: 5.2, wv: 4.8 });
    roof(L, east(11.2, s * 19), { ...rf, U: 7.6, V: 9, ru: 7.5, y0: EAVE + .1, y1: 12.4, wu: 7.5, wv: 5.5, wy: EAVE, lift: 0, S: [-1, 0, 1] }); }
  roof(L, facing(-12.4 - OX, 0, -1, 0, FL), { ...rf, U: 24, V: 7.8, ru: 23.9, y0: EAVE + .1, y1: 12.6, wu: 23.9, wv: 4.7, wy: EAVE, lift: 0, S: [-1, 0, 1] });
  roof(L, east(10, .4), { ...rf, U: 14.6, V: 12.6, Vb: 5, ru: 10, y0: EAVE + .35, y1: 16.2, wu: 12.6, wv: 10.8, wy: EAVE + .1, lift: 1.1, split: .38, sag: .28, S: [-1, -.65, .65, 1], T: [0, .38, 1], cap: .36 });
  // Flat roof between them with the roof light, plant and hatches.
  const M = south(0, 0); M.quad(b, [M.p(-9, 10.4, -30), M.p(8, 10.4, -30), M.p(8, 10.4, 30), M.p(-9, 10.4, 30)], 0x6f746f, [0, 1, 0]);
  M.box(b, -3.6, 4.2, 10.4, 11.6, -5.8, 6, 0xbfc3c1, { top: false }); M.quad(b, [M.p(-3.6, 11.6, -5.8), M.p(-3.6, 11.6, 6), M.p(.3, 13, 6), M.p(.3, 13, -5.8)], 0xc9d2d2, [-.4, 1, 0]); M.quad(b, [M.p(4.2, 11.6, -5.8), M.p(4.2, 11.6, 6), M.p(.3, 13, 6), M.p(.3, 13, -5.8)], 0xb4bfc0, [.4, 1, 0]); for (const [z, n] of [[6, 1], [-5.8, -1]]) M.quad(b, [M.p(-3.6, 11.6, z), M.p(4.2, 11.6, z), M.p(.3, 13, z)], 0xaab4b4, [0, 0, n]);
  for (const [x, z] of [[-7.5, -13], [-7.5, -9], [-7.5, -5], [-7.5, -1]]) M.box(b, x - 1, x + 1, 10.4, 11.7, z - 1.4, z + 1.4, 0xb3b7b4);
  M.box(b, 4.5, 7.8, 10.4, 11.4, 11, 17, 0xc4c7c4); M.box(b, 3.2, 7, 10.4, 11.2, 21, 26, 0xc4c7c4);
  // The aerial view shows lean-to roofs over the halls north and south of the light.
  for (const [z0, z1] of [[-26, -17], [11, 20]]) { M.quad(b, [M.p(-8.4, 10.5, z1), M.p(6.6, 10.5, z1), M.p(6.6, 12, z0), M.p(-8.4, 12, z0)], 0x5f6a68, [0, 1, .3]); for (let k = 0; k <= 8; k++) ribbon(d, [M.p(-8.4 + k * 1.87, 10.56, z1), M.p(-8.4 + k * 1.87, 12.06, z0)], .14, 0x87918e, { across: [1, 0, 0] }); M.quad(b, [M.p(-8.4, 10.4, z0), M.p(6.6, 10.4, z0), M.p(6.6, 12, z0), M.p(-8.4, 12, z0)], 0x9da19d, [0, 0, -1]); }
  L.solid = [[E.map(e => e.p(0, 0, 0)), EAVE + 3]];
  for (const s of [1, -1]) for (const u of [-6.7, -2.2, 2.2, 6.7]) { const p = facing(11.6 - OX, s * 30.8, 1, 0, FL).p(u, 0, 7); L.solid.push([[[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].map(([x, z]) => [p[0] + x, 0, p[2] + z]), 9]); }
  for (let k = 0; k < 6; k++) { const p = H.p((k - 2.5) * 4.75, 0, 3.7); L.solid.push([[[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]].map(([x, z]) => [p[0] + x, 0, p[2] + z]), 9]); }
  return L;
}

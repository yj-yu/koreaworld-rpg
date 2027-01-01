// I-Square C2, 17 Changeop-ro: two office wings of 10 storeys joined by their top two floors around a pond court, and a studio flat tower
// on a terraced base. Plan: published site plan laid over the mapped outline. Facades follow the published photographs (looked at, not copied).
// The north, west and south street fronts of the offices follow the elevation drawings only. Storey heights and levels are estimated.
import { roundCorner, offset, roofSurface, parapet, fin, tube, GLASS, GLOW } from '../../site.mjs';
import { lattice, finned, columns, planter, plant, solar } from '../../facades.mjs';
import { W, R, planOf, climb, shops, gallery, flag, F1, F2, F3, F4, STONE, DARK, WHITE, PAVE } from './kit.mjs';

const H = 4.4, BAND = F3 + 6 * H, ROOF = F3 + 8 * H, TH = 3.55, T0 = F4 + .9, TOP = T0 + 7 * TH;
export const lot = R([[34, 888], [398, 846], [560, 850], [760, 908], [930, 1010], [1150, 1185], [1175, 1250], [905, 1430], [760, 1500], [570, 1540], [366, 1542], [52, 1480]]);
const round = (ring, list) => list.reduce((r, [p, q, n]) => roundCorner(r, r.indexOf(p), q, n), ring);

export function build(a) {
  offices(a); court(a); tower(a);
  return { h: ROOF - F1 + 1.2 };
}

function offices(a) {
  const n1 = [672, 1100], n2 = [262, 1104], s1 = [225, 1275], s2 = [690, 1290], t = p => W(...p);
  const N1 = t(n1), N2 = t(n2), S1 = t(s1), S2 = t(s2);
  const nw = R([[60, 900], [398, 862], [398, 1100], [240, 1103], [222, 1178], [130, 1178], [130, 1103], [60, 1103]]);
  const ne = round([W(492, 862), W(715, 920), N1, W(492, 1100)], [[N1, 9, 6]]);
  const sw = R([[60, 1250], [235, 1278], [235, 1410], [228, 1485], [60, 1460]]);
  const se = round([W(300, 1360), W(325, 1297), S2, W(745, 1480), W(700, 1497), W(570, 1533), W(370, 1535), W(298, 1518)], [[S2, 10, 6]]);
  const top = round([...R([[60, 900], [398, 862], [398, 1000], [492, 1000], [492, 862], [715, 920]]), N1, N2, W(212, 1190), S1, W(325, 1294), S2, ...R([[745, 1480], [700, 1497], [570, 1533], [370, 1535], [298, 1518], [298, 1365], [235, 1365], [228, 1485], [60, 1460], [60, 1250], [130, 1250], [130, 1103], [60, 1103]])], [[N1, 10, 7], [N2, 9, 5], [S1, 9, 5], [S2, 11, 7]]);
  /** street: grid of windows. gap: dark stone beside an opening. court: glass between dark ledges. */
  const kind = e => {
    const { u, v, nu, nv } = planOf(a, e);
    if (nv < -.8 && v < 940 || nv > .8 && v > 1440 || nu < -.9 && u < 80) return 'street';
    return nu > .9 && u < 420 && u > 380 || nu < -.9 && u > 480 && u < 500 || nu > .85 && u > 224 && u < 245 && v > 1262 || nu < -.7 && u > 290 && u < 330 || Math.abs(nv) > .9 && u < 235 && v > 1100 && v < 1280 ? 'gap' : 'court';
  };
  const wall = (e, y0, floors, high) => {
    const k = kind(e);
    if (k === 'street') return lattice(a, e, { y0, floors, h: H, bay: 3.1, post: .75, band: .95, out: .1, depth: .4, wall: 0xd3d6d6, glass: 0x3b5061, lit: .16 });
    if (k === 'gap' && !high) {
      e.quad(a.b, 0, e.len, a.up(y0), a.up(y0 + floors * H), 0, STONE);
      for (let s = 3, i = 0; s < e.len - 2; s += 3.4, i++) for (let f = i % 2; f < floors; f += 2) e.quad(a.b, s, s + .55, a.up(y0 + f * H) + .6, a.up(y0 + Math.min(floors, f + 1.7) * H), .03, 0x26343f, GLASS);
      return;
    }
    if (high) return finned(a, e, { y0, floors, h: H, bay: 1.5, band: .3, wall: 0x56616b, dark: 0x6f7b84, glass: 0x4a6a86, every: 1e3, proud: .02, lit: .2 });
    finned(a, e, { y0, floors, h: H, bay: 1.5, band: 1, wall: DARK, dark: 0x59636a, glass: 0x466076, every: 1e3, proud: .5, lit: .3 });
  };
  for (const ring of [nw, ne, sw, se]) {
    a.walls(ring, e => wall(e, F3, 6, false));
    a.slab(offset(ring, .4), F3 - .1, 0x4a4c4e, { down: true });
    a.walls(offset(ring, -.9), e => { if (kind(e) === 'street' && planOf(a, e).nv > -.8) return e.quad(a.b, 0, e.len, a.up(F1 - 6), a.up(F3), 0, 0x6f7577); shops(a, e, { low: F1 - 6, top: F2, bay: 3, lit: .6, wall: DARK }); shops(a, e, { low: F2, top: F3, bay: 3, lit: .5, wall: DARK }); });
  }
  a.walls(offset(top, .35), e => { wall(e, BAND, 2, true); if (kind(e) !== 'street') fin(a.b, e, 0, e.len, a.up(BAND) - .1, a.up(BAND) + 1.1, 0, .2, 0x4a535b); });
  a.slab(offset(top, .35), BAND - .1, 0x5e4334, { down: true });
  parapet(a.b, a.ring(offset(top, .45)), a.up(ROOF), 1.2, 0x5d6770, 0x9a9b98);
  a.cap(offset(top, .45), BAND - .1, ROOF);

  // White truss behind the glass bridge over the north gap.
  const truss = (p, q) => { const [A, B] = [a.at(p), a.at(q)], at = (k, y) => [A[0] + (B[0] - A[0]) * k, a.up(y), A[1] + (B[1] - A[1]) * k], lo = BAND + 1.6, hi = BAND + H + .6; for (let i = 0; i < 6; i++) tube(a.b, [at(i / 6, i % 2 ? hi : lo), at((i + 1) / 6, i % 2 ? lo : hi)], .16, WHITE, { sides: 4 }); };
  truss(W(400, 1104), W(490, 1104));

  // Framed windows standing out over the court.
  const frame = (u0, u1, v, side, y0, y1) => a.walls(R(side > 0 ? [[u0, v], [u0, v - 9], [u1, v - 9], [u1, v]] : [[u1, v], [u1, v + 9], [u0, v + 9], [u0, v]]), e => {
    const p = planOf(a, e); if (p.nv * side < .8) return;
    const Y0 = a.up(y0), Y1 = a.up(y1), o = 2.1, t = .85;
    const point = (s, d) => { const [x, , z] = e.p(s, 0, d); return [x, z]; };
    const ledge = [point(0, 0), point(e.len, 0), point(e.len, o), point(0, o)];
    roofSurface(a.b, offset(ledge, -.005), Y1 - t, Y1, { decimals: 3 });
    e.quad(a.b, 0, e.len, Y0, Y1, .7, 0x4a677c, GLASS);
    for (const [s0, s1] of [[0, t], [e.len - t, e.len]]) fin(a.b, e, s0, s1, Y0, Y1, 0, o, 0x45474a);
    for (const [k0, k1] of [[Y0, Y0 + t], [Y1 - t, Y1]]) fin(a.b, e, 0, e.len, k0, k1, 0, o, 0x45474a);
    for (let s = t + 1.5; s < e.len - t; s += 1.5) e.quad(a.d, s - .04, s + .04, Y0 + t, Y1 - t, .74, 0x8b959b);
  });
  frame(302, 370, 1101, 1, 91.8, 98.9); frame(580, 640, 1101, 1, 91.8, 98.9); frame(523, 590, 1101, 1, 81.7, 88.5);
  frame(372, 446, 1294, -1, 91.8, 98.9); frame(486, 560, 1293, -1, 82, 88.8); frame(592, 652, 1292, -1, 87.4, 94.2);

  // Glass hall in front of the north gap.
  const hall = R([[370, 1098], [530, 1098], [530, 1146], [370, 1146]]);
  a.walls(hall, (e, i) => { if (i === 0) return; e.quad(a.b, 0, e.len, a.up(F1), a.up(F3 + .3), 0, 0x5d6a62, GLASS); for (let s = 0; s <= e.len + .01; s += e.len / Math.round(e.len / 1.35)) fin(a.b, e, Math.max(0, s - .05), Math.min(e.len, s + .05), a.up(F1), a.up(F3 + .3), 0, .22, 0x2b2f32); for (const y of [F2 - .3, F2 + 2.4, F1 + 2.6]) e.quad(a.b, 0, e.len, a.up(y), a.up(y) + .14, .05, 0x2b2f32); for (let s = .3; s < e.len - 1.5; s += 2.7) for (const y of [F1 + .3, F2 + .3]) e.quad(a.b, s, s + 2.1, a.up(y), a.up(y) + 3.9, .02, 0x555c59, GLOW); });
  a.slab(hall, F3 + .3, 0x7b8488);

  // Roof: machine rooms and solar rows, as drawn on the plan.
  for (const [u, v, w, l] of [[188, 980, 9, 9], [258, 980, 8, 9], [322, 980, 5, 9], [532, 980, 9, 9], [598, 980, 7, 9], [155, 1366, 8, 9], [213, 1366, 6, 9], [385, 1420, 8, 9], [452, 1420, 10, 9], [540, 1420, 8, 9], [602, 1420, 6, 9]]) { const [x, z] = a.at(W(u, v)); plant(a.L, x, z, a.up(ROOF), w, l, 3); }
  solar(a, W(140, 1025), W(320, 1025), ROOF, { rows: 3 }); solar(a, W(570, 1025), W(680, 1025), ROOF, { rows: 3 }); solar(a, W(330, 1318), W(630, 1318), ROOF, { rows: 4 }); solar(a, W(138, 1112), W(225, 1112), ROOF, { rows: 3 });

  const solid = (pts, low = 56) => a.mass(R(pts), low, ROOF + 1.2, 0x64727e);
  solid([[60, 900], [398, 862], [398, 1100], [60, 1103]]); solid([[130, 1100], [240, 1100], [222, 1178], [130, 1178]]);
  solid([[492, 862], [715, 920], [688, 1050], [650, 1100], [492, 1100]]); solid([[60, 1250], [235, 1278], [235, 1410], [228, 1485], [60, 1460]]);
  solid([[300, 1360], [325, 1297], [650, 1291], [700, 1322], [745, 1480], [570, 1533], [370, 1535], [298, 1518]]);
  for (const p of [[[398, 1000], [492, 1000], [492, 1102], [398, 1102]], [[130, 1178], [220, 1178], [216, 1268], [130, 1262]], [[235, 1278], [325, 1294], [298, 1365], [235, 1365]]]) a.mass(R(p), BAND, ROOF + 1.2, 0x64727e, { open: true });
  a.mass(R([[370, 1100], [530, 1100], [530, 1146], [370, 1146]]), F1 - 2, F3 + .3, 0x7b8488);
}

function court(a) {
  // Floor of the court and of the way in from Changeop-ro, one storey below the west side.
  const floor = R([[222, 1092], [672, 1092], [722, 925], [765, 922], [930, 1022], [745, 1225], [885, 1370], [866, 1424], [752, 1424], [690, 1285], [205, 1285], [205, 1180]]);
  a.slab(floor, F1, PAVE);
  a.walls(floor, (e, i) => { if (i >= 2 && i <= 3 || i >= 6 && i <= 8) e.quad(a.b, 0, e.len, a.up(F1 - 4), a.up(F1), 0, 0xa5a29a); });
  for (const p of [[[205, 1100], [690, 1100], [690, 1285], [205, 1285]], [[672, 1100], [722, 925], [765, 922], [930, 1022], [745, 1225], [690, 1200]], [[690, 1200], [745, 1225], [885, 1370], [866, 1424], [752, 1424], [690, 1285]]]) a.mass(R(p), F1 - 4, F1, 0xb4b1a8, { box: false });

  const pond = R([[262, 1152], [372, 1150], [532, 1150], [562, 1156], [580, 1180], [578, 1230], [552, 1254], [400, 1256], [392, 1234], [262, 1232]]);
  a.slab(pond, F1 + .05, 0x1c2a32, { bucket: GLASS });
  a.walls(pond, e => { fin(a.b, e, 0, e.len, a.up(F1), a.up(F1) + .16, -.05, .3, 0x8b8a85); });
  // Stepping stones: dense along the edges, open water in the middle.
  const put = [];
  for (let i = 0; i < 900 && put.length < 74; i++) {
    const u = 272 + a.rnd() * 296, v = 1158 + a.rnd() * 88, r = .55 + a.rnd() ** 2 * 1.35, k = r / .17;
    if (u < 400 && v > 1226 || u + k > 574 || v - k < 1154 || put.some(q => Math.hypot(q[0] - u, q[1] - v) < q[2] + k + 1.5) || Math.abs(v - 1200) < 16 && a.rnd() < .75) continue;
    put.push([u, v, k]); flag(a, W(u, v), r, F1 + .17, a.rnd() < .5 ? 0xd5d5d0 : 0xc2c3bf);
  }
  // Planted islands with birches.
  for (const [p, q] of [[[300, 1190], [322, 1204]], [[470, 1198], [492, 1186]], [[548, 1172], [560, 1190]], [[420, 1242], [448, 1240]]]) planter(a, W(...p), W(...q), F1 + .1, { w: 2.6, h: .55, hex: 0x5b5550 });

  // Second floor walk round the water, open below, and its link to the tower.
  const walk = R([[245, 1100], [660, 1100], [674, 1160], [692, 1185], [748, 1205], [748, 1247], [686, 1246], [690, 1296], [325, 1300], [325, 1266], [560, 1266], [592, 1240], [594, 1160], [575, 1130], [262, 1130]]);
  gallery(a, walk, F2, { closed: [0, 4, 7], fascia: 0x74787b });
  // Include the exposed 12 cm fascia in the deck. The bridge crosses
  // this edge at the same height, without a step up onto the trim.
  roofSurface(a.b, a.ring(offset(walk, .119)), a.up(F2 - .95), a.up(F2), { decimals: 3 });
  columns(a, R([[290, 1126], [345, 1126], [560, 1126], [602, 1165], [602, 1235], [560, 1272], [490, 1272], [420, 1272], [350, 1272], [668, 1175], [676, 1240], [725, 1226]]), F1, F2 - .95, .5, 0xd9d8d3);
  climb(a, W(756, 1292), W(691, 1272), F1, F2, 3);
  // West steps: from the water up to the upper street, under the link of the offices.
  climb(a, W(256, 1217), W(112, 1217), F1, F3, 12.8, 0xbdbab2);
  a.slab(R([[40, 1180], [114, 1180], [114, 1250], [40, 1250]]), F3, PAVE); a.mass(R([[40, 1180], [114, 1180], [114, 1250], [40, 1250]]), F1, F3, 0xb4b1a8, { box: false });

  // Beds, seats and sails between the road and the walk.
  for (const [p, q] of [[[750, 960], [800, 1000]], [[770, 1010], [812, 1044]], [[728, 1030], [752, 1060]], [[800, 975], [850, 1008]], [[720, 1110], [736, 1150]], [[790, 1072], [768, 1106]], [[760, 1320], [790, 1370]]]) planter(a, W(...p), W(...q), F1, { w: 2.2, h: .6 });
  for (const [u, v, r] of [[752, 1090, 0], [716, 1070, 1], [790, 1052, 2]]) {
    const t = [0, 1, 2].map(i => { const k = r + i * 2.1, [x, z] = a.at(W(u + Math.cos(k) * 20, v + Math.sin(k) * 20)); tube(a.b, [[x, a.up(F1), z], [x, a.up(F1) + 3.6 + i * .5, z]], .07, 0x3a4146, { sides: 4 }); return [x, a.up(F1) + 3.5 + i * .5, z]; });
    a.b.pushTri(0, t[0], t[2], t[1], 0x2f78a8); a.b.pushTri(0, t[0], t[1], t[2], 0x2f78a8);
  }
}

function tower(a) {
  let T = R([[750, 1225], [920, 1040], [975, 1045], [1120, 1190], [1120, 1250], [912, 1363], [885, 1363]]);
  for (const p of [...T]) T = roundCorner(T, T.indexOf(p), 4.5, 2);
  const out = m => offset(T, m);
  a.walls(T, e => lattice(a, e, { y0: T0, floors: 7, h: TH, bay: 2.35, post: .85, band: .85, out: .12, depth: .4, wall: WHITE, glass: 0x36454f, lit: .22 }));
  a.walls(out(-1.2), e => e.quad(a.b, 0, e.len, a.up(F4), a.up(T0), 0, 0x3a3f43)); a.slab(T, T0, 0x8d9092, { down: true });
  parapet(a.b, a.ring(out(.12)), a.up(TOP), 1.5, WHITE, 0xa3a4a0);
  // Three terraces with white edges round glass shops.
  a.slab(out(2.2), F4, 0xb0b1ad); a.walls(out(2.2), e => fin(a.b, e, 0, e.len, a.up(F4) - 1.1, a.up(F4) + .15, 0, .1, 0x5a6066)); a.slab(out(2.2), F4 - 1.1, 0x8d9092, { down: true });
  for (const [y, m] of [[F3, 3.8], [F2, 3.8], [F1, 4.2]]) {
    gallery(a, out(m), y, { fascia: WHITE, thick: 1.1, soffit: 0xa9abaa });
    a.walls(out(m), e => { if (y > F1 && e.len > 1) for (let s = 1.2; s < e.len; s += 2.4) fin(a.d, e, s, s + .25, a.up(y), a.up(y) + 1, .02, .12, WHITE); });
  }
  for (const [lo, hi] of [[F3, F4 - 1], [F2, F3 - 1], [F1, F2 - 1], [54, F1 - 1.1]]) a.walls(out(lo < F1 ? 2.6 : .2), e => shops(a, e, { low: lo, top: hi, bay: lo < F1 ? 5 : 3, lit: lo < F1 ? .2 : .55, wall: 0x565c61 }));
  for (const [u, v, w, l] of [[905, 1185, 11, 9], [965, 1175, 9, 9], [905, 1255, 8, 6]]) { const [x, z] = a.at(W(u, v)); plant(a.L, x, z, a.up(TOP), w, l, 3.2); }

  const hull = R([[750, 1225], [920, 1040], [975, 1045], [1120, 1190], [1120, 1250], [912, 1363], [885, 1363]]);
  a.mass(offset(hull, .2), 54, TOP + 1.5, 0xd6d8d6);
  const o = offset(hull, 3.9);
  for (const y of [F1, F2, F3]) a.mass(o, y === F1 ? 54 : y - 1.1, y, 0xd6d8d6, { box: false, open: y > F1 });
  a.mass(offset(hull, 2.2), F4 - 1.1, F4, 0xd6d8d6, { box: false, open: true });
}
export const trees = R([[311, 1197], [306, 1192], [481, 1192], [476, 1196], [554, 1181], [434, 1241], [765, 972], [785, 988], [788, 1026], [740, 1045], [815, 985], [835, 998], [728, 1130], [779, 1089], [770, 1340], [784, 1360]]);

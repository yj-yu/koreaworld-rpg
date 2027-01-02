// Itaewon (이태원), Seoul: the food street behind the hotel, the shops of the main street, the antique dealers of Bogwang-ro and the slope
//   up Usadan-ro to the Seoul Central Mosque. Signs, stalls, terraces and goods are put on the walls and forecourts the game already has.
// Facts: streets and outlines from OpenStreetMap contributors (ODbL). The antique furniture street lies along Bogwang-ro and
//   Noksapyeong-daero 26-gil (ktriptips.com tourspot 1019182, Korea Herald 4531). The memorial way of 29 October 2022 beside the hotel was
//   opened on 26 October 2023 (newsis NISX20231026_0002498076). The mosque opened in 1976 (scripts/blender/gen_hero_seoul_mosque.py).
// Estimates (추정): which house has which shop, all sizes, colours, prices, opening hours 11 to 23, the shoe rack and benches of the court,
//   the form of the plaque. All shop names, menus and patterns are invented.
// At the alley of 2022 there is a plain plaque with flowers and nothing else. No stall, flag or game stands within 14 m of its upper mouth.
// The open yard below the mosque is in itaewon-yard.js.
// Drawing: one mesh for each of five zones with one shared material. At most two zones, or one zone and one moving thing, are shown.
import { samePlayer, visitor } from '../lib/visitor.js';
import { shapes } from './shapes.js';
import { paint, uv, flag, FLAGS, N, PLAQUE, RULES, RUG, RUG2, GLOW, LAMP, blade } from './itaewon-hill-art.js';
import { parts } from './itaewon-hill-parts.js';
import { pools } from './pools.js';
import { yard, step, inTime, season, BOX, HOP, DECK } from './itaewon-yard.js';
import { speak, bubble } from '../street/encounters.js';

const { sin, cos, hypot, min, max, PI, round } = Math, D = document, ID = 'itaewon-hill';
const NAME = 'place-itaewon-hill-', END = Symbol('end'), stamps = new Set(); // stamps stay while the page is open
// walls: ends in metres, the way they face in degrees, roof height
const W = {
  F1: [1250.1, 3500.7, 1238.1, 3501.7, 5, 75], F4: [1267.3, 3500.4, 1254.5, 3501.6, 5, 69], F8: [1276.7, 3506.6, 1288.7, 3505.5, -175, 70], F17: [1336.3, 3494.4, 1315.1, 3495.9, 4, 71], F19: [1335.9, 3504.1, 1348.3, 3503, -175, 74],
  F20: [1387.8, 3488.8, 1359.4, 3491.3, 5, 73], F21: [1379, 3500, 1392.9, 3498.8, -175, 92], F23: [1393.2, 3502.2, 1425.9, 3499.6, -175, 92], F24: [1429.1, 3488.9, 1393.4, 3491.8, 5, 73], F26: [1444.8, 3489.6, 1431.9, 3490.7, 5, 67], ALLEY: [1308.6, 3544.6, 1320.7, 3543.4, 5, 63],
  M5: [1431, 3562.3, 1443.7, 3561.2, -175, 62.6], M7: [1456.3, 3563.4, 1478.8, 3561.7, -176, 66.5], M9: [1486.4, 3559.1, 1505.7, 3557.4, -175, 69], M10: [1506.1, 3559.4, 1524.4, 3557.8, -175, 71], M11: [1526.8, 3557.3, 1540.7, 3556.5, -177, 63],
  A0: [1422.4, 3586.8, 1418.9, 3574.4, -74, 73], A3: [1400.2, 3589.7, 1400.8, 3606.8, 92, 72], A4: [1427.9, 3607.9, 1424.8, 3596, -75, 61.8], A5: [1411.7, 3615.5, 1415.6, 3628.7, 106, 58.9], A6: [1435, 3631.8, 1430.5, 3615.6, -74, 65], A7: [1415.6, 3628.7, 1420.4, 3645, 106, 72], A8: [1438.2, 3642.8, 1435.3, 3632.8, -74, 61.8], A12: [1445.2, 3665.6, 1442.5, 3655.4, -75, 58.2], A13: [1448.1, 3674.6, 1445.3, 3666.3, -71, 65], A17: [1452.7, 3687.8, 1449.7, 3677.4, -74, 74], A19: [1434.3, 3691.9, 1438.2, 3704.9, 107, 64.8], A20: [1456.8, 3702.5, 1454.8, 3692.3, -79, 73],
  U0: [1563.7, 3571.9, 1562.6, 3558.6, -85, 75], U1: [1549.1, 3561.6, 1549.5, 3574.5, 92, 85], U2: [1566.3, 3589.1, 1565.2, 3578.6, -84, 77], U3: [1547.7, 3582.8, 1548.2, 3598.7, 92, 77], U7: [1550.7, 3612, 1549.5, 3625.6, 85, 75], U8: [1562.6, 3628.8, 1563.4, 3617.4, -94, 72], U9: [1561, 3647.4, 1562.4, 3633.6, -96, 80], U11: [1547.3, 3651.4, 1546.2, 3664.9, 85, 74], U12: [1559.2, 3680.1, 1561.1, 3662, -96, 89],
  G4: [1602.6, 3701.7, 1593.4, 3704.3, 16, 78], G6: [1614.8, 3699.8, 1603.2, 3701.8, 10, 76], G9: [1622.7, 3708.5, 1630.5, 3706.5, -166, 81], G14: [1644.7, 3690.2, 1636.5, 3692.1, 13, 77], G17: [1662.5, 3690.3, 1650.2, 3692.4, 10, 80], G18: [1659.6, 3700.8, 1667.6, 3700.2, -176, 79], G19: [1678.9, 3688.6, 1663.7, 3689.6, 4, 78], G22: [1683.7, 3699.6, 1695.1, 3702.3, 167, 70], G23: [1710.3, 3695.4, 1695.1, 3692, -13, 72], G26: [1710.4, 3707, 1722, 3711.1, 161, 70], G27: [1745.2, 3707.3, 1709.8, 3697.6, -15, 71],
};
const FAITH = { x: 1722.305, y: 62.25, z: 3671.0, ry: 1.9198 }; // the mosque model, its court lies at local z 13 to 24
const TASTES = [
  { k: 'mx', wall: 'F20', u: -5.6, b: 1, w: 2.9, a: '#b8542c', c: '#e8dcc0', m: 2, n: '멕시코', d: '타코', won: 5000, do: 'warm', cry: '¡Buen provecho!', hi: '라임은 직접 짜서 드세요', sex: '남자', col: 0x7a3b22 },
  { k: 'in', wall: 'F17', u: 6, b: 2, w: 2.9, a: '#c8782a', c: '#5a2440', m: 2, n: '인도', d: '사모사', won: 4000, do: 'warm', cry: 'नमस्ते!', hi: '속이 뜨거우니까 천천히요', sex: '여자', col: 0x8a5a1c },
  { k: 'ma', wall: 'F8', u: 0, b: 3, w: 2.9, a: '#2a6470', c: '#e6dcc2', m: null, n: '모로코', d: '민트티', won: 4000, do: 'sip', cry: 'بالصحة!', hi: '높이서 따라야 거품이 생겨요', sex: '남자', col: 0x234e5a },
  { k: 'th', wall: 'F24', u: 13.2, b: 5, w: 2.9, a: '#5c3a78', c: '#e5b85a', m: 2, n: '태국', d: '사테 꼬치', won: 5000, do: 'snack', cry: 'อร่อยนะ!', hi: '땅콩 소스 듬뿍 찍었어요', sex: '여자', col: 0x4f3268 },
];

export async function create(K) {
  const { THREE, g } = K, st = g.st, T = K.tr;
  const canvas = (px, night) => { const c = D.createElement('canvas'); c.width = c.height = px; const q = c.getContext('2d'); if (q) { q.scale(px / N, px / N); paint(q, night); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = night ? 2 : 4; return t; };
  const map = canvas(1024, false), glowMap = canvas(512, true);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, emissive: new THREE.Color('#ffffff'), emissiveMap: glowMap, emissiveIntensity: .05, roughness: .84, side: THREE.DoubleSide }); mat.userData.keep = true;

  // ---- places on a wall
  const walls = {}; for (const k in W) { const [ax, az, bx, bz, deg, top] = W[k], L = hypot(bx - ax, bz - az); let nx = (bz - az) / L, nz = -(bx - ax) / L; if (nx * sin(deg * PI / 180) + nz * cos(deg * PI / 180) < 0) { nx = -nx; nz = -nz; } walls[k] = { x: (ax + bx) / 2, z: (az + bz) / 2, L, yaw: Math.atan2(nx, nz), top }; }
  const spot = (w, u, d) => ({ x: w.x + cos(w.yaw) * u + sin(w.yaw) * d, z: w.z - sin(w.yaw) * u + cos(w.yaw) * d });
  const H = (w, u, d) => { const p = spot(w, u, d); return K.ground(p.x, p.z); };
  const on = (w, u, d) => { const p = spot(w, u, d); p.y = K.ground(p.x, p.z); return p; };
  /** metres of floor in front of the wall before the carriageway or another wall */
  const free = (w, u) => { for (let d = .6; d < 7; d += .3) { const p = spot(w, u, d); if (K.coll().kindAt(p.x, p.z, true) === 1 || d > 1.2 && K.coll().hits(p, .1)) return d; } return 7; };
  const block = (w, u, d, a, b, h) => { const c = [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]].map(([p, q]) => spot(w, u + p, d + q)), y = H(w, u, d), xs = c.map(p => p.x), zs = c.map(p => p.z); return { pts: new Float32Array(c.flatMap(p => [p.x, p.z])), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: y + h }; };

  // ---- a zone while it is built: S and P draw, use(wall, u) moves the pen to the foot of a wall
  function pen() {
    const S = shapes(THREE), P = parts(THREE, S), solids = []; S.unseen = (y, z, ny, nz) => ny < -.99 && y < 1 || nz < -.99 && z < .3 && z > -.2;
    const q = {
      S, P, solids, w: null, u: 0, room: 7,
      use(k, u = 0, d = .7) { const w = q.w = walls[k]; q.u = u; q.room = free(w, u); q.y = H(w, u, d); S.move(...(p => [p.x, q.y, p.z])(spot(w, u, 0)), w.yaw); return q; },
      /** a shop front: board, awning, blade. y is raised to the higher end of the slope */
      shop(k, u, w, i, o = {}) {
        const W0 = walls[k], y = max(H(W0, u - w / 2, .7), H(W0, u + w / 2, .7)); q.use(k, u); const e = y - q.y, h = w / 4;
        if (y + 3.05 + h < W0.top) P.fascia(0, 3.02 + e, w, i); else P.sign(0, max(2.5, W0.top - q.y - h - .1), w, i);
        if (o.aw) P.awning(0, w + .1, 2.96 + e, min(1.25, q.room - .3), o.aw[0], o.aw[1], .4);
        if (o.blade != null && y + 6 < W0.top) P.blade(o.bu ?? w / 2 + .35, 4.05 + e, o.bh || 1.95, o.blade);
        if (o.disc != null) P.disc(o.du ?? -w / 2 - .3, 2.75 + e, o.disc);
        if (o.win && y + 6.5 < W0.top) for (const x of [-.27, .27]) P.window(x * w, 4.75 + e, w * .36, .9);
        return q;
      },
      /** things on the ground, only where at least 1.3 m stay free for walkers. d: how far they reach from the wall */
      goods(k, u, w, d, h, f) { q.use(k, u); if (min(free(q.w, u - w / 2), q.room, free(q.w, u + w / 2)) < d + 1.3) return false; f(P, S); solids.push(block(q.w, u, d / 2, w, d, h)); return true; },
    };
    return q;
  }
  const marks = {}; // spots the activities need, filled while building

  /** flags on a line across the street, from wall to wall */
  function garland(q, x, z, up, n0) {
    const reach = s => { for (let d = 1; d < 9; d += .2) if (K.coll().hits({ x, z: z + s * d }, .05)) return d; return 0; }, a = reach(-1), b = reach(1); if (!a || !b) return;
    const y = K.ground(x, z) + up; q.S.at(null); const n = 11, A = [x - .6, y, z - a], B = [x + .6, y, z + b]; let p = A;
    for (let i = 1; i <= n; i++) { const t = i / n, r = [A[0] + (B[0] - A[0]) * t, y - .55 * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t]; q.S.bar(p, r, .007, '#2a2a2a', 3); const dz = (r[2] - p[2]) * .1, f = flag((n0 + i * 5) % FLAGS); q.S.quad([p[0] + .05, p[1] - .42, p[2] + dz], [r[0] - .06, r[1] - .42, r[2] - dz], [r[0], r[1], r[2] - dz], [p[0], p[1], p[2] + dz], '#e6e3dc', uv(f)); p = r; }
  }
  const BUILD = {
    food(q) {
      const { S, P } = q;
      for (const t of TASTES) { q.use(t.wall, t.u); P.stall(0, t.b, t.w, t.a, t.c, t.m); q.solids.push(block(q.w, t.u, .75, t.w, 1.5, 2.3)); if (t.k === 'mx') { P.tray(-.3, .97, 1.2, '#d8a84a', 'tri'); P.tray(.25, .97, 1.2, '#c0793a'); P.vase(.9, .97, 1.2, '#4f6b38', .2); } else if (t.k === 'in') { P.tray(-.25, .97, 1.2, '#b9803a', 'tri'); P.tray(.3, .97, 1.2, '#b9803a', 'tri'); P.vase(.85, .97, 1.2, '#8f6b35', .24); } else if (t.k === 'ma') { P.pot(-.15, .97, 1.2); P.tray(.4, .97, 1.2, '#b9a04e', 'cup'); P.pot(.95, .97, 1.15); } else { P.tray(-.25, .97, 1.2, '#a8692c', 'stick'); P.tray(.3, .97, 1.2, '#a8692c', 'stick'); P.vase(.85, .97, 1.2, '#a5813f', .26); } }
      // the kebab stand, its spit is a mesh of its own
      q.use('F21', 0); P.stall(0, 0, 3.4, '#8c2320', '#e6d9b8', 0); q.solids.push(block(q.w, 0, .75, 3.4, 1.5, 2.3)); S.box(.75, .97, .98, .5, .86, .08, '#77787a').box(.75, .97, 1.2, .44, .03, .4, '#8e8f90'); for (const y of [1.08, 1.3, 1.52]) S.quad([.55, y, 1.024], [.95, y, 1.024], [.95, y + .15, 1.024], [.55, y + .15, 1.024], '#ff9a55', uv(LAMP)); S.bar([.75, 1.84, 1.02], [.75, 1.84, 1.2], .012, '#8e8f90', 5); P.tray(-.05, .97, 1.2, '#b8452c'); P.tray(-.5, .97, 1.2, '#5f7d3c');
      marks.spit = { ...on(q.w, .75, 1.2) }; marks.spit.y = q.y + 1; q.use('F21', 0); P.blade(2.5, 3.9, 2.2, 0);
      // stairs up to a bar, a terrace with a pub, a trattoria
      q.use('F20', 8.2); P.stair(0, .95, 3.2, -1); P.sign(-4, 5.75, 4, 7); P.blade(.7, 3.6, 2, 12); q.solids.push(block(q.w, 8.2 - 2.6, .65, 5.6, 1.1, 4.2));
      q.shop('F20', 11.6, 3.6, 9, { aw: ['#2f6b45', '#e8e2d0'], disc: 2, du: 1.95 });
      q.shop('F24', -8, 5.2, 4, { win: 1, blade: 3, bu: -3.1 }); P.flagpole(-1.9, 4.6, flag(0)); P.flagpole(0, 4.6, flag(6)); P.flagpole(1.9, 4.6, flag(3));
      for (const s of [-1, 1]) { P.planter(s * 4.9, 1.75, 2.6, PI / 2); q.solids.push(block(q.w, -8 + s * 4.9, 1.75, .36, 2.6, .8)); } for (const x of [-3.4, 0, 3.4]) { P.planter(x, 3.15, x ? 2 : 1.2); q.solids.push(block(q.w, -8 + x, 3.15, x ? 2 : 1.2, .36, .8)); }
      const posts = [[-4.75, 3.15], [4.75, 3.15]]; for (const [x, z] of posts) S.box(x, 0, z, .08, 3, .08, '#3a2f27'); S.bar([-4.75, 2.98, 3.15], [4.75, 2.98, 3.15], .03, '#3a2f27', 5); for (let i = 0; i < 4; i++) P.bulbs([-4.6 + i * 3, 2.98, 3.15], [-3.2 + i * 2.4, 2.9, .3], 7, .25);
      for (const [x, z] of [[-3.3, 1.55], [0, 1.75], [3.3, 1.55]]) { P.table(x, z, .42); P.candle(x + .08, .745, z - .1); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; P.chair(x + .78 * sin(a), z + .78 * cos(a), a + PI, ['#4a3426', '#6d2a22', '#3a4a3c'][i % 3]); P.glass(x + .24 * sin(a), .745, z + .24 * cos(a), ['#c98a2c', '#c98a2c', '#7a1f2c', '#d9b65a'][i]); } q.solids.push(block(q.w, -8 + x, z, .7, .7, .75)); }
      marks.toast = { w: q.w, u: -8, d: 1.75 }; P.aframe(-5.6, 2.7, .3, 1);
      q.shop('F24', 4, 4.4, 6, { aw: ['#2d6a42', '#ece4d0'], blade: 15 }); for (const x of [-1.2, 1.2]) { P.table(x, 1, .34, '#d8d2c2'); P.candle(x, .745, 1); for (const s of [-1, 1]) P.chair(x + s * .62, 1, -s * PI / 2, '#2e5a3e'); q.solids.push(block(q.w, 4 + x, 1, 1.5, .6, .8)); }
      q.shop('F23', 9, 4, 17, { blade: 14 }); P.aframe(-2.6, .6, 0, 1); q.shop('F23', 1.5, 4.4, 11, { aw: ['#2c5a8c', '#ece9e0'], win: 1, disc: 0 }); q.shop('F23', -9, 4.2, 10, { win: 1, disc: 7 }); P.lantern(2.5, 2.6); P.lantern(-2.5, 2.6);
      for (const [x, w] of [[1.5, 1.5], [-6.4, 1.2], [-11.8, 1.2]]) q.goods('F23', x, w, .5, .8, p => p.planter(0, .28, w));
      q.shop('F19', -.5, 3.8, 31, { blade: 2 }); q.shop('F4', 0, 4, 8, { blade: 4 }); P.lantern(-2.4, 2.6); P.lantern(2.4, 2.6); q.shop('F1', 0, 3.6, 30, { disc: 2 }); q.use('F26', 0); P.sign(0, 3.4, 3.8, 23);
      let n = 0; for (const [x, z] of [[1366, 3494.6], [1376, 3494.2], [1386, 3493.9], [1396, 3496.4], [1406, 3495.8], [1416, 3495], [1425, 3494.5], [1328, 3499.2], [1337, 3498.8], [1262, 3504.6], [1274, 3503]]) garland(q, x, z, 6.1, n++ * 3);
      // the memorial at the foot of the alley
      q.use('ALLEY', -4.6); S.box(0, 1.12, .03, .74, .56, .05, '#8f9092'); P.pic(0, 1.15, .058, .68, .5, PLAQUE, 0); S.box(0, 0, .16, 1.1, .12, .26, '#a9a7a1'); for (let i = 0; i < 12; i++) { const x = -.42 + i * .076, h = .14 + (i * 7 % 5) * .02; S.bar([x, .12, .17], [x + .02, .12 + h, .15 + (i % 3) * .03], .005, '#52663f', 3); S.ball(x + .02, .13 + h, .15 + (i % 3) * .03, .034, i % 4 === 2 ? '#e8d98a' : '#f1efe9', 6, .7); }
    },
    main(q) {
      const { S, P } = q, dark = ['#23262c', '#3a3f48', '#6d5a45', '#23262c', '#585c60'], brown = ['#4a2c1b', '#1f1c1a', '#6b4327', '#2a1d16', '#7d5532'], loud = ['#7f2b2a', '#23262c', '#c9c2b2', '#2d4a6a', '#5b6b3a', '#c08a2e'];
      q.shop('M5', 3.2, 4.2, 12, { aw: ['#c9a227', '#26241f'] }); q.goods('M5', 4, 1.9, 1.5, 1.4, p => p.rail(0, 1, 1.8, 12, loud)); q.goods('M5', 1.7, 1.7, 1.5, 1.4, p => p.rail(0, 1, 1.6, 10, dark)); q.shop('M5', -3.2, 4, 16, { aw: ['#a82424', '#ece6d6'] }); q.goods('M5', -3, 1.9, 1.5, .8, p => p.capTable(0, 1, 1.8));
      q.shop('M7', 8, 4.4, 13, { blade: 5 }); P.suits(0, .75, 3.8, 1.6); for (const [x, a, b, c] of [[-1.3, '#22304a', '#e9e6dd', '#22304a'], [0, '#4b4e53', '#e1e6ee', '#4b4e53'], [1.3, '#5e4a35', '#efe9da', '#39332c']]) q.goods('M7', 8 + x, .55, .8, 1.5, p => p.dummy(0, .5, x * -.15, a, b, c));
      q.shop('M7', 0, 4.8, 14, { aw: ['#4a2c18', '#8a6236'], blade: 6 }); P.bags(0, 2.4, 1, 3.6, brown); q.goods('M7', .9, 1.9, 1.5, 1.4, p => p.rail(0, 1, 1.8, 11, brown)); q.goods('M7', -1.4, .6, .9, 1.5, p => p.dummy(0, .55, .2, '#2a1d16', '#d8d2c4', '#2d3a4c'));
      q.shop('M7', -7.8, 4, 15, { aw: ['#2a4a80', '#ebe7db'], disc: 5 }); q.goods('M7', -7.6, 1.9, 1.5, .8, p => p.capTable(0, 1, 1.8));
      q.shop('M9', 6, 4.4, 17, { blade: 7 }); q.shop('M9', 0, 4.2, 12, { aw: ['#26241f', '#c9a227'], win: 1 }); q.goods('M9', 0, 2.2, 1.5, 1.4, p => p.rail(0, 1, 2, 13, loud)); q.shop('M9', -6.4, 4.2, 13, { win: 1, blade: 5 }); P.suits(0, .75, 3.4, 1.6); q.goods('M9', -6.4, .6, .9, 1.5, p => p.dummy(0, .55, 0, '#2c3a55', '#ece8de', '#2c3a55'));
      q.shop('M10', 5, 4.2, 16, { aw: ['#a82424', '#ece6d6'], win: 1 }); q.goods('M10', 5, 2, 1.5, .8, p => p.capTable(0, 1, 1.9)); q.shop('M10', -3, 4.2, 14, { blade: 6 }); P.bags(0, 2.5, .8, 3.2, brown);
      q.shop('M11', 3, 4, 28, { disc: 2 }); q.shop('M11', -3, 4, 1, { aw: ['#b8542c', '#e8dcc0'] }); P.flagpole(-2.4, 3, flag(1)); P.flagpole(2.4, 3, flag(9));
    },
    antique(q) {
      const { S, P } = q;
      q.shop('A0', -1, 4.8, 23, { disc: 4 }); q.goods('A0', -3.2, 1.5, .75, 1.9, p => { p.wardrobe(-.1, .33); }); q.goods('A0', 1.2, 1.8, .85, 1.2, p => { p.armchair(-.4, .42, .15, '#6f2a30'); p.floorLamp(.5, .4); }); q.goods('A0', 3.6, 1.2, .7, 1.7, p => p.mirror(0, .5, .1));
      q.shop('A4', 0, 4.6, 22, { blade: 9 }); q.goods('A4', -2.8, .7, .5, 1.9, p => p.clock(0, .25)); q.goods('A4', -.6, 1.8, .8, 1, (p, s) => { p.chest(-.35, .3, .95, .85, .46, '#6b4229'); p.vase(-.6, .85, .3, '#5c7a86'); p.globe(-.1, .85, .3); p.chair(.6, .4, .3); }); q.goods('A4', 2.4, 1.5, .8, 1, p => p.frames(0, .2, 4));
      // the lamp dealer
      q.shop('A5', 0, 4.8, 21, {}); for (const x of [-1.6, 0, 1.6]) P.chandelier(x, 2.35, .55); P.carpet(-5, .75, 1.9, 1.3); P.window(0, 1, 3.6, 1.3);
      q.goods('A5', -.2, 1.2, .5, .9, p => { p.chest(0, .26, 1.1, .8, .42, '#50301d', 2); p.tableLamp(-.38, .8, .26, .9); }); q.goods('A5', 1.75, 1.1, .5, 1.6, p => { p.floorLamp(-.3, .26, 1.6, .22); p.floorLamp(.28, .28, 1.35, .2); }); q.goods('A5', -1.7, .8, .5, 1.7, p => p.mirror(0, .34, 0, .62, 1.5)); q.goods('A5', 3.8, 1.3, .5, .8, p => p.frames(0, .16, 3)); q.goods('A5', -3.2, .6, .5, 1.9, p => p.clock(0, .24));
      marks.lamp = { ...on(walls.A5, .1, .26) }; marks.lamp.y += .8; marks.dealer = on(walls.A5, .95, .55); marks.buyer = on(walls.A5, .1, 1.1);
      q.use('A3', -3.2, 1); P.van(0, 1.05); q.solids.push(block(q.w, -3.2, 1.05, 4.4, 1.7, 1.9)); marks.van = on(q.w, -3.2 - 2.75, 1.05); marks.hold = on(q.w, -3.2 - 2.36, 1.0); marks.hold.y += .52;
      q.shop('A6', -3.5, 4.8, 18, { blade: 8 }); q.goods('A6', -4.6, 1.4, .7, 1.9, p => p.wardrobe(0, .33, 1.1, 2)); q.goods('A6', -2.4, 1.5, .8, 1.1, p => { p.armchair(-.3, .42, -.1, '#3f5a4a'); p.horn(.5, 0, .4); }); q.shop('A6', 4, 4.4, 20, { win: 1 }); q.goods('A6', 3.2, 1.6, .7, .5, p => p.rugs(0, .2)); q.goods('A6', 5.6, 1, .6, 1.7, p => p.mirror(0, .42, -.1)); q.use('A6', 0); P.carpet(.2, .9, 1.9, 1.25, 1);
      q.shop('A7', -3, 4.6, 19, { blade: 9 }); q.goods('A7', -4, 1.2, .5, 1, (p, s) => { p.chest(0, .26, 1.05, .82, .42, '#7a6a52'); p.vase(-.3, .82, .26, '#c9c2ae'); p.tableLamp(.25, .82, .26, .8); }); q.goods('A7', -2, .6, .5, .9, p => p.chair(0, .26, .1, '#c9c2ae')); q.shop('A7', 4.6, 4.4, 22, { win: 1 }); q.goods('A7', 4.6, 1.3, .5, .9, p => p.frames(0, .16, 4)); q.goods('A7', 6.6, .55, .45, 1.9, p => p.clock(0, .22));
      q.shop('A8', 0, 4.4, 18, { disc: 7 }); q.goods('A8', -1.2, 1.2, .8, 1.2, p => p.armchair(0, .42, .2, '#8a6a3c')); q.goods('A8', .8, 1.6, .7, 1, p => { p.chest(0, .3, 1.2, .8, .45, '#50301d'); p.horn(-.3, .8, .3); p.vase(.35, .8, .3, '#7a3a2c'); });
      q.shop('A12', 0, 4.4, 20); q.goods('A12', 0, 2.6, .8, 1.2, p => { p.chair(-1, .4, .2); p.chair(-.4, .42, -.1, '#6d2a22'); p.table(.35, .42, .36); p.globe(.35, .75, .42); p.floorLamp(1.05, .4); }); q.shop('A13', 0, 4.2, 21, { win: 1 }); q.goods('A13', 0, 1.6, .7, 1.7, p => { p.mirror(-.4, .42, .1); p.frames(.5, .2, 2); });
      q.shop('A17', 0, 4.6, 19, { blade: 8, win: 1 }); q.goods('A17', -1, 1.3, .7, 1.9, p => p.wardrobe(0, .33)); q.goods('A17', 1.2, 1.4, .8, 1.2, p => { p.armchair(-.2, .42, .1, '#5b3040'); p.floorLamp(.5, .35); }); q.shop('A19', 0, 4.6, 18, {}); q.goods('A19', 0, 1.6, .5, 1.6, p => { p.frames(-.3, .16, 3); p.floorLamp(.6, .28, 1.5, .2); }); q.shop('A20', 0, 4.4, 20, { blade: 9 }); q.goods('A20', 0, 1.6, .7, .5, p => p.rugs(0, .2));
    },
    hill(q) {
      const { S, P } = q, veg = (p, x) => { p.crate(x, .42, .32, '#b8432c'); p.crate(x + .5, .42, .32, '#c9a23a'); p.crate(x, .1, .42, '#5f7d3c'); p.crate(x + .5, .1, .42, '#8a5a8a'); };
      const spices = p => { ['#b5432a', '#d09a2c', '#8c5a2c', '#6d7a3a', '#c8b48a'].forEach((c, i) => p.sack(-.9 + i * .45, .3, c)); };
      q.shop('U0', 0, 4.4, 28, { blade: 14 }); q.shop('U1', 0, 4.2, 31, { disc: 5, win: 1 }); q.shop('U2', 0, 4.2, 29, { aw: ['#0d5c3f', '#e8e4d6'] }); q.goods('U2', 0, 1.6, .7, .8, p => veg(p, -.25)); q.shop('U3', 0, 4.6, 30, { blade: 11, win: 1 }); q.shop('U7', 0, 4.2, 27, { disc: 6 }); q.goods('U7', 0, 2.3, .55, .5, spices); q.shop('U8', 0, 4.4, 25, { blade: 10, aw: ['#1f6b3a', '#e8e4d6'] }); q.goods('U8', 0, 1.6, .7, .8, p => veg(p, -.25));
      q.shop('U9', 0, 4.4, 24, { disc: 3 }); q.shop('U11', 0, 4.4, 26, { blade: 11 }); q.shop('U12', 0, 4.4, 30, { win: 1, blade: 10 });
      q.shop('G4', 0, 4.2, 29, { disc: 6 }); q.shop('G6', 0, 4.4, 25, { blade: 10, aw: ['#1f6b3a', '#e8e4d6'] }); q.goods('G6', 0, 1.6, .7, .8, p => veg(p, -.25)); q.shop('G9', 0, 4, 28, { win: 1 }); q.shop('G14', 0, 4.2, 30, { disc: 2 });
      q.shop('G17', 0, 4.6, 24, { aw: ['#b5832e', '#efe8d4'], blade: 11 }); q.goods('G17', 0, 1.8, .6, 1, (p, s) => { s.box(0, 0, .32, 1.7, .8, .46, '#7d5a38'); p.loaves(-.42, .8, .32); p.loaves(.42, .8, .32); }); q.shop('G18', 0, 4, 26, { disc: 3 }); q.shop('G19', 0, 4.8, 27, { aw: ['#8c3a14', '#efdcb4'], blade: 10 }); q.goods('G19', 0, 2.3, .55, .5, spices); q.shop('G22', 0, 4.2, 25, { win: 1 }); q.shop('G23', 0, 4.4, 26, { aw: ['#12555c', '#efe4c4'], disc: 3 }); q.goods('G23', 0, 1.8, .6, 1, (p, s) => { s.box(0, 0, .3, 1.7, .85, .44, '#4a3a30'); p.tray(-.5, .86, .3, '#b98a3a'); p.tray(0, .86, .3, '#9c6a2c'); p.tray(.5, .86, .3, '#b98a3a'); }); q.shop('G26', 0, 4.2, 29, {});
      q.use('G27', 6); P.sign(0, 3, 4, 28); q.shop('G27', -6, 4.4, 24, { disc: 2 }); q.goods('G27', -6, 2.3, .55, .5, spices);
      // the outer court of the mosque: a shoe rack, two low benches with a woven runner and a board with the house rules
      const f = FAITH, w = { x: f.x, z: f.z, yaw: f.ry }, c = spot(w, 9.4, 18.6), y = K.ground(c.x, c.z, f.y + .47); S.move(f.x, y, f.z, f.ry);
      for (const z of [17.2, 20.4]) { S.box(9.4, .36, z, .5, .06, 2.4, '#7d6248'); for (const s of [-1, 1]) S.box(9.4, 0, z + s * .95, .42, .36, .08, '#6d543d'); S.quad([9.14, .426, z + 1.1], [9.66, .426, z + 1.1], [9.66, .426, z - 1.1], [9.14, .426, z - 1.1], '#e9e4da', uv(RUG2)); q.solids.push({ ...block(w, 9.4, z, .5, 2.4, .4), top: y + .42 }); }
      S.box(9.3, 0, 14.5, .34, .04, 1.3, '#7d6248'); for (const h of [.3, .62, .94]) S.box(9.3, h, 14.5, .34, .025, 1.3, '#8a6d50'); for (const s of [-1, 1]) S.box(9.3, 0, 14.5 + s * .66, .34, 1, .03, '#7d6248'); for (let i = 0; i < 11; i++) { const h = [.04, .325, .645][i % 3], z = 13.98 + (i / 3 | 0) * .3, k = ['#23211f', '#6b4a32', '#d8d4ca', '#3a4556'][i * 3 % 4]; for (const s of [-.05, .05]) { S.box(9.31, h, z + s, .25, .05, .085, k); S.box(9.38, h + .05, z + s, .11, .035, .08, k); } } q.solids.push({ ...block(w, 9.3, 14.5, .36, 1.35, 1), top: y + 1 });
      for (const s of [-.27, .27]) S.bar([8 + s, 0, 23.2], [8 + s, 1.5, 23.2], .018, '#6b6f70', 5); S.box(8, .72, 23.2, .64, .82, .03, '#6b6f70'); P.pic(8, .74, 23.218, .58, .77, RULES); 
      marks.seat = { ...spot(w, 9.4, 17.2), y, yaw: f.ry + PI / 2, r: 1.7 }; marks.shoes = { ...spot(w, 9.0, 16.4), y, yaw: f.ry + PI / 2 };
    },
  };
  BUILD.yard = q => yard(K, q);
  // where a zone lies: boxes of x0, x1, z0, z1. The yard lies within the box of the hill and comes first
  const zones = { yard: BOX, food: [1236, 1445, 3488, 3507], main: [1431, 1541, 3545, 3565], antique: [1400, 1458, 3574, 3705], hill: [1546, 1746, 3558, 3712] };
  const Z = Object.entries(zones).map(([id, b]) => ({ id, b, d: 1e9, mesh: null, solids: null, people: [] }));
  const ready = z => { const [x0, x1, z0, z1] = z.b, c = K.coll(); if (!c?.hasRoad) return false; for (const x of [x0, x1]) for (const y of [z0, z1]) { const i = Math.floor(x / 500), j = Math.floor(y / 500); if (!g.streamer.isChunkLoaded?.(i, j) || !c.hasRoad(i, j) || c.warmAt?.(x, y, 1) === false) return false; } return true; };
  function build(z) {
    const q = pen(); BUILD[z.id](q); q.S.at(null); const m = K.add(q.S.mesh(mat, NAME + z.id + '-levels')); m.userData.place = ID; m.visible = false; z.mesh = m; z.solids = K.solid(q.solids);
    const who = (id, p, yaw, o) => { const a = { id: 'itaewon-' + id, uid: 'itaewon-' + id, ...p, yaw, mode: 'stand', p: Math.random(), ...o }; z.people.push(a); return a; };
    if (z.id === 'food') { for (const t of TASTES) t.who = who(t.k, on(walls[t.wall], t.u - .5, .5), walls[t.wall].yaw, { age: 34, sex: t.sex, duty: true, col: t.col, task: 'serve' }); marks.cook = who('cook', on(walls.F21, .1, .5), walls.F21.yaw, { age: 46, sex: '남자', duty: true, col: 0x7a221e, task: 'prep' }); const { w, u, d } = marks.toast; marks.pals = [1, 2, 3].map(i => { const a = PI / 4 + i * PI / 2; return who('pal' + i, on(w, u + .78 * sin(a), d + .78 * cos(a)), w.yaw + a + PI, { age: [28, 41, 33][i - 1], sex: ['여자', '남자', '여자'][i - 1], mode: 'sit', seatHeight: .46, smile: .8 }); }); marks.stool = { ...on(w, u + .78 * sin(PI / 4), d + .78 * cos(PI / 4)), yaw: w.yaw + PI / 4 + PI }; }
    if (z.id === 'yard') { light = pools(K, ID); const { x, z: Z0 } = DECK, y = K.ground(x, Z0); marks.elders = [[-.75, -.72, PI, 74, '여자'], [.55, -.72, PI, 78, '남자']].map(([a, b, yaw, age, sex], i) => who('elder' + i, { x: x + a, y, z: Z0 + b }, yaw, { age, sex, mode: 'sit', seatHeight: .41, smile: .5 })); marks.deck = { x: x - .55, y, z: Z0 + .72, yaw: 0 }; const s = step(0); marks.hop = { x: s.x, y: K.ground(s.x, s.z - .7), z: s.z - .7 }; }
    if (z.id === 'antique') marks.owner = who('dealer', marks.dealer, walls.A5.yaw - .35, { age: 63, sex: '남자' });
    if (z.id === 'hill') { who('baker', on(walls.G17, 1.5, .45), walls.G17.yaw, { age: 38, sex: '남자', duty: true, col: 0xcbb48a }); who('grocer', on(walls.G19, 1.7, .45), walls.G19.yaw, { age: 44, sex: '여자', duty: true, col: 0x2f6a45 }); }
    arm(z.id);
  }

  // ---- small moving things: the spit, and what the player holds
  const small = f => { const S = shapes(THREE), P = parts(THREE, S); f(P, S); const m = S.mesh(mat, NAME + 'thing'); m.castShadow = false; m.visible = false; m.userData.place = ID; m.matrixAutoUpdate = true; return K.add(m); };
  const spit = small((P, S) => { S.box(0, -.02, 0, .3, .02, .3, '#8e8f90'); S.bar([0, 0, 0], [0, .86, 0], .01, '#9a9b9c', 5); const r = [.12, .15, .165, .175, .18, .175, .165, .15, .125, .09]; for (let i = 0; i < r.length - 1; i++) S.geo(new THREE.CylinderGeometry(r[i + 1], r[i], .072, 16, 1), '#ffffff', P.at(0, .1 + i * .072, 0, i * .7)); S.ball(0, .77, 0, .05, '#b8432c', 8); });
  { const c = spit.geometry.attributes.color, p = spit.geometry.attributes.position, k = new THREE.Color(); for (let i = 0; i < p.count; i++) if (p.getY(i) > .09 && p.getY(i) < .755 && hypot(p.getX(i), p.getZ(i)) > .05) { const a = Math.atan2(p.getX(i), p.getZ(i)), n = .5 + .5 * sin(a * 5 + p.getY(i) * 40) * sin(a * 3 - p.getY(i) * 23); k.setRGB(.42 + .2 * n, .2 + .13 * n, .1 + .07 * n, THREE.SRGBColorSpace); c.setXYZ(i, k.r, k.g, k.b); } }
  const wrap = small((P, S) => { S.geo(new THREE.CylinderGeometry(.036, .03, .13, 10), '#e4ded0', P.at(0, 0, 0)); S.geo(new THREE.CylinderGeometry(.033, .035, .05, 10), '#d3ab6b', P.at(0, .085, 0)); S.ball(.008, .11, 0, .022, '#7d4a2a', 6).ball(-.014, .112, .008, .015, '#6f8a42', 5); });
  const lamp = small(P => P.tableLamp(0, 0, 0, 1.1));
  const shoes = small((P, S) => { for (const s of [-.07, .07]) S.box(s, 0, 0, .09, .055, .27, '#3a3532').box(s, .055, -.05, .085, .04, .15, '#3a3532').box(s, 0, 0, .096, .014, .28, '#d8d4ca'); });
  let bones = null; const V = new THREE.Vector3(), V2 = new THREE.Vector3();
  function wrists(out) { // between the hands, or in front of the chest when the bones are not there
    const p = g.getPerson?.(), ok = b => { let o = b; while (o && o !== p) { if (!o.visible) return false; o = o.parent; } return !!o; };
    if (p && (!bones || !ok(bones.R))) { bones = null; const b = {}; p.traverse(o => { if (o.name === 'WristR' && ok(o)) b.R = o; else if (o.name === 'WristL' && ok(o)) b.L = o; }); if (b.R && b.L) bones = b; }
    if (bones) { bones.R.getWorldPosition(out); bones.L.getWorldPosition(V2); out.add(V2).multiplyScalar(.5); out.x += sin(st.yaw) * .07; out.z += cos(st.yaw) * .07; } else out.set(st.pos.x + sin(st.yaw) * .36, st.pos.y + 1.05, st.pos.z + cos(st.yaw) * .36); return out;
  }
  let held = null; const hold = m => { if (held) held.visible = false; held = m; if (m) { m.castShadow = false; m.visible = true; } };

  // ---- one activity at a time. until() and wait() end with END when the player goes away
  let job = null, card = null; const talkers = new Set();
  const until = (ok, s = 60) => new Promise((yes, no) => job ? job.wait.push({ ok, t: s, yes, no }) : no(END)), wait = s => until(() => false, s);
  const say = (who, text, s = 4) => { const a = who.talk ||= { x: who.x, y: who.y, z: who.z, height: who.mode === 'sit' ? 1.25 : 1.68 }; speak(a, text, s); talkers.add(a); };
  const hush = a => { a.el?.remove(); a.el = null; talkers.delete(a); };
  function press(q, s = 60) {
    const j = job;
    let hit = false;
    j.prompt = Object.assign(q, { run: () => { hit = true; } });
    return until(() => hit, s).finally(() => { j.prompt = null; });
  }
  const context = { G: () => g, signal: K.signal };
  async function run(name, at, reach, f) {
    if (job || !K.onFoot() || g.hands?.busy) return;
    const here = visitor(context);
    const me = job = { name, at, reach, wait: [], prompt: null, seat: null };
    me.playing = () => job === me && here() && K.away(at.at || at) <= reach &&
      (name !== 'hop' || K.onFoot()) && (name !== 'lamp' || K.onFoot() || g.hands?.busy);
    try { await f(me); } catch (e) { if (e !== END) console.warn('[places]', ID, e); } finally { if (job === me) finish(); }
  }
  function finish() { const j = job; if (!j) return; job = null; j.end?.(); j.seat?.stop(); releaseLamp(j); hold(null); shoes.visible = false; for (const w of j.wait) w.no(END); }
  async function touch(p, o = {}) {
    const j = job;
    if (!j?.playing()) throw END;
    const ok = g.hands ? await g.hands.do('use_at', p, { hand: 'loose', reach: .35, hold: .3, ...o }) : true;
    if (!j.playing()) throw END;
    return ok;
  }
  const eat = async (how, thing) => { if (thing) hold(thing); g.hands?.react?.(how, { seconds: how === 'sip' ? 4.2 : how === 'snack' ? 4.6 : 3.6 }); await wait(how === 'warm' ? 3.4 : 4.4); hold(null); };

  /** the passport page: four round stamps, shown for a moment */
  function passport(k) {
    card?.remove(); const e = card = D.createElement('div'); e.id = 'ith-pass'; e.setAttribute('role', 'status'); e.translate = false;
    e.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:6;pointer-events:none;padding:10px 14px;border-radius:10px;background:#f1ead8;color:#33404f;box-shadow:0 6px 22px rgba(0,0,0,.4);font:600 12px/1.3 system-ui,sans-serif;text-align:center';
    const h = D.createElement('div'); h.textContent = K.fill(T('이태원 맛 여권 {0}/4'), { 0: stamps.size }); const r = D.createElement('div'); r.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    TASTES.forEach((t, i) => { const c = D.createElement('div'), got = stamps.has(t.k), ink = ['#b0382c', '#a8641c', '#1f6470', '#5c3a78'][i]; c.textContent = T(t.n); c.style.cssText = `width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px ${got ? 'double' : 'dashed'} ${got ? ink : '#b9b09a'};color:${got ? ink : '#b9b09a'};transform:rotate(${got ? [-12, 8, -6, 14][i] : 0}deg)`; if (t.k === k) c.animate?.([{ transform: 'scale(1.9)', opacity: 0 }, { transform: `rotate(${[-12, 8, -6, 14][i]}deg)`, opacity: 1 }], { duration: 260, easing: 'ease-in' }); r.append(c); });
    e.append(h, r); D.body.append(e); setTimeout(() => { e.remove(); if (card === e) card = null; }, 5200);
  }
  const taste = t => run('taste', marks[t.k], 9, async j => {
    const m = marks[t.k]; if (!await K.pay(t.won, { valid: j.playing }) || !j.playing()) return; if (!stamps.size) K.toast('작은 여권을 받았어요. 네 나라를 맛보고 도장을 모아 보세요');
    say(t.who, t.cry, 2.6); t.who.nod = 1; if (!await touch({ ...m.take }, { hand: 'cup', palm: [-.3, .9, 0], hold: .35 })) throw END; K.cue('note', .25); say(t.who, T(t.hi), 4); await eat(t.do, t.do === 'warm' ? wrap : null); t.who.nod = 0;
    if (stamps.has(t.k)) { await K.reward('taste-' + t.k, 20, { fx: 'eat' }); K.say('{0} {1}, 또 먹어도 맛있어요', { 0: T(t.n), 1: T(t.d) }); return; }
    if (!await press({ ...m.at, r: 2.4, icon: '🛂', label: '여권에 도장 찍기' }, 40)) return; if (!await touch({ ...m.take }, { hand: 'fist', palm: [0, -1, 0], push: .04, hold: .3 })) return;
    K.cue('kiosk_tap', .5, m.at.x, m.at.z); stamps.add(t.k); passport(t.k); await K.reward('taste-' + t.k, 20, { fx: 'eat' }); await wait(1.4);
    if (stamps.size === 4) { say(t.who, T('네 나라 다 도셨네요!'), 5); await K.reward('passport', 60); K.toast('맛 여권을 다 채웠어요'); } else K.say('도장 {0}개. 다음 나라 노점은 이 길에 있어요', { 0: stamps.size });
  });
  let turnTo = 0;
  const kebab = () => run('kebab', marks.kebab, 7, async j => {
    if (!await K.pay(9000, { valid: j.playing }) || !j.playing()) return; say(marks.cook, 'Merhaba!', 2.4); await wait(1.2); let good = 0; job.brown = 0; job.grill = 1; say(marks.cook, T('노릇해지면 돌려 주세요. 너무 이르면 덜 익어요'), 5);
    for (let i = 0; i < 3; i++) {
      job.brown = 0; job.call = 0; const q = { ...marks.kebab, r: 2.4, icon: '🥙', label: '꼬챙이 돌리기' }; if (!await press(q, 30)) return; const b = job.brown; // golden from 3 to 6 seconds
      if (!await touch({ x: marks.spit.x, y: marks.spit.y + .8, z: marks.spit.z }, { hand: 'pinch', palm: [0, -1, 0], reach: .25, hold: .45, back: .2, touch: () => { turnTo += PI * .5; K.cue('switch', .3, marks.spit.x, marks.spit.z); } })) throw END;
      const ok = b > 2.8 && b < 6.5; if (ok) good++; say(marks.cook, T(ok ? '딱 좋아요!' : b <= 2.8 ? '조금 일러요' : '앗, 조금 탔어요'), 2.4); await wait(.7);
    }
    job.grill = 0; marks.cook.task = 'prep'; say(marks.cook, T('이제 얇게 썰어서 말아 드릴게요'), 3); for (let i = 0; i < 4; i++) { await wait(.55); K.cue('hit_person_1', .08, marks.spit.x, marks.spit.z); turnTo += .5; }
    if (!await press({ ...marks.kebab, r: 2.6, icon: '🥙', label: '케밥 받기' }, 60)) return; if (!await touch({ ...marks.pass }, { hand: 'cup', palm: [-.3, .9, 0] })) throw END; K.cue('note', .3); say(marks.cook, 'Afiyet olsun!', 4); await eat('warm', wrap); await eat('warm', wrap);
    await K.reward('kebab', 20 + good * 10, { fx: 'eat' }); K.toast(good === 3 ? '완벽하게 구운 케밥이에요' : good ? '직접 돌린 케밥이라 더 맛있어요' : '조금 서툴러도 맛은 좋아요');
  });
  // Keep an accepted purchase or a delivery fee for its visitor until loading the van.
  const orders = new Set();
  function myOrder() { for (const order of orders) if (order.owns()) return order; }
  function releaseLamp(j) {
    if (j.grip) g.hands?.carry?.(null, { only: j.grip });
    j.grip = null;
  }
  const antique = () => run('lamp', marks.buyer, 60, async j => {
    const o = marks.owner;
    let order = myOrder(), price = 48000;
    if (!order) {
      say(o, T('1960년대 물건이에요. 갓은 새로 씌웠고요'), 5); lampOn(true);
      const first = await K.ask('앤틱 램프', '주인이 4만 8천 원을 불러요. 어떻게 할까요?', ['조금만 깎아 주세요', '받침에 흠집이 있네요', '그 값에 살게요']); if (!j.playing() || first < 0) return; price = [42000, 38000, 48000][first];
      if (first < 2) { say(o, T(first ? '눈이 좋으시네. 그럼 3만 8천 원' : '첫 손님이니까 4만 2천 원'), 5); await wait(1.4); const more = await K.ask('앤틱 램프', '주인이 웃으며 램프를 닦아요.', ['차까지 제가 옮길게요, 3만 5천 원에', '좋아요, 그렇게 할게요']); if (!j.playing() || more < 0) return; if (!more) { price = 35000; say(o, T('하하, 졌다. 대신 조심히 들어 주세요'), 4); } else say(o, T('고맙습니다. 좋은 집에 가네요'), 4); }
      const owns = samePlayer(context);
      const reserve = fee => { order = { owns, fee }; orders.add(order); };
      const valid = () => j.playing() && K.away(marks.buyer) <= 6;
      const paid = await K.pay(price, { valid, paid: () => reserve(0) });
      if (!valid()) return;
      if (!paid) {
        reserve(5000);
        say(o, T('그럼 배달 짐만 옮겨 줄래요? 수고비 드릴게요'), 5);
      }
    }
    lampOn(true); if (!await touch(marks.lamp, { hand: 'cup', palm: [-1, 0, 0], reach: .45, hold: .3 })) return; lampOn(false); hold(lamp); j.grip = { two: true, wide: .1 }; g.hands?.carry?.('carry_thing', { arg: j.grip }); K.cue('note', .25); K.toast('길모퉁이 배달차까지 들고 가세요');
    const map = g.map, old = map?.dest, mark = { x: marks.van.x, z: marks.van.z, label: T('배달차') }; if (map) map.dest = mark; j.end = () => { if (map?.dest === mark) { if (old) map.dest = old; else map.clearDest?.(); } };
    const load = await press({ ...marks.van, r: 2.2, icon: '🛋️', label: '차에 싣기' }, 300);
    if (!j.playing()) return;
    if (!load) { K.toast('주인이 램프를 다시 받아 두었어요'); return; }
    releaseLamp(j);
    if (!await touch(marks.hold, { hand: 'cup', palm: [-1, 0, 0], reach: .5, hold: .4 })) { K.toast('주인이 램프를 다시 받아 두었어요'); return; }
    hold(null); orders.delete(order); K.cue('hit_person_2', .1, marks.hold.x, marks.hold.z); lamp.position.set(marks.hold.x, marks.hold.y, marks.hold.z); lamp.visible = true;
    const r = await K.reward('lamp', 40, { won: K.times('lamp') ? 0 : order.fee, fx: 'fun', icon: '🏮' });
    if (!j.playing()) return;
    K.toast(r.first ? '램프를 담요에 싸서 실었어요. 저녁에 집으로 보내 준대요' : '램프를 하나 더 실었어요'); await wait(2.5);
  });
  function lampOn(v) { lamp.visible = v; if (v) lamp.position.set(marks.lamp.x, marks.lamp.y, marks.lamp.z); }
  const toast = () => run('toast', marks.stool, 6, async j => {
    if (!await K.pay(6000, { valid: j.playing }) || !j.playing()) return; const pals = marks.pals; job.seat = K.hold(marks.stool, { seat: .46, doing: 'cup', focusY: 1.2, onStop: () => { if (job?.name === 'toast') finish(); } }); const doing = n => { const s = st.seat; if (s && job?.seat?.on) s.doing = { do: n }; };
    say(pals[1], 'Hi! 어서 와요, 여기 앉아요', 3.5); K.toast('레모네이드가 나왔어요. 잔이 모이면 같이 부딪치세요'); await wait(2.6);
    const cries = [['Cheers!', 'Santé!', '¡Salud!'], ['Şerefe!', 'Prost!', 'Cin cin!'], ['건배!', '건배!', '건배!']]; let hit = 0;
    for (let i = 0; i < 3; i++) {
      say(pals[i], T(['우리 나라 말로 먼저 할게요', '이번엔 다른 말로!', '마지막은 한국말로!'][i]), 2.4); await wait(1.6); pals.forEach(p => { p.nod = 1; p.smile = 1; }); const ok = await press({ ...marks.stool, r: 1.5, icon: '🥂', label: '잔 부딪치기' }, 6);
      doing('high_hand'); await wait(.35); pals.forEach((p, k) => say(p, cries[i][k], 2)); if (ok) { hit++; K.cue('note', .5); } await wait(1.5); pals.forEach(p => { p.nod = 0; p.smile = .8; }); doing('sip'); await wait(3.2); doing('cup');
    }
    say(pals[0], T('또 놀러 와요!'), 5); await K.reward('toast', 15 + hit * 10, { fx: 'talk' }); K.toast('세 나라 말로 건배를 배웠어요'); await until(() => !job?.seat?.on, 45);
  });
  const sit = () => run('sit', marks.seat, 6, async () => {
    const s = marks.shoes; shoes.position.set(s.x, s.y + .01, s.z); shoes.rotation.y = s.yaw; shoes.visible = true; job.seat = K.hold({ x: marks.seat.x, y: marks.seat.y, z: marks.seat.z, yaw: marks.seat.yaw }, { seat: .43, doing: 'hands_lap', focusY: 1.15, onStop: () => { if (job?.name === 'sit') finish(); } }); if (st.seat) st.seat.indoors = true;
    const h = K.hour(), dusk = h > 16.6 && h < 20; K.toast(dusk ? '신발을 벗고 앉았어요. 도시 너머로 해가 져요' : '신발을 벗고 앉았어요. 마당이 조용해요'); await wait(12); const r = await K.reward(dusk ? 'sunset' : 'quiet', dusk ? 40 : 20, { fx: 'leisure' }); if (r.first) K.toast(dusk ? '노을과 함께 마음이 가라앉았어요' : '잠깐 쉬니 숨이 고르게 돌아와요'); await until(() => !job?.seat?.on, 600);
  });

  const rest = () => run('rest', marks.deck, 6, async () => {
    job.seat = K.hold(marks.deck, { seat: .41, doing: 'hands_lap', focusY: 1.1, onStop: () => { if (job?.name === 'rest') finish(); } }); const e = marks.elders, up = mild(), now = season();
    if (up) { say(e[0], T(now.cold ? '추운데 여기 잠깐 앉았다 가요' : '여기 잠깐 앉았다 가요'), 4); await wait(4.5); say(e[1], T(now.fruit ? '감 몇 개는 까치 먹으라고 남겨 뒀어요' : '저 감나무가 이 집보다 오래됐어요'), 5); await wait(5.5); say(e[0], T(now.fruit ? '감 하나 먹어 봐요. 우리 나무에서 딴 거예요' : '보리차 한 잔 해요'), 4); await wait(2); if (st.seat) st.seat.doing = { do: now.fruit ? 'snack' : 'sip' }; await wait(4.6); if (st.seat) st.seat.doing = { do: 'hands_lap' }; } else await wait(10);
    const r = await K.reward('persimmon', 20, { fx: up ? 'talk' : 'leisure' }); if (r.first) K.toast('동네 마당에서 잠깐 숨을 돌렸어요'); await until(() => !job?.seat?.on, 600);
  });
  /** hopscotch: every press is one hop to the next square. Pressed in the air: a foot on the line. Too late: the other foot touches down */
  const hopscotch = () => run('hop', marks.hop, 6, async round => {
    const n = HOP.beats.length, q = { x: 0, z: 0, r: 9, icon: '🦶', label: '다음 칸으로 뛰기' }; let out = 0, t0 = 0; K.toast('발이 땅에 닿을 때마다 눌러서 뛰세요. 하늘에서 돌아 나와요');
    st.yaw = 0; if (!await press(Object.assign(q, { x: marks.hop.x, z: marks.hop.z }), 20)) return;
    if (!round.playing()) return;
    for (let i = 0; i <= n && !out; i++) {
      const to = i < n ? step(i) : { x: HOP.x, z: marks.hop.z, yaw: PI, two: true }; round.hop = { x0: st.pos.x, z0: st.pos.z, x: to.x, z: to.z, yaw: to.yaw, t: 0 }; st.vy = 3.2; st.onGround = false; st.contact = null;
      if (i === n) { await wait(.5); break; }
      t0 = round.time;
      await press(Object.assign(q, { x: to.x, z: to.z }), 1.6);
      if (!round.playing()) return;
      const gap = round.time - t0; K.cue('hit_person_1', .05, to.x, to.z); out = inTime(gap);
    }
    if (!round.playing()) return;
    round.hop = null; const e = mild() && marks.elders[1];
    if (out) { K.toast(out < 0 ? '너무 빨라서 금을 밟았어요. 처음부터 다시!' : '머뭇거리다 발을 디뎠어요. 처음부터 다시!'); if (e) say(e, T('아이고, 아깝다!'), 3); return; }
    if (e) say(e, T('잘하네! 나도 어릴 때 많이 했지'), 4); const r = await K.reward('hop', 40, { fx: 'leisure' }); K.toast(r.first ? '한 번도 금을 밟지 않고 하늘까지 다녀왔어요!' : '이번에도 깔끔하게 다녀왔어요');
  });

  // ---- what E offers when nothing is going on
  const idle = [], open = () => { const h = K.hour(); return h >= 11 && h < 23; }, mild = () => { const h = K.hour(); return h >= 11 && h < 17 && !/rain|snow/.test(g.weather?.mode || ''); }; // when the two neighbors sit outside
  function arm(id) {
    if (id === 'food') {
      for (const t of TASTES) { const w = walls[t.wall], at = on(w, t.u, 1.95), take = on(w, t.u + .1, 1.35); take.y += 1.02; const label = K.fill(T('{0} {1} 맛보기, {2}원'), { 0: T(t.n), 1: T(t.d), 2: t.won.toLocaleString() }); marks[t.k] = { at, take, x: at.x, z: at.z }; idle.push({ ...at, r: 1.7, icon: '🍽️', label, ok: open, run: () => taste(t) }); }
      marks.kebab = on(walls.F21, .55, 1.95); marks.pass = on(walls.F21, .2, 1.35); marks.pass.y += 1.05; idle.push({ ...marks.kebab, r: 1.8, icon: '🥙', label: '케밥 굽고 먹기, 9,000원', ok: open, run: kebab }); idle.push({ ...marks.stool, r: 2, icon: '🥂', label: '테라스에 합석하기, 6,000원', ok: open, run: toast });
    } else if (id === 'yard') { idle.push({ ...marks.hop, r: 1.5, icon: '🦶', label: '사방치기 하기', run: hopscotch }); idle.push({ ...marks.deck, z: marks.deck.z + .6, r: 1.5, icon: '🪵', label: '평상에 앉기', run: rest }); } else if (id === 'antique') { idle.push({ ...marks.buyer, r: 1.7, icon: '🏮', get label() { return myOrder() ? '램프 들기' : '앤틱 램프 흥정하기'; }, ok: open, run: antique }); lampOn(true); } else if (id === 'hill') idle.push({ ...marks.seat, icon: '🌇', label: '신발 벗고 조용히 앉기', run: sit });
  }

  let clock = 0, mine = null, cl0 = null, light = null; // the light of the lamps in the yard
  function look() {
    const { x, z } = st.pos, inHall = !!st.home?.active; for (const q of Z) { const [a, b, c, d] = q.b; q.d = hypot(max(a - x, 0, x - b), max(c - z, 0, z - d)); if (!q.mesh && q.d < 170 && ready(q)) { build(q); break; } }
    const near = Z.filter(q => q.mesh).sort((a, b) => a.d - b.d), slope = near[0]?.d < 3 && near[0].id === 'hill' && z > 3620, second = near[0]?.id === 'food' ? null : near.find((q, i) => i && (!slope || q.id === 'yard') && q.id !== 'food' && q.d < 80); near.forEach((q, i) => { q.mesh.visible = !inHall && (i ? q === second : q.d < 140); }); // the block with the hotel stands between the food street and the rest
    const cl = K.coll(), list = (near[0]?.id === 'yard' ? mild() : open()) && near[0]?.d < 45 && near[0].people.length ? near[0].people : null; if (cl) { if (cl.outdoorVisitors === mine && mine && list !== mine) delete cl.outdoorVisitors; if (list && !cl.outdoorVisitors) cl.outdoorVisitors = list; if (list) { mine = list; cl0 = cl; } }
    spit.visible = !!marks.spit && !inHall && K.away(marks.spit) < 32 && open(); if (!job && marks.lamp) lamp.visible = !inHall && K.away(marks.lamp) < 32 && open();
    mat.emissiveIntensity = .05 + K.dark() * 1.35;
  }
  const part = {
    near(x, z, out) {
      if (job) {
        if (job.prompt && job.playing()) K.prompt(out, job.prompt);
        return;
      }
      if (g.hands?.busy) return;
      for (const q of idle) K.prompt(out, q);
    },
    tick(dt) {
      if ((clock -= dt) < 0) { clock = .4; look(); } light?.tick(dt);
      if (spit.visible) { spit.position.set(marks.spit.x, marks.spit.y, marks.spit.z); const y = spit.rotation.y; if (!job?.grill) turnTo += dt * .25; spit.rotation.y = y + (turnTo - y) * min(1, dt * 4); }
      // Checking after interpolation can drag a new character back to the board.
      if (job && !job.playing()) {
        if (held === lamp && K.away(job.at) > job.reach) K.toast('주인이 램프를 다시 받아 두었어요');
        finish();
      }
      if (job) {
        const j = job, h = j.hop; j.time = (j.time || 0) + dt; if (h && h.t < 1) { h.t = min(1, h.t + dt / .32); st.pos.x = h.x0 + (h.x - h.x0) * h.t; st.pos.z = h.z0 + (h.z - h.z0) * h.t; const d = h.yaw - st.yaw; st.yaw += Math.atan2(sin(d), cos(d)) * min(1, dt * 12); }
        if (j.grill) { j.brown += dt; if (j.brown > 3 && !j.call) { j.call = 1; say(marks.cook, T('지금이에요!'), 2.6); K.cue('note', .2, marks.spit.x, marks.spit.z); } }
        j.off = K.onFoot() || j.seat?.on || g.hands?.busy ? 0 : (j.off || 0) + dt;
        if (j.off > 1.5) finish();
        else for (let i = j.wait.length; i--;) { const w = j.wait[i], ok = w.ok(); if (ok || (w.t -= dt) <= 0) { j.wait.splice(i, 1); w.yes(!!ok); } }
      }
      if (held) { wrists(V); held.position.set(V.x, V.y - (held === lamp ? .12 : -.02), V.z); held.rotation.y = st.yaw; }
      for (const a of talkers) { bubble(a, dt); if (!a.el) talkers.delete(a); }
    },
    dispose() { finish(); for (const a of [...talkers]) hush(a); card?.remove(); if (cl0 && cl0.outdoorVisitors === mine) delete cl0.outdoorVisitors; map.dispose(); glowMap.dispose(); mat.dispose(); },
    test: { Z, marks, idle, get job() { return job; }, stamps, walls },
  };
  return part;
}

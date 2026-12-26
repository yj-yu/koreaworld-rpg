// Tongin Market in Seochon: food shops with heaped plates on both sides, and the lunch box
// that is paid with old brass coins. At the desk 10,000 won become a string of 20 coins and a black tray; walk along the lane, lay coins
// down at the shops with the member card, and have dishes put in the tray until the coins are gone; then sit at the tables
// and eat what you chose with chopsticks. Without coins (the desk closes at 15 or 16) a shop sells one dish for won, eaten standing.
//   Where: the lane is 자하문로15길 (OpenStreetMap contributors, ODbL). Desk and tables stand in the lane as they do while the market's hall is being renovated
//   (autumn 2026 to January 2027, a visitor's notes). Which shop stands where, sizes, arches and signs are estimates after free
//   photographs, and no shop's own name is shown. Rules, hours and coins: market-food-core.js. One mesh, a small second one while something is in the hand.
import { visitor } from '../lib/visitor.js';
import { pause } from './pause.js';
import * as R from './market-food-core.js';
import { sheet, paint, builder, hand, takeSeat, chopsticks, crowd, solids, block, voices, route, chance, nightOf, smooth, cue, won, PIC, signUv, cellUv } from './market-table.js';

const { sin, cos, PI, hypot, min, max, abs, floor } = Math;
// the middle between the house fronts of the map on both sides (they stand 6 to 7.5 m apart): the line of the street itself touches the southern houses
const LANE = [[-754.4, -1569.5], [-750.4, -1570.25], [-734.75, -1572.9], [-715, -1575.25], [-703.4, -1576.7], [-690.75, -1578.1], [-677.9, -1580.1], [-668.4, -1581.3], [-651.4, -1584.6], [-632, -1587.9], [-621.25, -1589.9], [-614, -1590.9]];
const HALF = 2.9, A0 = 6, A1 = 129, LAMPS = 9;          // half width of the lane, ends of the food shops along it, metres from lamp to lamp
// The roof over the lane is the one of props-ext/market-arcade-look.js (market-lanes.js, 'tongin'; eaves at 5.2 m, the crown .84 m over them), its tubes light the paving.
export const SHOPS = [[22, 1, 'japchae'], [33, -1, 'egg'], [57, 1, 'tteok'], [69, -1, 'jeon'], [81, 1, 'chicken'], [93, -1, 'pumpkin'], [105, 1, 'mandu']];
const DESK = [45, 1], TABLES = [[9.5, 1], [13.0, 1], [16.5, 1]], TOP = .82;
const SIGNS = [['잡채 나물 반찬', '#2f6b3c', '#fffbe8'], ['달걀말이 김밥', '#f1b81c', '#26201a'], ['원조 기름떡볶이', '#c4251e', '#fff3d0'], ['김치전 모둠전', '#e06a14', '#ffffff'], ['닭강정', '#8b1f22', '#ffe08a'], ['호박전 동그랑땡', '#54702a', '#ffffff'], ['손만두 찐빵', '#23508f', '#ffffff'], ['엽전 도시락 카페', '#5a3a20', '#ffd97a'], ['엽전 1냥 500원', '#fffaf0', '#8b1f22'], ['스무 냥 10,000원', '#fffaf0', '#1c1c1c'], ['평일 11~15 주말 11~16', '#fffaf0', '#1c1c1c'],
  ['통인시장', '#1f3d35', '#ffffff'], ['가격 다섯 냥', '#ffffff', '#c4251e'], ['가격 두 냥', '#ffffff', '#c4251e'], ['가격 여섯 냥', '#ffffff', '#c4251e'], ['과일 채소', '#2c7a3f', '#ffffff']];
const TAG = { 5: 12, 2: 13, 6: 14 }, PICOF = { tteok: PIC.tteok, chicken: PIC.chicken, jeon: PIC.jeon, japchae: PIC.japchae, egg: PIC.egg, pumpkin: PIC.pumpkin, mandu: PIC.mandu, rice: PIC.rice };
const SLOT = i => [(i % 3 - 1) * .098, i > 2 ? .052 : -.052];

export function create(K) {
  const { THREE, L } = K, G = K.G, lane = route(LANE), U = { t: { value: 0 }, n: { value: 0 }, sheet: { value: .34 } }, tex = sheet(K, SIGNS), mat = paint(K, tex, U), H = hand(K, mat), chop = chopsticks(H), folk = crowd(), talk = voices(L);
  let dead = false, mesh = null, unblock = null, slow = 0, open = null, near0 = 1e9, busy = false, seat = null, fly = null, plate = null, carrying = '';
  const at = ([s, side]) => ({ ...lane.at(s), side });
  const shops = SHOPS.map(([s, side, id], i) => ({ ...at([s, side]), i, id, d: R.dish(id), key: {} })), desk = { ...at(DESK), key: {}, rice: {} }, tables = TABLES.map((t, i) => ({ ...at(t), i, key: {} })), me = {};
  // own metres: x along the lane, z from its middle to the shop's side (s.side turns the frame)
  const face = s => s.side > 0 ? s.yaw : s.yaw + PI;
  const W = (s, x, y, z) => { const a = face(s), c = cos(a), n = sin(a); return [s.x + c * x + n * z, s.y + y, s.z - n * x + c * z]; };
  const own = (s, x, z) => { const a = x - s.x, b = z - s.z, f = face(s), c = cos(f), n = sin(f); return [c * a - n * b, n * a + c * b]; };
  const day = () => K.kst().toISOString().slice(0, 10), box = () => K.kept.box;
  { const b = K.kept.box; if (b && b.day !== day()) { b.food = []; b.day = day(); if (!b.coins) delete K.kept.box; } }
  const CZ = HALF - .95;          // middle of the counters

  function shop(T, s, food) {
    T.at(s.x, s.y, s.z, face(s)); const back = HALF - .06, i = s.i;
    if (!food) {
      T.box(0x82898d, 0, .06, CZ, 3.4, TOP - .10, .60).box(0x989fa3, 0, TOP - .04, CZ, 3.5, .03, .66).face([0x8f2b24, 0x2d6a47, 0x2b4a86][i % 3], 0, .40, CZ - .305, 3.4, .5, { ry: PI });
      T.sign(i, 0, 2.74, back - .06, 3.3, .62).box([0xa8362c, 0x2f6b3c, 0x2b4a86][i % 3], 0, 2.42, back - .42, 3.5, .03, .8, { rx: .22 });
      T.box(0xffffff, 1.45, TOP, CZ + .1, .02, .62, .02).face(0xffffff, 1.45, TOP + .62, CZ + .08, .34, .34, { ry: PI, uv: cellUv(PIC.member) }).box(0xf4f0e6, 1.45, TOP + .44, CZ + .095, .36, .36, .01);
      T.sign(TAG[s.d.coins], -1.30, TOP + .02, CZ - .22, .50, .12); for (const x of [-.9, .9]) T.bulb(x, 1.95, CZ, .45, .05).ring(0x23282a, x, 2.0, CZ, .16, .03, .13, 8); return;
    }
    const y = TOP - .01, P = PICOF[s.id];
    if (s.id === 'tteok') { T.ring(0x1d1b1a, -.35, y, CZ, .30, .40, .07, 14).disc(0x1d1b1a, -.35, y + .02, CZ, .38, 14).heap(P, -.42, y + .025, CZ, .29, .10, 10).steam(-.35, y + .1, CZ, .7, .9).pan(P, .55, y, CZ, .62, .46, .13); }
    else if (s.id === 'mandu') { for (const x of [-.65, .05]) { for (let k = 0; k < 2; k++) T.ring(k ? 0xb8925a : 0xa57e48, x, y + k * .12, CZ, .29, .29, .12, 12); T.disc(0xe9e2cf, x, y + .22, CZ, .28, 12); for (let k = 0; k < 6; k++) T.heap(P, x + sin(k * 1.047) * .16, y + .21, CZ + cos(k * 1.047) * .16, .085, .07, 5); T.steam(x, y + .3, CZ, .6, 1.0); } T.pan(P, .75, y, CZ, .55, .44, .12); }
    else { T.ring(0xf3f1ea, -.55, y, CZ, .24, .34, .05, 14).heap(P, -.55, y + .02, CZ, .31, .17, 10).ring(0xf3f1ea, .15, y, CZ - .04, .22, .31, .05, 14).heap(P, .15, y + .02, CZ - .04, .28, .13, 10); if (s.id === 'jeon' || s.id === 'pumpkin') for (let k = 0; k < 4; k++) T.cake(-.55 + sin(k * 2) * .1, y + .15 + k * .014, CZ + cos(k * 2) * .08, .11, P, s.id === 'jeon' ? 0xb5521c : 0xcfa040); }
    const side = [[PIC.namul, PIC.carrot], [PIC.pumpkin, PIC.namul], [PIC.chicken, PIC.egg]][i % 3]; T.bowl(0xf3f1ea, .78, y, CZ + .12, .2, .1, side[0], .09).bowl(0xf3f1ea, 1.12, y, CZ - .14, .19, .1, side[1], .09).bowl(0xf3f1ea, -1.1, y, CZ + .14, .19, .1, side[1], .08);
  }
  function counter(T, food) {          // coins, trays, rice
    T.at(desk.x, desk.y, desk.z, face(desk)); if (!food) {
      T.box(0x6d4a30, 0, 0, CZ, 3.0, TOP - .03, .6).box(0x8a6545, 0, TOP - .03, CZ, 3.1, .04, .68).sign(7, 0, 2.5, HALF - .12, 3.4, .68).sign(8, -.8, .30, CZ - .33, 1.3, .30).sign(9, .7, .30, CZ - .33, 1.3, .30).sign(10, 0, 2.18, HALF - .12, 2.2, .26); for (const x of [-1, 1]) T.bulb(x, 1.95, CZ, .5, .05).ring(0x23282a, x, 2.0, CZ, .16, .03, .13, 8); return;
    }
    for (let k = 0; k < 6; k++) T.box(k & 1 ? 0x1b1c1e : 0x232527, -.45, TOP + .01 + k * .022, CZ, .31, .02, .22); for (const [x, z] of [[-1.15, 0], [-1.05, .1], [-.95, -.05]]) T.ring(0xb98a35, x, TOP + .01, CZ + z, .03, .03, .07, 8).disc(0xd3a548, x, TOP + .08, CZ + z, .03, 8);
    T.ring(0xe9e6de, .95, TOP + .01, CZ, .21, .21, .20, 14).ring(0xb4b8bb, .95, TOP + .21, CZ, .215, .215, .02, 14).heap(PIC.rice, .95, TOP + .20, CZ, .2, .07, 10).steam(.95, TOP + .24, CZ, .35, .6).ring(0xc7cacc, .30, TOP + .01, CZ, .05, .05, .11, 8);
  }
  const bench = (T, t) => { T.at(t.x, t.y, t.z, face(t)); T.box(0xb58a58, 0, .70, 1.32, 1.9, .04, .62).box(0x7a5634, -.8, 0, 1.32, .07, .70, .5).box(0x7a5634, .8, 0, 1.32, .07, .70, .5); for (const z of [.72, 1.92]) T.box(0xa67b4a, 0, .41, z, 1.9, .04, .28).box(0x7a5634, -.75, 0, z, .06, .41, .22).box(0x7a5634, .75, 0, z, .06, .41, .22); };

  async function build() {
    for (const s of [...shops, desk, ...tables]) s.y = K.ground(s.x, s.z); if (![...shops, desk, ...tables].every(s => Number.isFinite(s.y))) return false;
    const T = builder(K); if (!await pause(K.signal, 6)) return false; for (const s of shops) shop(T, s, false); counter(T, false); for (const t of tables) bench(T, t);
    // boards of the market across the lane, crates of the grocers in between
    for (const s of [A0, 74, A1 - 1]) { const p = lane.at(s); T.at(p.x, K.ground(p.x, p.z), p.z, p.yaw + PI / 2); T.sign(11, 0, 3.75, 0, 2.7, .54); for (const x of [-1.2, 1.2]) T.box(0x4d5a58, x, 4.02, 0, .02, 1.8, .02); }
    const stands = [], taken = (q, side, w) => [...SHOPS, [...DESK, ''], ...TABLES].some(([a, b]) => b === side && abs(a - q) < w);
    for (const side of [1, -1]) for (let s = side > 0 ? 6.6 : 8.6, k = 0; s < A1; s += 5, k++) {          // the other shops: board, awning, crates and basins of goods in front
      const c = floor(chance(s, side) * 97), q = at([s, side]); q.y = K.ground(q.x, q.z); T.at(q.x, q.y, q.z, face(q)); if (taken(s, side, 3.3)) continue;
      T.face(0xffffff, 0, 3.08, HALF - .1, 3.8, .6, { ry: PI, uv: signUv([15, 3, 0, 15, 5, 1, 6, 4][c % 8]) }).face([0x2f6b3c, 0xa8362c, 0x2b4a86, 0xc9862a][c % 4], 0, 2.42, HALF - .5, 4.2, .85, { rx: PI / 2 + .26 });
      if (taken(s, side, 5)) continue;
      stands.push(q); const y = .5 + c % 3 * .08; T.box([0x9a8f7c, 0x7c8287, 0x8a6a48][c % 3], 0, 0, HALF - .55, 3.1, y, .8);
      for (let i = 0; i < 3; i++) { const x = -1.02 + i * 1.02, f = [PIC.namul, PIC.carrot, PIC.jeon, PIC.pumpkin, PIC.namul, PIC.chicken, PIC.seaweed, PIC.rice][(c + i * 3) % 8]; if ((c + i) % 4) T.add(new THREE.CylinderGeometry(.68, .64, .16, 4, 1, true), [0x2d6a47, 0x8f2b24, 0x2b4a86, 0xb58a58][(c + i) % 4], x, y + .08, HALF - .58, { ry: PI / 4, sz: .72 }).add(new THREE.SphereGeometry(.5, 7, 2, 0, 2 * PI, 0, PI / 2), 0xffffff, x, y + .1, HALF - .58, { sx: .92, sy: .34, sz: .66, uv: cellUv(f) }); else T.bowl(0xe3e1da, x, y, HALF - .58, .34, .14, f, .1); }
      if (k % 2) T.bulb(0, 2.0, HALF - .7, .45, .05);
    }
    { // the east gate on the main road: timber posts, a small tiled gable and the market's name in a pointed steel arch above it
      const p = lane.at(A1 + 1.6), y = K.ground(p.x, p.z); T.at(p.x, y, p.z, p.yaw + PI / 2); for (const x of [-1.95, 1.95]) for (const z of [-.45, .45]) T.box(0x9a6a3c, x, 0, z, .24, 3.35, .24); T.box(0x8a5a30, 0, 3.0, .45, 4.3, .28, .2).box(0x8a5a30, 0, 3.0, -.45, 4.3, .28, .2).box(0xb07a44, 0, 3.3, 0, 4.8, .12, 1.2);
      for (const z of [-1, 1]) { T.box(0x3e4347, 0, 3.72, z * .62, 5.4, .1, 1.45, { rx: z * .5 }); for (let k = 0; k < 9; k++) T.box(0x565c60, -2.5 + k * .625, 3.80, z * .62, .10, .07, 1.45, { rx: z * .5 }); } T.box(0x33383b, 0, 4.13, 0, 5.4, .16, .24);
      for (const s of [-1, 1]) { T.box(0x4d5a58, s * 1.95, 4.0, 0, .12, 2.0, .12).box(0x4d5a58, s * 1.0, 6.35, 0, 2.35, .12, .12, { rz: -s * .56 }); for (let k = 0; k < 3; k++) T.box(0x4d5a58, s * (.5 + k * .5), 4.2, 0, .04, 2.6 - k * .36, .04); } T.box(0x4d5a58, 0, 5.75, 0, 3.9, .08, .08).sign(11, 0, 4.72, 0, 3.4, .86); }
    // hanging lamps with dark shades along the middle
    for (let s = A0 + 6.75; s < A1; s += LAMPS) { const p = lane.at(s), y = K.ground(p.x, p.z); T.at(p.x, y, p.z, p.yaw); T.bulb(0, 3.35, 0, 2.5, .07).ring(0x23282a, 0, 3.38, 0, .24, .04, .2, 8); }
    if (!await pause(K.signal, 6)) return false; const mark = T.S.triangles * 3; if (!await pause(K.signal, 6)) return false; for (const s of shops) shop(T, s, true); counter(T, true); if (dead) return true;
    mesh = K.show(T.finish('visit-tongin', mat, mark));
    const wall = (s, w, z0, z1, h) => block([[-w, z0], [w, z0], [w, z1], [-w, z1]].map(([x, z]) => { const p = W(s, x, 0, z); return [p[0], p[2]]; }), s.y + h);
    unblock = solids([...shops.map(s => wall(s, 1.75, CZ - .33, CZ + .33, 1)), wall(desk, 1.55, CZ - .34, CZ + .34, 1), ...stands.map(q => wall(q, 1.55, HALF - .97, HALF - .15, .7)), ...tables.map(t => wall(t, .95, 1.0, 1.64, .75))]);
    const who = (id, s, x, z, turn, o) => { const p = W(s, x, 0, z); return { id: 'tongin-' + id, x: p[0], y: s.y, z: p[2], yaw: face(s) + turn, ...o }; };
    folk.set([...shops.map(s => who('shop' + s.i, s, -.1, HALF - .32, PI, { age: 48 + s.i * 5 % 22, sex: s.i % 4 === 3 ? '남자' : '여자', task: 'prep', duty: 'cook', col: [0xb3202a, 0x23407a, 0x2f6b3c, 0xa8322a][s.i % 4] })), who('desk', desk, 0, HALF - .32, PI, { age: 57, sex: '여자', task: 'till', duty: 1 }),
      who('e1', tables[1], -.45, 1.92, PI, { age: 27, sex: '여자', seat: .45, eat: 1 }), who('e2', tables[1], .4, 1.92, PI, { age: 29, sex: '남자', seat: .45, eat: 1 }), who('e3', tables[1], 0, .72, 0, { age: 24, sex: '여자', seat: .45, eat: 1 }), who('e4', tables[2], .3, 1.92, PI, { age: 44, sex: '남자', seat: .45, eat: 1 })]);
    for (const s of shops) s.who = folk.list.find(q => q.id === 'tongin-shop' + s.i); desk.who = folk.list.find(q => q.id === 'tongin-desk'); return true;
  }

  // ---- what is in the hands
  const TRAY = H.shape(T => { T.box(0x17181a, 0, 0, 0, .31, .008, .215); for (const z of [-.106, .106]) T.box(0x202224, 0, 0, z, .315, .032, .006); for (const x of [-.155, .155]) T.box(0x202224, x, 0, 0, .006, .032, .215); T.box(0x202224, 0, 0, 0, .31, .024, .005); for (const x of [-.05, .05]) T.box(0x202224, x, 0, 0, .005, .024, .21); });
  const COIN = H.shape(T => T.ring(0xb58a36, 0, 0, 0, .0145, .0145, .0034, 8).disc(0xd9ad50, 0, .0034, 0, .0145, 8).disc(0x2a2118, 0, .0037, 0, .0045, 4)), CORD = H.shape(T => T.ring(0xa8322a, 0, -.13, 0, .0015, .0015, .15, 3)), DISH = H.shape(T => T.plate(0, 0, 0, .085, 0xf5f2ea));
  const PORTION = Object.fromEntries(R.DISHES.map(d => [d.id, H.shape(T => { if (d.id === 'pumpkin' || d.id === 'jeon') T.cake(-.008, .006, .004, .036, PICOF[d.id], 0xcfa040).cake(.012, .018, -.006, .034, PICOF[d.id], 0xcfa040); else if (d.id === 'egg') for (const x of [-.022, .006, .034]) T.add(new THREE.CylinderGeometry(.02, .02, .022, 8), 0xffffff, x - .006, .026, 0, { rz: PI / 2, uv: cellUv(PIC.egg) }); else if (d.id === 'tteok') { T.heap(PIC.tteok, 0, .006, 0, .040, .016, 8); for (let k = 0; k < 11; k++) T.add(new THREE.CylinderGeometry(.0068, .0068, .040, 6), k % 3 ? 0xc8421c : 0xb02e12, sin(k * 2.4) * .024 * (k > 7 ? .4 : 1), .016 + (k > 7 ? .012 : 0) + k % 2 * .003, cos(k * 2.4) * .024 * (k > 7 ? .4 : 1), { ry: k * 1.9, rz: PI / 2 }); } else if (d.id === 'chicken') for (let k = 0; k < 7; k++) T.add(new THREE.SphereGeometry(.0165, 7, 5), k % 2 ? 0xffd2b0 : 0xffffff, k < 6 ? sin(k * 1.047) * .025 : 0, k < 6 ? .017 : .034, k < 6 ? cos(k * 1.047) * .025 : 0, { sx: 1 + k % 3 * .12, sy: .85, ry: k, uv: cellUv(PIC.chicken) });
    else if (d.id === 'japchae') { T.heap(PIC.japchae, 0, .006, 0, .041, .024, 9); for (let k = 0; k < 16; k++) T.box([0xa98450, 0x8d6a3c, 0x3f6d25, 0xd2691e, 0xb9925a][k % 5], sin(k * 2.4) * .021, .021 + k % 4 * .003, cos(k * 2.4) * .021, .034, .0032, .0034, { ry: k * 1.7, rz: sin(k * 5) * .35 }); }
    else if (d.id === 'mandu') for (const [x, z] of [[-.02, .012], [.022, .008], [0, -.02]]) T.heap(PIC.mandu, x, .006, z, .024, .026, 6); else T.heap(PICOF[d.id], 0, .006, 0, .043, d.id === 'rice' ? .026 : .032, 8); })]));
  const BIT = Object.fromEntries(R.DISHES.map(d => [d.id, H.shape(T => { if (d.id === 'tteok') T.add(new THREE.CylinderGeometry(.007, .007, .045, 6), 0xc23c18, 0, 0, 0, { rz: PI / 2 }); else T.add(new THREE.SphereGeometry(.013, 6, 4), 0xffffff, 0, 0, 0, { sy: .8, uv: cellUv(PICOF[d.id]) }); })]));
  const holding = () => { const P = G().st.pos, y = G().st.yaw, high = (G().getPerson?.()?.getObjectByName('seoul-quaternius-avatar')?.userData.look?.height || 1.68) * .685; return [P.x + sin(y) * .31, P.y + high, P.z + cos(y) * .31, y]; };
  const onTable = t => W(t, 0, .742, 1.19);          // the player sits on the lane side and looks away from the lane
  function drawBox(b, p, yaw) {
    const c = cos(yaw), n = sin(yaw), put = (q, x, y, z, k = 1) => H.put(q, p[0] + c * x + n * z, p[1] + y, p[2] - n * x + c * z, yaw, 0, 0, k); put(TRAY, 0, 0, 0);
    b.food.forEach((f, i) => { if (!f.left || fly?.i === i) return; const [x, z] = SLOT(i); put(PORTION[f.id], x, .008, z, f.left > 1 ? 1 : .72); });
    if (seat) for (let i = 0; i < min(24, b.coins); i++) put(COIN, -.215 - floor(i / 8) * .034, i % 8 * .0036, -.04 + floor(i / 8) * .012);          // laid down in little piles
    const strings = seat ? 0 : Math.ceil(b.coins / 20), sway = sin(U.t.value * 2.2) * .004; for (let k = 0; k < min(3, strings); k++) { const x = -.175 - k * .032; put(CORD, x, .02, -.05); for (let i = 0; i < min(20, b.coins - k * 20); i++) put(COIN, x + sway * i / 20, -.105 + i * .0052, -.05); }
    if (fly) { const u = smooth(fly.t / .7), [x, z] = SLOT(fly.i), to = [p[0] + c * x + n * z, p[1] + .01, p[2] - n * x + c * z]; H.put(PORTION[fly.id], fly.from[0] + (to[0] - fly.from[0]) * u, fly.from[1] + (to[1] - fly.from[1]) * u + .16 * sin(PI * u), fly.from[2] + (to[2] - fly.from[2]) * u, yaw); }
  }
  function carry() { const b = box(), want = seat || !K.onFoot() && !G().hands?.busy ? '' : near0 > 90 ? '' : plate ? 'plate' : b ? 'box' : ''; if (want === carrying) return; carrying = want; G().hands?.carry(want ? 'carry_thing' : null, want ? { arg: { two: true, wide: want === 'box' ? .155 : .085 } } : undefined); }

  // ---- doing
  const one = f => async () => { if (busy) return; busy = true; try { await f(); } catch (e) { console.warn('[tongin]', e); } busy = false; };
  const reach = (s, x, y, z, more) => { const p = W(s, x, y, z), q = W(s, x, 0, CZ - .72), h = G().hands; return h ? h.do('use_at', { x: p[0], y: p[1], z: p[2] }, { stand: { x: q[0], z: q[2] }, hand: 'pinch', palm: [-.3, -.8, .1], hold: .3, ...more }) : (more?.touch?.(), Promise.resolve(true)); };
  const clink = n => { for (let i = 0; i < min(6, n); i++) cue('suit_clink', .12, undefined, undefined, { delay: i * .09, rate: 2 + (i % 3) * .18 }); };
  const change = one(async () => {
    const cost = R.SET * R.COIN; let ok = false; await reach(desk, -.75, TOP + .04, CZ - .1, { touch: () => { ok = true; } }); if (!ok || dead) return; if (!await K.pay(cost)) { K.say('돈이 모자라요. {n}원이 필요해요', { n: won(cost) }); return; }
    const b = K.kept.box ||= { ...R.newBox(), day: day() }; R.buyCoins(b); K.save(); clink(6); K.say('10,000원을 엽전 스무 냥으로 바꿨어요. 도시락 그릇도 받았어요'); talk.tell(desk.who, '가맹점 팻말이 있는 가게에서 엽전을 내고 담으세요. 드시고 남은 엽전은 바꿔 드려요.', 6);
  });
  const back = one(async () => {
    const current = visitor(K), b = box(); if (!b || !current()) return;
    let ok = false; await reach(desk, -.75, TOP + .04, CZ - .1, { touch: () => { ok = true; } });
    if (!ok || !current() || box() !== b) return;
    const n = b.coins, w = R.refund(b); if (!w) return;
    // This is a cash refund. The quest manager rejects addXp(0, won).
    const wallet = await G().ensureQuests?.().catch(() => null);
    if (!current() || box() !== b || R.refund(b) !== w || !wallet?.addWon?.(w)) return;
    R.giveBackCoins(b); if (!b.food.some(f => f.left)) delete K.kept.box;
    K.save(); clink(n); cue('reward', .4);
    K.say('남은 엽전 {k}냥을 {n}원으로 돌려받았어요', { k: n, n: won(w) });
  });
  const choose = (s, id, x) => one(async () => {
    const b = box(), d = R.dish(id); let ok = false; if (!b) return; if (b.coins < d.coins || b.food.length >= R.SLOTS) { K.say(b.food.length >= R.SLOTS ? '도시락이 가득 찼어요. 자리에서 드세요' : '엽전이 모자라요. {k}냥이 필요해요', { k: d.coins }); return; }
    await reach(s, x, TOP + .03, CZ - .22, { touch: () => { if (!dead && box() === b && !R.putIn(b, id)) { ok = true; clink(d.coins); fly = { id, i: b.food.length - 1, t: -.35, from: W(s, x + .12, TOP + .16, CZ) }; K.save(); } } }); if (!ok || dead) return;
    talk.tell(s.who, ['두 냥, 고마워요!', '넉넉히 담았어요. 맛있게 드세요!', '엽전 받았어요. 따뜻할 때 드세요!'][d.coins === 2 ? 0 : 1 + (s.i || 0) % 2], 3.5); const n = b.coins; K.say(n >= R.cheapest && b.food.length < R.SLOTS ? '{name} {k}냥. 남은 엽전 {n}냥' : '{name} {k}냥. 이제 정자 쪽 자리에서 드세요', { name: L(d.name), k: d.coins, n });
  });
  const snack = s => one(async () => {
    const cost = s.d.coins * R.COIN; let ok = false; await reach(s, .35, TOP + .03, CZ - .22, { touch: () => { ok = true; } }); if (!ok || dead) return; if (!await K.pay(cost)) { K.say('돈이 모자라요. {n}원이 필요해요', { n: won(cost) }); return; }
    cue('card_pay', .4); plate = { id: s.id, left: 3 }; K.say('{name} 한 접시 {n}원', { name: L(s.d.name), n: won(cost) }); talk.tell(s.who, '이쑤시개로 콕 찍어 드세요!', 3);
  });
  const nibble = one(async () => { const p = plate; if (!p) return; G().hands?.carry(null); carrying = 'x'; G().hands?.react('snack', { seconds: 2.9, side: 'R' }); if (!await pause(K.signal, 1500)) return; cue('switch', .1, undefined, undefined, { rate: 2.2 }); p.left--; if (!await pause(K.signal, 1300)) return; if (p.left <= 0 && plate === p) { plate = null; K.reward(8); K.say('따끈하게 잘 먹었어요'); } });
  function sit(t) {
    const p = W(t, 0, 0, .72), c = takeSeat({ x: p[0], y: t.y, z: p[2], yaw: face(t), h: .45, table: .742 }, { up: () => { seat = null; chop.reset(); const b = box(); if (b && b.food.length && !b.food.some(f => f.left)) { if (b.coins) b.food = []; else delete K.kept.box; K.save(); } }, ready: () => { G().st.camYaw = face(t) + PI; cue('kiosk_tap', .2, undefined, undefined, { rate: .7 }); } }); if (c) { G().hands?.carry(null); carrying = ''; seat = { t, c }; }
  }
  function bite() {
    const b = box(), i = b?.food.findIndex(f => f.left > 0) ?? -1; if (i < 0 || chop.busy || !seat) return; const p = onTable(seat.t), [x, z] = SLOT(i), a = face(seat.t), c = cos(a), n = sin(a); const id = b.food[i].id;
    chop.bite([p[0] + c * x + n * z, p[1] + .035, p[2] - n * x + c * z], null, BIT[id], () => {
      cue('switch', .1, undefined, undefined, { rate: 2.2 }); if (b.food.some(f => f.left > 0)) return; const k = K.kept, kinds = new Set(b.food.map(f => f.id)).size; k.boxes = (k.boxes || 0) + 1; k.kinds = max(k.kinds || 0, kinds); K.save(); K.reward(20 + kinds * 5);
      K.say(R.refund(b) ? '내가 고른 반찬 {k}가지로 든든해요. 남은 엽전은 엽전 가게에서 바꿀 수 있어요' : '내가 고른 반찬 {k}가지로 든든하게 먹었어요', { k: kinds });
    }); R.bite(b); K.save();
  }

  function draw(dt) {
    const P = G().st.pos, b = box(); H.begin(P.x, P.y, P.z); if (fly && (fly.t += dt) > .7) { fly = null; cue('switch', .12, undefined, undefined, { rate: 1.4 }); }
    if (seat) { const t = seat.t, a = face(t), p = onTable(t), jb = seat.c.job; if (b) drawBox(b, p, a); if (seat.c.on) { if (b?.food.some(f => f.left) || chop.busy) { chop.step(dt, jb, [p[0], p[1] + .12, p[2]]); chop.draw(jb); } else { jb.do = 'table'; jb.at = null; } } }
    else if (carrying === 'box' && b) { const h = holding(); drawBox(b, h, h[3] + PI); } else if (plate && carrying) { const h = holding(); H.put(DISH, h[0], h[1], h[2], h[3]); if (plate.left > 0) H.put(PORTION[plate.id], h[0], h[1] + .008, h[2], h[3], 0, 0, .8 + plate.left * .22); }
    H.end();
  }

  build().catch(e => console.warn('[tongin]', e));
  const why = { day: '엽전 가게는 월요일과 셋째 일요일에 쉬어요', early: '엽전은 11시부터 바꿔 줘요', late: '엽전은 평일 15시, 주말 16시까지 바꿔 줘요' };
  return {
    get shops() { return shops; }, desk, tables, get mesh() { return mesh; }, hand: H, get state() { return { seat, box: box(), plate, busy, fly }; }, W, change, back, choose, sit, bite, snack,
    near(x, z, out) {
      if (!mesh || dead || busy) return; const b = box(), add = (s, d, r, icon, label, run) => out.push({ kind: 'visit', s, x, z, d: max(0, d), r, low: -1, icon, label, run });
      if (seat) { if (seat.c.on && !chop.busy && b?.food.some(f => f.left)) add(me, 0, 1, '🥢', L('{name} 한 입', { name: L(R.dish(b.food.find(f => f.left).id).name) }), bite); return; }
      if (near0 > 14 || !K.onFoot()) return; if (plate) { add(me, 0, 1, '😋', L('한 입 먹기'), nibble); return; }
      { const [a, c] = own(desk, x, z); if (abs(a) < 2 && c > -HALF && c < CZ) { const d = hypot(a + .75, c - CZ + .72) * .6, shut = R.coinDesk(K.kst(), K.hour()); if (b && b.coins >= 2 && !shut && a > .2) add(desk.rice, hypot(a - .9, c - CZ + .72) * .6, 1.4, '🍚', L('밥 담기 2냥'), choose(desk, 'rice', .85)); else if (b && R.refund(b)) add(desk.key, d, 1.5, '🪙', L('남은 엽전 {k}냥 돌려주기', { k: b.coins }), back); else if (shut) add(desk.key, d, 1.5, '🪙', L('엽전 가게는 닫혀 있어요'), () => K.say(why[shut])); else if (!b || b.coins < 6 && b.food.length < R.SLOTS) add(desk.key, d, 1.5, '🪙', L(b ? '엽전 스무 냥 더 바꾸기 10,000원' : '엽전 도시락: 10,000원을 스무 냥으로'), change); } }
      if (open) for (const s of shops) { const [a, c] = own(s, x, z); if (abs(a) > 2 || c < -HALF || c > CZ) continue; const d = hypot(a, c - CZ + .72) * .6; if (b && (b.coins || b.food.length)) add(s.key, d, 1.5, '🪙', L('{name} {k}냥 담기', { name: L(s.d.name), k: s.d.coins }), choose(s, s.id, .1)); else add(s.key, d, 1.5, '🍢', L('{name} 한 접시 {n}원', { name: L(s.d.name), n: won(s.d.coins * R.COIN) }), snack(s)); }
      for (const t of tables) { if (t.i === 1 && open) continue; const [a, c] = own(t, x, z); if (abs(a) < 1.6 && c < 1 && c > -HALF) add(t.key, hypot(a, c - .4) * .6, 1.3, '🪑', L(b?.food.some(f => f.left) ? '앉아서 도시락 먹기' : '앉기'), () => sit(t)); }
    },
    step(dt) {
      if (dead || !mesh) return; U.t.value = (U.t.value + dt) % 1000; talk.step(dt); const P = G().st.pos;
      if ((slow -= dt) <= 0) { slow = .5; near0 = min(...[...shops, desk, ...tables].map(s => hypot(s.x - P.x, s.z - P.z))); mesh.visible = near0 < 200; const on = R.stallOpen(K.hour()); if (on !== open) { open = on; mesh.geometry.setDrawRange(0, on ? Infinity : mesh.userData.fixed); } const n = nightOf(); U.n.value = on ? n : n * .35 - .15; folk.step(on && near0 < 45); const d = desk.who; if (d) d.away = !!R.coinDesk(K.kst(), K.hour()); }
      carry(); if (seat || carrying || fly) draw(dt); else if (H.triangles) { H.begin(0, 0, 0); H.end(); }
    },
    dispose() { dead = true; seat?.c.end(); if (carrying) G().hands?.carry(null); unblock?.(); folk.clear(); talk.clear(); K.clear(); tex.dispose(); },
  };
}

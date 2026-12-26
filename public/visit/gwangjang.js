// Gwangjang Market, the food lanes under the tall arcade: rows of long steel counters down the middle of the lane, golden mung bean
// pancakes on oily griddles, small gimbap in heaps, noodle pots, bare bulbs, strings of flags and big signboards.
// To do: sit down on the heated bench at a counter, look at what you want, point, pay the price on the card, watch it being made
// and eat it bite by bite with chopsticks and the soy and onion dip. Or stand in at a griddle and turn a row of pancakes in time.
//   Where: on both sides of the crossing with the north and south lane, on the line of 창경궁로12길 (OpenStreetMap contributors, ODbL), in the
//   place of the plain stalls of the street model there (props-ext/market-arcade-look.js takes those out). Which stall
//   sells what, sizes, colours and signs are estimates after free photographs; no stall's own name is shown.
//   Hours 9 to 23 every day. Rules and prices: market-food-core.js. One mesh, a second small one only while something moves in it.
import * as R from './market-food-core.js';
import { visitor } from '../lib/visitor.js';
import { sheet, paint, builder, hand, takeSeat, chopsticks, crowd, solids, block, voices, route, chance, nightOf, smooth, cue, won, PIC, POINT, underRoof, cellUv } from './market-table.js';

const { sin, cos, PI, hypot, min, max, abs, exp, atan2, floor } = Math;
// the lane, west to east, and the middle of each stall as metres along it (x of the crossing about 1881)
const LANE = [[1837.6, -372.4], [1854.9, -375.0], [1868.2, -375.3], [1881.5, -375.7], [1930.3, -377.0], [1937.3, -377.2]];
export const STALLS = [[20.8, 'sundae'], [26.2, 'mandu'], [31.6, 'gimbap'], [37.0, 'bindae'], [49.6, 'bindae'], [55.0, 'gimbap'], [60.4, 'noodle'], [65.8, 'tteok'], [71.2, 'bindae']];
const MENU = { bindae: ['bindae', 'tteok'], gimbap: ['gimbap', 'tteok', 'sundae'], noodle: ['noodle', 'mandu', 'gimbap'], mandu: ['mandu', 'noodle'], tteok: ['tteok', 'gimbap', 'sundae'], sundae: ['sundae', 'tteok', 'gimbap'] };
const LONG = 4.2, SEAT = [-1.55, -1.0, -.1, .75, 1.35], MINE = 2, HB = .42, TOP = .78, ZS = 1.46, ZP = .93, JOB = 4;          // JOB: the stall that takes a helper
const SIGNS = [['녹두빈대떡', '#d8241c', '#fff3c4'], ['꼬마김밥 전문', '#f4c20d', '#1d1a17'], ['손칼국수 수제비', '#1f5fa8', '#ffffff'], ['고기만두 김치만두', '#0f6b46', '#ffffff'], ['떡볶이 순대 어묵', '#e8590c', '#ffffff'], ['모둠순대 머리고기', '#8f1d2c', '#ffe9b0'], ['광장시장 먹자골목', '#15306b', '#ffd84a'], ['비단 한복 침구', '#7a2a6a', '#ffffff'], ['폐백 이바지 음식', '#b3202a', '#ffffff'], ['건어물 견과', '#f2efe6', '#b3202a'],
  ['빈대떡 6,000원', '#fffdf4', '#1c1c1c'], ['김밥 3,000원', '#fffdf4', '#1c1c1c'], ['칼국수 7,000원', '#fffdf4', '#1c1c1c'], ['만두 6,000원', '#fffdf4', '#1c1c1c'], ['떡볶이 5,000원', '#fffdf4', '#1c1c1c'], ['순대 5,000원', '#fffdf4', '#1c1c1c']];
const SIGN = { bindae: [0, 10], gimbap: [1, 11], noodle: [2, 12], mandu: [3, 13], tteok: [4, 14], sundae: [5, 15] };
// where the bulbs hang in a stall: the material gathers the night light under them (market-table.js pool)
const BULBS = [[-1.4, 1.72, .62], [0, 1.72, .62], [1.4, 1.72, .62], [-.9, 1.80, -.72], [.8, 1.80, -.72]];
const CAKE = i => [-1.0 + i * .27, -.96];          // the row of the helper, seen from the lane

export function create(K) {
  const { THREE, L } = K, G = K.G, lane = route(LANE), U = { t: { value: 0 }, n: { value: 0 }, sheet: { value: .5 }, pool: { value: new Float32Array(STALLS.length * 4).fill(-1e4) }, bulbs: BULBS }, tex = sheet(K, SIGNS), mat = paint(K, tex, U), H = hand(K, mat), chop = chopsticks(H), folk = crowd(), talk = voices(L), roof = underRoof(K.scene, LANE);
  let dead = false, mesh = null, unblock = null, slow = 0, open = null, near0 = 1e9, busy = false, seat = null, meal = null, job = null, sizzleT = 0, mill = 0, lit = false;
  const stalls = STALLS.map(([s, kind], i) => ({ ...lane.at(s), i, kind, menu: MENU[kind], key: {}, act: {}, cook: null }));
  const W = (s, x, y, z) => { const c = cos(s.yaw), n = sin(s.yaw); return [s.x + c * x + n * z, s.y + y, s.z - n * x + c * z]; };
  const own = (s, x, z) => { const a = x - s.x, b = z - s.z, c = cos(s.yaw), n = sin(s.yaw); return [c * a - n * b, n * a + c * b]; };
  const itemX = (s, k) => SEAT[MINE] + (k - (s.menu.length - 1) / 2) * .46;
  const pause = () => new Promise(r => setTimeout(r, 6));

  // ---- food as it stands on the counter (z: the side of the guests is +)
  const GOODS = {
    bindae: (T, x, z) => { T.box(0x989fa3, x, TOP, z, .40, .02, .34); T.stack(x - .09, TOP + .02, z, 4).stack(x + .1, TOP + .02, z - .03, 3); },
    gimbap: (T, x, z) => T.box(0x989fa3, x, TOP, z, .42, .02, .30).gimbap(x, TOP + .02, z, .36),
    tteok: (T, x, z) => T.pan(PIC.tteok, x, TOP, z, .42, .32, .05), sundae: (T, x, z) => T.pan(PIC.sundae, x, TOP, z, .42, .30, .08),
    noodle: (T, x, z) => T.bowl(0xc9ccce, x - .1, TOP, z, .11, .07, PIC.noodle, .03).bowl(0xc9ccce, x + .12, TOP, z - .02, .11, .07, PIC.noodle, .03),
    mandu: (T, x, z) => { T.ring(0xb08a52, x, TOP, z, .19, .19, .07, 12).disc(0xe9e2cf, x, TOP + .06, z, .185, 12); for (let i = 0; i < 5; i++) T.heap(PIC.mandu, x + sin(i * 1.257) * .10, TOP + .055, z + cos(i * 1.257) * .10, .058, .05, 5); },
  };
  // what stands on the side of the passers-by, where it is cooked (z: -)
  const COOK = {
    bindae(T, s) {
      const gx = s.i === JOB ? -.33 : -.35; T.box(0x7d8488, gx, .10, -.82, 1.75, .66, .72).box(0x23190f, gx, .76, -.82, 1.68, .02, .66); for (const z of [-.47, -1.17]) T.box(0xa4abaf, gx, .76, z, 1.75, .05, .025); for (const x of [-.87, .87]) T.box(0xa4abaf, gx + x, .76, -.82, .025, .05, .72);
      for (let i = 0; i < (s.i === JOB ? 4 : 7); i++) { const c = s.i === JOB ? [-.95 + i * .4, -.64] : [-1.02 + (i % 5) * .3 + (i > 4 ? .14 : 0), i > 4 ? -.98 : -.66]; T.cake(c[0], .78, c[1], .092, chance(i, s.i) < .25 ? PIC.batter : PIC.cake); }
      for (let i = 0; i < 5; i++) T.stack(.80 + (i % 3) * .2, .83, i > 2 ? -.98 : -.72, 3 + floor(chance(i, s.i + 3) * 4)); T.box(0x7d8488, 1.02, .10, -.85, .78, .70, .6).box(0xa4abaf, 1.02, .80, -.85, .78, .03, .6);
      // stone mill on its stand at the end, its bowl of beans and the bucket of batter (the grip turns: hand mesh)
      T.box(0x8d9194, -1.62, .0, -.80, .55, .50, .55).ring(0x8b877f, -1.62, .50, -.80, .25, .25, .11, 12).disc(0xddd0a0, -1.62, .605, -.80, .25, 12).ring(0x9b978f, -1.62, .62, -.80, .19, .19, .12, 12).disc(0x9b978f, -1.62, .74, -.80, .19, 12).disc(0x2e2a26, -1.55, .743, -.80, .03, 6);
      T.bowl(0xa4abaf, -1.60, 0, -1.3, .19, .24, PIC.batter, .02).steam(gx, .86, -.8, 1.1, 1.1).steam(gx + .4, .86, -.75, .7, .9);
    },
    gimbap(T) { T.box(0x7d8488, 0, .1, -.82, 3.4, .68, .6).box(0xd8d4c8, 0, .78, -.82, 3.4, .02, .6); for (const x of [-1.1, -.15]) T.gimbap(x, .80, -.84, .88, 6); T.bowl(0xa4abaf, .75, .80, -.75, .17, .10, PIC.rice, .05).bowl(0xa4abaf, 1.10, .80, -.68, .17, .09, PIC.carrot, .08).bowl(0xa4abaf, 1.46, .80, -.72, .17, .09, PIC.namul, .08).bowl(0xa4abaf, 1.28, .80, -.99, .16, .09, PIC.egg, .07).steam(.75, .9, -.75, .3, .5); },
    noodle(T) { T.box(0x7d8488, 0, .1, -.82, 3.4, .60, .6); for (const x of [-1.15, -.45]) T.ring(0xb7bbbe, x, .70, -.80, .27, .27, .36, 12).disc(0xe8e0c8, x, 1.03, -.80, .255, 12).steam(x, 1.02, -.8, .6, 1.3); T.box(0xd9c49a, .55, .70, -.82, .95, .04, .55); for (let i = 0; i < 4; i++) T.heap(PIC.noodle, .25 + i * .2, .74, -.70 - (i % 2) * .2, .10, .06, 7); T.heap(PIC.rice, .3, .74, -1.0, .1, .08); for (let i = 0; i < 3; i++) T.ring(0xe8e4da, 1.2 + i * .19, .70, -.8, .07, .09, .16 + i * .05, 8).ring(0xf4f1e8, 1.2 + i * .19, .86 + i * .05, -.8, .06, .09, .06, 8); },
    mandu(T) { T.box(0x7d8488, 0, .1, -.82, 3.4, .60, .6); for (const x of [-1.1, -.35]) { for (let k = 0; k < 3; k++) T.ring(k & 1 ? 0xa57e48 : 0xb8925a, x, .70 + k * .13, -.8, .29, .29, .12, 12); T.disc(0xe9e2cf, x, 1.08, -.8, .28, 12); for (let i = 0; i < 6; i++) T.heap(PIC.mandu, x + sin(i * 1.047) * .16, 1.07, -.8 + cos(i * 1.047) * .16, .085, .07, 5); T.steam(x, 1.1, -.8, .65, 1.2); } T.box(0xc9ccce, .85, .70, -.82, 1.1, .02, .56); T.pan(PIC.mandu, .85, .70, -.82, 1.0, .5, .09); },
    tteok(T) { T.box(0x7d8488, 0, .1, -.82, 3.4, .60, .6).pan(PIC.tteok, -1.05, .70, -.82, .95, .55, .08).pan(PIC.tteok, .0, .70, -.82, .9, .55, .06).steam(-1.05, .82, -.8, .9, .9); T.pan(PIC.sundae, 1.05, .70, -.82, .9, .55, .12); for (let i = 0; i < 4; i++) T.box(0xc9a468, .8 + i * .15, .78, -1.0, .008, .26, .008, { rx: -.35 }); },
    sundae(T) { T.box(0x7d8488, 0, .1, -.82, 3.4, .60, .6); for (const x of [-1.1, -.1]) { T.pan(PIC.sundae, x, .70, -.82, .85, .56, .16); T.add(new THREE.TorusGeometry(.16, .045, 5, 9), 0x3b2520, x, .88, -.82, { rx: PI / 2 }); } T.steam(-.6, .95, -.8, .9, 1.0).pan(PIC.tteok, 1.05, .70, -.82, .85, .55, .06); },
  };
  function fixed(T, s) {
    T.at(s.x, s.y, s.z, s.yaw); const tone = [0xa8362c, 0x2d6a47, 0x2b4a86][s.i % 3];
    T.box(0x82898d, 0, .08, .78, LONG, TOP - .10, .56).box(0x989fa3, 0, TOP - .02, .80, LONG + .06, .02, .64).face(tone, 0, .40, 1.075, LONG, .52); T.face([0x2b4a86, 0x8f2b24, 0x2d6a47][s.i % 3], s.kind === 'bindae' ? (s.i === JOB ? -.33 : -.35) : 0, .40, s.kind === 'bindae' ? -1.187 : -1.125, s.kind === 'bindae' ? 1.72 : 3.36, .54);
    for (const x of [-LONG / 2 + .04, LONG / 2 - .04]) for (const z of [-1.08, 1.04]) T.ring(0x8f9497, x, 0, z, .03, .03, 2.62, 4); for (const z of [-1.08, 1.04]) T.box(0x8f9497, 0, 2.02, z, LONG, .04, .04);
    const [a, b] = SIGN[s.kind]; T.sign(a, 0, 2.08, 1.06, 2.5, .48).sign(a, 0, 2.08, -1.10, 2.5, .48); for (const x of [-1.68, 1.68]) T.sign(b, x, 2.14, x > 0 ? 1.06 : -1.10, .80, .26);
    // the heated bench: a long low box, a blanket over the warm mat, its flex
    T.box(0x6d4a30, 0, HB - .07, ZS, LONG - .3, .05, .32); for (const x of [-1.75, 1.75]) T.ring(0x4e3422, x, 0, ZS, .16, .16, HB - .07, 4); T.add(new THREE.BoxGeometry(LONG - .4, .025, .34), 0xffffff, 0, HB - .008, ZS, { uv: [0, 0, 0, 0].map((_, i) => blanket[i]) }).box(0x1a1a1a, -LONG / 2 + .2, 0, ZS - .1, .012, HB, .012);
    for (const [x, y, z] of BULBS) T.bulb(x, y, z, z > 0 ? .30 : .22, .045);
  }
  const blanket = (() => { const u = (640 + 4 * 64) / 1024; return [u + .002, 1 - 190 / 512, u + .06, 1 - 130 / 512]; })();
  function goods(T, s) {
    T.at(s.x, s.y, s.z, s.yaw); COOK[s.kind](T, s); s.menu.forEach((k, i) => GOODS[k](T, itemX(s, i), .64)); if (s.menu.length < 3) T.bowl(0xa4abaf, -1.45, TOP, .64, .19, .10, PIC.namul, .10).bowl(0xa4abaf, 1.25, TOP, .64, .19, .10, PIC.carrot, .10); else T.bowl(0xa4abaf, -1.7, TOP, .64, .18, .10, PIC.noodle, .08).bowl(0xa4abaf, 1.65, TOP, .64, .18, .10, PIC.namul, .10);
    SEAT.forEach((x, i) => { if (i === MINE || !sits(s, i)) return; const k = s.menu[i % s.menu.length]; if (k === 'noodle') T.bowl(0xe8e4da, x, TOP, ZP, .095, .065, PIC.noodle, .015).steam(x, TOP + .06, ZP, .22, .4); else T.ring(0xece9e1, x, TOP, ZP, .07, .1, .02, 8).heap({ bindae: PIC.cake, tteok: PIC.tteok, gimbap: PIC.gimbap, sundae: PIC.sundae, mandu: PIC.mandu }[k], x, TOP + .008, ZP, .088, .035, 6); });
    T.ring(0xb42a20, SEAT[MINE] + .52, TOP, .90, .028, .024, .15, 7).ring(0xc7cacc, SEAT[MINE] - .48, TOP, .90, .05, .05, .11, 8);          // ketchup red sauce bottle, the can of chopsticks
  }
  // The folding trestle by the shop fronts north of the lane (seoul-community-props.json gwangjang-market M9, 37.569859, 126.999348):
  // a greens seller's things on it while the lane is open, two plastic baskets, packs of laver and a cardboard price card (추정).
  function trestle(T) {
    const x = 1883.69, z = -372.68, y = K.ground(x, z) + .742; if (!Number.isFinite(y)) return; T.at(x, y, z, -.98);
    T.bowl(0xb8322a, -.24, 0, .02, .17, .085, PIC.namul, .05).bowl(0x2b5fa8, .14, 0, -.06, .16, .08, PIC.carrot, .04);
    for (let k = 0; k < 3; k++) T.add(new THREE.BoxGeometry(.21, .028, .15), 0xffffff, .33, .014 + k * .029, .12, { ry: k * .09 - .05, uv: cellUv(PIC.seaweed) });
    T.box(0xd9c39a, -.02, 0, .17, .16, .11, .006, { rx: -.32 }).box(0x2a2a2a, .02, 0, -.18, .3, .004, .2);
  }
  const sits = (s, i) => i !== MINE && chance(s.i * 5 + i, 3) < .62;

  async function build() {
    for (const s of stalls) s.y = K.ground(s.x, s.z); if (stalls.some(s => !Number.isFinite(s.y))) return false; const T = builder(K);
    stalls.forEach((s, i) => U.pool.value.set([s.x, s.z, s.yaw, s.y], i * 4));
    // above the lane: flag strings from side to side and big boards along both eaves
    for (let s = 16, i = 0; s < 78; s += 4, i++) { const p = lane.at(s), y = K.ground(p.x, p.z) + 5.3 + (i % 3) * .28, a = [p.x + sin(p.yaw) * 2.75, y, p.z + cos(p.yaw) * 2.75], b = [p.x - sin(p.yaw) * 2.75, y + .15, p.z - cos(p.yaw) * 2.75]; T.flags(a, b, 8, i * 4); if (i % 5 === 4) await pause(); }
    for (const side of [-1, 1]) for (let s = 18, i = 0; s < 76; s += 4.9, i++) { if (s > 40 && s < 47) continue; const p = lane.at(s); T.at(p.x, K.ground(p.x, p.z), p.z, p.yaw); T.sign([6, 1, 8, 0, 7, 2, 9, 5, 3, 4][(i * 3 + (side > 0 ? 4 : 0)) % 10], 0, 4.42, side * 2.68, 4.1, .82, false === (side < 0)).box(0x4d6f5c, 0, 5.33, side * 2.7, 4.6, .10, .10); }
    for (const s of stalls) fixed(T, s); const mark = T.S.triangles * 3; await pause(); for (const s of stalls) { goods(T, s); if (s.i % 4 === 3) await pause(); if (dead) return true; }
    trestle(T);
    mesh = K.show(T.finish('visit-gwangjang', mat, mark));
    unblock = solids(stalls.flatMap(s => [block([[-LONG / 2, -1.18], [LONG / 2, -1.18], [LONG / 2, 1.1], [-LONG / 2, 1.1]].map(([a, b]) => { const p = W(s, a, 0, b); return [p[0], p[2]]; }), s.y + 1.0)]));
    folk.set(stalls.flatMap(s => { const out = [], add = (id, x, z, yaw, o) => { const p = W(s, x, 0, z); out.push({ id: `gwangjang-${s.i}-${id}`, x: p[0], y: s.y, z: p[2], yaw, ...o }); }; add('cook', s.kind === 'bindae' ? .1 : -.6, -.18, s.yaw + (s.kind === 'bindae' ? PI : 0), { age: 52 + s.i * 3 % 17, sex: '여자', task: 'prep', duty: 'cook', col: [0xb3202a, 0x23407a, 0xa8322a, 0x6a2a5a][s.i % 4] });
      SEAT.forEach((x, i) => { if (sits(s, i)) add('g' + i, x, ZS, s.yaw + PI, { age: 21 + floor(chance(s.i, i) * 45), sex: chance(i, s.i) < .5 ? '남자' : '여자', seat: HB, eat: 1 }); }); return out; }));
    for (const s of stalls) s.cook = folk.list.find(q => q.id === `gwangjang-${s.i}-cook`); return true;
  }

  // ---- the food that is made for the player
  const PC = {
    bindae: H.shape(T => T.add(new THREE.CylinderGeometry(.088, .085, .018, 3, 1, false, 0, 2 * PI / 5), 0xffffff, 0, .009, 0, { uv: [...cake()] })), gimbap: H.shape(T => T.roll(0, .014, 0, .075, .0145)), tteok: H.shape(T => T.add(new THREE.CylinderGeometry(.0085, .0085, .055, 6), 0xd23c16, 0, .009, 0, { rz: PI / 2 })),
    noodle: H.shape(T => { for (let i = 0; i < 4; i++) T.box(0xf0e4c6, (i - 1.5) * .006, -.09, sin(i * 9) * .006, .004, .10, .004); }), mandu: H.shape(T => T.heap(PIC.mandu, 0, 0, 0, .034, .034, 7)), sundae: H.shape(T => T.add(new THREE.CylinderGeometry(.018, .018, .013, 8), 0x32201c, 0, .007, 0).disc(0xffffff, 0, .0142, 0, .016, 8, { uv: sun() })),
  };
  function cake() { return [(640 + 6) / 1024, 1 - 58 / 512, (640 + 58) / 1024, 1 - 6 / 512]; } function sun() { const X = 640 + 5 * 64; return [(X + 6) / 1024, 1 - 58 / 512, (X + 58) / 1024, 1 - 6 / 512]; }
  const DISC = H.shape(T => T.cake(0, 0, 0, .092, PIC.cake, 0xffffff)), RAW = H.shape(T => T.cake(0, 0, 0, .092, PIC.batter, 0xe9dcae)), PLATE = H.shape(T => T.plate(0, 0, 0, .125)), BOWL = H.shape(T => T.ring(0xe8e4da, 0, 0, 0, .065, .1, .07, 12)), SOUP = H.shape(T => T.disc(0xd9c79a, 0, .05, 0, .09, 12)), NOOD = H.shape(T => T.heap(PIC.noodle, 0, .045, 0, .08, .035, 9));
  const DIP = H.shape(T => { T.ring(0xe8e4da, 0, 0, 0, .03, .042, .022, 9).disc(0x241510, 0, .015, 0, .038, 9); for (let i = 0; i < 5; i++) T.box(0xe9e3cf, sin(i * 1.3) * .02, .014, cos(i * 1.3) * .02, .014, .007, .009, { ry: i }); }), GRIP = H.shape(T => T.box(0x4c3a28, .13, 0, 0, .03, .16, .03)), SPAT = H.shape(T => T.box(0xc9cdd0, 0, 0, .02, .10, .004, .11).box(0x3a3a3c, 0, .004, -.10, .018, .014, .20, { rx: .35 }));
  const table = s => ({ plate: W(s, SEAT[MINE], TOP, ZP), dip: W(s, SEAT[MINE] + .19, TOP, ZP - .06) });
  const spotOf = (f, i, n) => { const a = i * 2 * PI / n; return f === 'gimbap' ? [(i % 5 - 2) * .034, .012 + floor(i / 5) * .03, 0] : f === 'noodle' ? [0, .07, 0] : f === 'bindae' ? [0, .012, 0] : [sin(a) * .05, .012, cos(a) * .05]; };

  const aimed = s => { const st = G().st, to = st.camYaw + PI, d = atan2(sin(to - s.yaw - PI), cos(to - s.yaw - PI)); return max(0, min(s.menu.length - 1, Math.round((s.menu.length - 1) / 2 - .1 - d / .34))); };
  function sit(s) {
    const p = W(s, SEAT[MINE], 0, ZS), c = takeSeat({ x: p[0], y: s.y, z: p[2], yaw: s.yaw + PI, h: HB, table: TOP }, {
      up: () => { if (seat?.s === s) seat = null; chop.reset(); if (meal?.stage === 'eat' && meal.left) talk.tell(s.cook, '남은 건 싸 드릴게요. 조심히 가세요!'); meal = null; },
      ready: () => { G().st.camYaw = s.yaw; talk.tell(s.cook, '어서 와요, 자리 따뜻하죠? 가격은 앞에 다 적혀 있어요. 천천히 골라요.', 5.5); if (!K.kept.sat) { K.kept.sat = 1; K.save(); K.say('둘러보면서 먹고 싶은 음식을 가리키세요. 움직이면 일어나요'); } },
    }); if (c) seat = { s, c };
  }
  async function order(s, i) {
    const f = s.menu[i], F = R.FOODS[f], chair = seat, current = visitor(K);
    const valid = () => !dead && current() && seat === chair && chair?.s === s && chair.c.on && G().st.seat === chair.c;
    if (busy || !valid()) return;
    busy = true;
    try {
      chair.pay = { t: 0, at: W(s, itemX(s, i), TOP + .16, .70) };
      await new Promise(r => setTimeout(r, 450));
      if (!valid()) return;
      const paid = await K.pay(F.won, valid);
      if (!valid()) return;
      if (!paid) { cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(F.won) }); return; }
      cue('card_pay', .45); K.say('{name} {unit} {n}원을 냈어요', { name: L(F.name), unit: L(F.unit), n: won(F.won) }); meal = { s, f, F, t: 0, stage: 'cook', left: F.bites, from: W(s, f === 'bindae' && s.kind === 'bindae' ? -.35 : itemX(s, i), f === 'bindae' && s.kind === 'bindae' ? .80 : TOP + .06, f === 'bindae' && s.kind === 'bindae' ? -.66 : .60) };
      if (F.hot) cue('sizzle', .4, undefined, undefined, { dur: F.cook }); talk.tell(s.cook, f === 'bindae' ? '바로 부쳐서 바삭할 때 드릴게요!' : f === 'noodle' ? '면 바로 썰어 넣을게요. 국물이 뜨거워요!' : '금방 담아 드릴게요!');
    } finally { busy = false; chair.pay = null; }
  }
  function bite() {
    const m = meal; if (!m || m.stage !== 'eat' || chop.busy || !m.left) return; const T = table(m.s), n = m.F.bites, i = m.left - 1, a = (i + .5) * 2 * PI / n, o = m.f === 'bindae' ? [sin(a) * .05, .02, cos(a) * .05] : spotOf(m.f, m.f === 'gimbap' ? i * 2 : i, n), c = cos(m.s.yaw), q = sin(m.s.yaw), from = [T.plate[0] + c * o[0] + q * o[2], T.plate[1] + o[1] + .012, T.plate[2] - q * o[0] + c * o[2]];
    chop.bite(from, m.F.dip ? [T.dip[0], T.dip[1] + .025, T.dip[2]] : null, PC[m.f], () => {
      cue(m.f === 'noodle' ? 'puddle' : 'switch', .12, undefined, undefined, { rate: m.f === 'noodle' ? 1.8 : 2.2 }); if (m.left > 0) return; m.stage = 'done'; m.t = 0;
      const k = K.kept; k.ate ||= {}; const first = !k.ate[m.f]; k.ate[m.f] = (k.ate[m.f] || 0) + 1; K.save(); K.reward(first ? 25 : 8); G().hands && K.say(TASTE[m.f]); talk.tell(m.s.cook, '맛있게 드셨어요? 또 오세요!');
    }, m.f === 'bindae' ? .62 : 1); m.left--;
  }
  const TASTE = { bindae: '겉은 바삭하고 속은 녹두가 고소해요. 양파 간장과 잘 어울려요', gimbap: '작아서 자꾸 손이 가요. 겨자 간장이 코를 톡 쏴요', tteok: '쌀떡이 쫄깃하고 매콤해요', noodle: '손으로 썬 면이 들쭉날쭉 쫄깃하고 국물이 시원해요', mandu: '속이 꽉 차서 육즙이 뜨거워요', sundae: '당면과 선지가 든 순대, 소금에 찍어 먹어요' };

  // ---- the griddle
  const helper = stalls[JOB];
  function help() {
    const p = W(helper, -.33, 0, -1.62), c = takeSeat({ x: p[0], y: K.ground(p[0], p[2]), z: p[2], yaw: helper.yaw, stand: true }, { back: .02, up: () => { if (job && !job.paid) finishJob(true); job = null; }, ready: () => { job.on = true; talk.tell(helper.cook, '가장자리가 노릇해지면 뒤집어요. 왼쪽부터 하나씩!', 5); cue('sizzle', .5, undefined, undefined, { dur: 34 }); } });
    if (c) job = { c, g: R.griddle(), on: false, at: [...CAKE(0)], hop: null, paid: false, dip: 0 };
  }
  function flip() {
    const j = job, i = j.g.next, k = R.turn(j.g); if (!k) return; j.dip = 1; if (k === 'raw') { cue('switch', .15); talk.tell(helper.cook, '아직 말랑해요. 조금만 더!', 2.2); return; }
    j.hop = { i, t: 0 }; cue('sizzle', .5, undefined, undefined, { dur: .9 }); cue('kiosk_tap', .25, undefined, undefined, { delay: .5, rate: .7 }); talk.tell(helper.cook, k === 'gold' ? ['옳지, 노릇노릇!', '딱 좋아요!', '손이 야무지네!'][i % 3] : k === 'burnt' ? '어이쿠, 좀 탔네. 괜찮아요!' : '좋아요, 조금만 더 맞춰 봐요!', 2.2);
  }
  async function finishJob(early) {
    const j = job; if (!j || j.paid) return; j.paid = true; const n = R.wage(j.g), gold = j.g.cakes.filter(c => c.grade === 'gold').length; if (!n) { if (!early) talk.tell(helper.cook, '처음엔 다 그래요. 다음엔 가장자리를 잘 봐요!'); return; }
    const k = K.kept; k.best = max(k.best || 0, gold); k.turns = (k.turns || 0) + 1; K.save(); await K.reward(10 + gold * 5, n); cue('card_pay', .4); K.say('빈대떡 {k}장을 노릇하게 뒤집고 {n}원을 받았어요', { k: gold, n: won(n) }); if (!early) talk.tell(helper.cook, gold === R.CAKES ? '여섯 장 다 완벽해요! 내일도 나와요!' : '덕분에 한숨 돌렸네. 고마워요!');
  }

  // ---- every frame
  const tintOf = b => b < 1 ? [1 - .12 * b, 1 - .28 * b, 1 - .5 * b] : [max(.14, .95 - .85 * (b - 1)), max(.09, .85 - .8 * (b - 1)), max(.06, .7 - .68 * (b - 1))];
  function draw(dt) {
    const P = G().st.pos; H.begin(P.x, P.y, P.z); const s0 = helper;
    if (open && near0 < 14) { mill += dt * (near0 < 14 ? 2.6 : 0); for (const s of stalls) if (s.kind === 'bindae') { const p = W(s, -1.62, .74, -.80); if (hypot(p[0] - P.x, p[2] - P.z) < 12) H.put(GRIP, p[0], p[1], p[2], mill + s.i); } }
    // the row of the helper: batter, golden, turned
    if (open && hypot(s0.x - P.x, s0.z - P.z) < 16) for (let i = 0; i < R.CAKES; i++) {
      const [x, z] = CAKE(i), p = W(s0, x, .78, z), c = job?.on ? job.g.cakes[i] : null; if (!c) { if (i < 6) H.put(DISC, ...p, i); continue; } const age = job.g.t - c.on; if (age <= 0) continue; const size = min(1, .35 + age * .9);
      if (c.turned == null) { const b = R.brown(age); H.put(RAW, p[0], p[1], p[2], i, 0, 0, size, tintOf(b)); } else { const h = job.hop?.i === i ? min(1, job.hop.t / .55) : 1; H.put(h < .5 ? RAW : DISC, p[0], p[1] + .26 * 4 * h * (1 - h), p[2], i, h * PI + (h >= .5 ? PI : 0), 0, 1, h < .5 ? tintOf(R.brown(c.turned - c.on)) : c.grade === 'burnt' ? [.22, .16, .12] : c.grade === 'gold' ? [1.05, .98, .85] : [1.1, 1.12, 1.1]); }
    }
    if (job?.on) { const j = job, [x, z] = CAKE(min(R.CAKES - 1, j.g.next)); j.at[0] += (x - j.at[0]) * (1 - exp(-9 * dt)); j.dip = max(0, j.dip - dt * 2.2); const p = W(s0, j.at[0], .80 + .05 - .05 * smooth(j.dip) + .10 * sin(PI * j.dip), z - .12); H.put(SPAT, p[0], p[1], p[2], s0.yaw, -.5 * sin(PI * j.dip)); const h = W(s0, j.at[0], .92 + .10 * sin(PI * j.dip), z - .32); j.c.job.do = 'use_at'; j.c.job.arg.k = 1; j.c.job.arg.hand = 'shaft'; j.c.job.arg.palm = [-.3, -.9, .1]; const e = W(s0, .12, .90, -1.22); j.c.job.at = { point: { x: h[0], y: h[1], z: h[2] }, other: { x: e[0], y: e[1], z: e[2] } }; }
    if (seat?.c.on) { const jb = seat.c.job, T = table(seat.s), m = meal;
      if (m?.stage === 'eat' || m?.stage === 'done' && m.t < 1.2) { chop.step(dt, jb, [T.plate[0], T.plate[1] + .10, T.plate[2]]); chop.draw(jb); }
      else if (!m) { const i = aimed(seat.s), p = seat.pay?.at || W(seat.s, itemX(seat.s, i), TOP + .20, .74); jb.do = POINT; jb.arg.k = seat.pay ? 1 : .8; jb.arg.hand = 'point'; jb.arg.palm = null; (seat.aim ||= [...p]).forEach((v, k) => { seat.aim[k] += (p[k] - v) * (1 - exp(-10 * dt)); }); jb.at = { point: { x: seat.aim[0], y: seat.aim[1], z: seat.aim[2] } }; } else { jb.do = 'table'; jb.at = null; }
      if (m) plateUp(m, T);
    }
    H.end();
  }
  function plateUp(m, T) {
    const s = m.s, n = m.F.bites; let p = T.plate; if (m.stage === 'cook') { const k = m.t / m.F.cook; if (m.f === 'bindae' && k < .8) { const u = k / .8, h = u > .45 && u < .6 ? (u - .45) / .15 : u >= .6 ? 1 : 0; H.put(h < .5 ? RAW : DISC, m.from[0], m.from[1] + .24 * 4 * h * (1 - h), m.from[2], .4, h * PI + (h >= .5 ? PI : 0), 0, 1.02, h < .5 ? tintOf(u * 2) : null); return; } const u = smooth((k - .78) / .22); if (k < .78) return; p = [m.from[0] + (p[0] - m.from[0]) * u, max(m.from[1], p[1]) + .14 * sin(PI * u) - (max(m.from[1], p[1]) - p[1]) * u, m.from[2] + (p[2] - m.from[2]) * u]; }
    if (m.f === 'noodle') { H.put(BOWL, ...p); H.put(SOUP, ...p); if (m.left) H.put(NOOD, p[0], p[1], p[2], 0, 0, 0, .55 + .45 * m.left / n); } else H.put(PLATE, ...p); if (m.F.dip) H.put(DIP, ...T.dip);
    if (m.f !== 'noodle') for (let i = 0, k = m.f === 'gimbap' ? m.left * 2 : m.left; i < k; i++) { const o = spotOf(m.f, i, n), c = cos(s.yaw), q = sin(s.yaw); H.put(PC[m.f], p[0] + c * o[0] + q * o[2], p[1] + o[1], p[2] - q * o[0] + c * o[2], s.yaw + (m.f === 'bindae' ? i * 2 * PI / 5 : m.f === 'gimbap' ? 0 : i * 1.3)); }
  }

  const rows = () => stalls.flatMap(s => [[-1.2, 1.9], [1.2, -1.6]].map(([a, b]) => { const p = W(s, a, 0, b); return [p[0], p[2], s.y + 2.9, '', 0, 0, 0, 1, 1.5, .8, 1]; }));
  function lampsOn(on) { const l = G()?.streetlights; if (!l || on === lit) return; lit = on; if (on) (l.areaFronts ||= new Map()).set('market-gwangjang', rows()); else l.areaFronts?.delete('market-gwangjang'); }

  build().catch(e => console.warn('[gwangjang]', e));
  return {
    get stalls() { return stalls; }, get mesh() { return mesh; }, get state() { return { seat, meal, job }; }, hand: H, sit: i => sit(stalls[i]), order: i => seat && order(seat.s, i), bite, help, flip,
    near(x, z, out) {
      if (!mesh || dead) return;
      if (seat) { if (!seat.c.on || busy) return; const s = seat.s; if (!meal || meal.stage === 'done' && meal.t > 1.2) { const i = aimed(s), F = R.FOODS[s.menu[i]]; out.push({ kind: 'visit', s: s.act, x, z, d: 0, r: 1, low: -1, icon: '👉', label: L('{name} {unit} 주문 ({n}원)', { name: L(F.name), unit: L(F.unit), n: won(F.won) }), run: () => { meal = null; order(s, i); } }); } else if (meal.stage === 'eat' && meal.left && !chop.busy) out.push({ kind: 'visit', s: s.act, x, z, d: 0, r: 1, low: -1, icon: '🥢', label: L(meal.F.dip ? '간장에 찍어 한 입' : '한 입 먹기'), run: bite }); return; }
      if (job) { if (job.on && !job.paid) out.push({ kind: 'visit', s: helper.act, x, z, d: 0, r: 1, low: -1, icon: '🍳', label: L('뒤집기'), run: flip }); return; }
      if (near0 > 12 || !K.onFoot()) return;
      for (const s of stalls) { const [a, b] = own(s, x, z); if (abs(a) > 2.6 || abs(b) > 3.4) continue; if (!open) { out.push({ kind: 'visit', s: s.key, x: s.x, z: s.z, d: 2, r: 3, low: 0, icon: '🌙', label: L('먹자골목은 9시부터 23시까지'), run: () => K.say('지금은 자리를 덮어 두었어요. 아침 9시에 다시 열어요') }); return; }
        if (b > 0) out.push({ kind: 'visit', s: s.key, x: s.x, z: s.z, d: max(0, hypot(a - SEAT[MINE], b - ZS) * .6), r: 1.6, low: -1, icon: '🥢', label: L('따뜻한 자리에 앉기: {name} {n}원', { name: L(R.FOODS[s.kind].name), n: won(R.FOODS[s.kind].won) }), run: () => sit(s) });
        else if (s === helper) out.push({ kind: 'visit', s: s.key, x: s.x, z: s.z, d: max(0, hypot(a + .33, b + 1.62) * .6), r: 1.5, low: -1, icon: '🍳', label: L('빈대떡 뒤집기 돕기'), run: help }); }
    },
    step(dt) {
      if (dead || !mesh) return; U.t.value = (U.t.value + dt) % 1000; talk.step(dt); const P = G().st.pos;
      if ((slow -= dt) <= 0) { slow = .5; roof.step(); near0 = min(...stalls.map(s => hypot(s.x - P.x, s.z - P.z))); mesh.visible = near0 < 250; const h = K.hour(), on = R.foodOpen(h); if (on !== open) { open = on; const f = mesh.userData.fixed; mesh.geometry.setDrawRange(0, on ? Infinity : f); } U.n.value = on ? nightOf() : -.3; folk.step(on && near0 < 45); lampsOn(on && U.n.value > .3 && near0 < 200);
        if (on && near0 < 9 && (sizzleT -= .5) <= 0) { sizzleT = 7; const s = stalls.filter(q => q.kind === 'bindae').sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))[0]; cue('sizzle', .16, s.x, s.z, { dur: 6.5 }); } }
      if (meal) { meal.t += dt; if (meal.stage === 'cook' && meal.t > meal.F.cook) { meal.stage = 'eat'; cue('kiosk_tap', .2, undefined, undefined, { rate: .8 }); } }
      if (job?.on && !job.paid) { if (job.hop) job.hop.t += dt; const b = R.cook(job.g, dt); if (b >= 0) talk.tell(helper.cook, '이건 탔네, 내가 뺄게요!', 2.2); if (R.griddleDone(job.g) && !(job.hop && job.hop.t < .8)) { finishJob(false); const c = job.c; setTimeout(() => { if (!dead && !c.over) { c.end(); } }, 900); } }
      if (near0 < 16) draw(dt); else if (H.triangles) { H.begin(0, 0, 0); H.end(); }
    },
    dispose() { dead = true; roof.clear(); lampsOn(false); seat?.c.end(); job?.c.end(); unblock?.(); folk.clear(); talk.clear(); K.clear(); tex.dispose(); },
  };
}

// Where everything in Garak Market (가락시장) stands: goods along the posts of the sheds, stands under the awnings, pallets in the dock of the big hall,
//   lots on the auction floor, counters in Garak Mall, the merchants, what is solid, the lamps. Pure numbers from the plan, the same for every player.
//   Follows road view and press photos (kinds of goods, stacks, carts, parasols); which bay sells what and every exact spot are estimates (추정).
import { ROWS, BAYS, HALL, MALL } from '../structs/garak-plan.js';
import { WAYS, PILLARS, SOUTH_DOORS, NORTH_DOORS } from '../structs/garak-dock.js';
import { L } from './garak-goods.js';
import { ROW, AWNINGS } from '../structs/garak-row.js';
import { UMBRELLAS, PARKED } from './garak-dress.js';
const { PI, floor, max, min, abs } = Math, rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const TAN = 0xf0e2cc, WOOD = 0xb98f5c, LIME = 0x9fc23c, RED = 0xb8423a, BLUE = 0x2f62a8, STEEL = 0xb9bec0, FORK = 0xe0701c, CART = 0xe3b81e, WHITE = 0xffffff, LAMP = 0xfff6e2;
export const FLOOR = HALL.floor, EVE = 5.2;
/** Prices by the piece or bag as a buyer of one bag pays them (추정, rounded from the retail level of 2026) */
export const SALE = {
  greens: [['상추 한 봉지', 3000], ['대파 한 단', 3500], ['시금치 한 단', 4000], ['양배추 한 통', 4500], ['무 한 개', 2500]],
  fruit: [['귤 한 봉지', 7000], ['사과 다섯 개', 12000], ['토마토 한 상자', 16000], ['딸기 한 팩', 12000]],
  meat: [['삼겹살 600그램', 18000], ['돼지 앞다리 600그램', 9000], ['한우 국거리 300그램', 15000]],
  fish: [['고등어 두 마리', 9000], ['바지락 1킬로', 7000], ['생굴 500그램', 11000], ['모둠회 한 접시', 35000]],
  dried: [['볶음용 멸치 한 봉지', 10000], ['돌김 한 톳', 13000], ['황태채 한 봉지', 11000]],
};
const box = (H, k, ...a) => H.box(...a, k);

function pallet(H, x, z, w, d, col = WOOD) { box(H, { side: L.pallet, top: L.slats, m: 1.1, mh: .15 }, col, x, 0, z, w, .15, d); }
/** a load of w by d metres round x, z on its pallet, h metres high */
function load(H, x, z, w, d, kind, h, q) {
  pallet(H, x, z, w, d, [WOOD, WOOD, LIME, RED, BLUE][floor(q * 5)]); const y = .15, W = w - .06, D = d - .06;
  const cart = (side, m, mh, col = WHITE) => { const hh = max(1, Math.round(h / mh)) * mh; box(H, { side, top: L.tape, m, mh, made: { cell: [m, mh, m * .8], gap: q > .45 ? .45 : .06 } }, col, x, y, z, W, hh, D); };
  const sack = (side, m, col = WHITE) => { const made = { cell: [.56, .21, .37], bag: 1, gap: .22 }; box(H, { side, m, taper: .94, made }, col, x, y, z, W, h, D); box(H, { side, m, taper: .72, made: { ...made, skip: 1 } }, col, x, y + h, z, W * .9, .22, D * .9); };
  const open = (side, m, col) => { box(H, { side: L.crate, top: side, m: .56, mh: .32, made: { cell: [.56, .32, .37], gap: q > .5 ? .2 : 0 } }, col, x, y, z, W, floor(h / .32) * .32, D); box(H, { side, m, taper: .7 }, WHITE, x, y + floor(h / .32) * .32 - .02, z, W * .93, .1, D * .95); };
  ({ lettuce: () => cart(L.lettuce, .44, .27), carton: () => cart(L.carton, .52, .33, [TAN, TAN, 0xffd35c, 0xf6b08a, 0xffffff][floor(q * 41) % 5]), apples: () => cart(L.apples, .46, .3, [WHITE, 0xffd98a, 0xf08a6a][floor(q * 31) % 3]), cabbage: () => sack(L.cabnet, .95), cabbages: () => sack(L.cabbage, .95), onion: () => sack(L.redonion, .5), garlic: () => sack(L.garlic, .6), potato: () => open(L.potato, .7, 0x4a6fae), radish: () => sack(L.radish, .8), greens: () => open(L.greens, .7, 0x3f8f52), cucumber: () => open(L.cucumber, .6, 0x4f9a48), tomato: () => open(L.tomato, .7, 0xb8483a), melon: () => { box(H, { side: L.carton, m: 1.1, mh: .8 }, TAN, x, y, z, W, .72, D); box(H, { side: L.melon, m: 1, taper: .75 }, WHITE, x, y + .66, z, W * .95, .2, D * .95); }, foam: () => cart(L.foam, .6, .3), tangerine: () => open(L.tangerine, .6, 0xe08a2a) })[kind]();
}
const KIND = { F: ['lettuce', 'lettuce', 'greens', 'carton', 'cabbage', 'lettuce', 'radish', 'onion', 'cucumber'], A: ['cabbage', 'radish', 'cabbages', 'onion', 'carton', 'potato', 'garlic'], B: ['carton', 'apples', 'tangerine', 'melon', 'carton', 'apples', 'tomato'], C: ['lettuce', 'lettuce', 'carton', 'cucumber', 'greens', 'onion', 'tomato', 'potato', 'lettuce'], H: ['lettuce', 'carton', 'lettuce', 'cabbage', 'onion', 'melon', 'apples', 'radish', 'tomato'] };
const pick = (k, q) => KIND[k][floor(q * KIND[k].length)];

/** a stand of w metres: two steps of baskets and boxes facing +z */
function stand(H, w, line, q) {
  const G = { greens: ['spinach', 'cucumber', 'radish', 'cabbage', 'onion', 'lettuce', 'potato', 'carrot', 'scallion', 'greenchilli', 'garlic', 'sweetpotato', 'mushroom', 'redchilli'], fruit: ['tangerine', 'apple', 'persimmon', 'pear', 'strawberry', 'tangerine', 'apple'] }[line];
  H.box(0x3d7f57, 0, 0, -.28, w, .62, .75, { side: L.crate, m: .56, mh: .31, made: { cell: [.56, .31, .38] } }).box(0x3d6fa0, 0, 0, .42, w, .36, .62, { side: L.crate, m: .56, mh: .36, made: { cell: [.56, .36, .62] } });
  const n = floor(w / .56); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const g = G[floor(rnd(q * 91 + i, r * 7 + 1) * G.length)], a = -w / 2 + (i + .5) * w / n, y = r ? .62 : .36, z = r ? -.28 : .42; H.box([0xb8372c, 0x2f8a5b, 0xd8d3c4, 0x2f5fa3][(i + r + floor(q * 9)) % 4], a, y, z, .5, .1, .54).tray(g, a, y + .055, z + .01, .46, .49, { tilt: .05, card: (i + r) % 2 ? 'card' + (1 + (i * 3 + r * 5) % 4) : null }); }
}

/** all of it at once */
export const lay = H => { const g = laying(H); let r; do r = g.next(); while (!r.done); return r.value; };
/** fills H (garak-goods.js heap) in small steps and gives back { people, solids, lights, shops } */
export function* laying(H) {
  const people = [], solids = [], lights = [], shops = [], who = (id, s, t, turn, trade, o) => people.push({ id, s, t, turn, trade, ...o }), solid = (s0, s1, t0, t1, top) => solids.push([s0, s1, t0, t1, top]);
  const carts = [], park = (s, t, turn, q) => { carts.push([s, t, turn, q]); if (q > .4) H.at(s, t, turn).box(TAN, 0, .5, -.35, .98, .33 * (1 + floor(q * 3)), 1.4, { side: q > .75 ? L.lettuce : L.carton, top: L.tape, m: .49, mh: .33, made: { cell: [.49, .33, .4], gap: .2 } }); const k = abs(Math.sin(turn)) > .7; solid(s - (k ? 1.15 : .55), s + (k ? 1.15 : .55), t - (k ? .55 : 1.15), t + (k ? .55 : 1.15), 1); };
  // empty pallets in stacks, the first thing one sees in front of the sheds, and crushed cartons beside them
  const stack = (s, t, k, q) => { const c = [WOOD, WOOD, 0xa98254, LIME, 0x2f6f58, 0xb8423a][floor(q * 6)]; for (let j = 0; j < k; j++) H.at(s + (rnd(j, q * 9) - .5) * .09, t + (rnd(j, q * 7 + 2) - .5) * .09, (rnd(j, q) - .5) * .12, j * .15).box(c, 0, 0, 0, 1.1, .15, 1.1, { side: L.pallet, top: L.slats, m: 1.1, mh: .15 }); solid(s - .6, s + .6, t - .6, t + .6, k * .15); };
  const lamp = (s, t, y, r = 1.7, k = .8, w = 1.5) => { H.at(s, t, 0, y).box(0xd8dcdd, 0, .1, 0, w, .1, .34).box(LAMP, 0, 0, 0, w - .1, .1, .24, { glow: 1 }); if (r) lights.push([s, t, k, r]); };
  // ---- the three rows of sheds: goods stand along the posts, the aisle between them stays free
  for (const [i, [s, t, a, kind]] of PARKED.entries()) { const k = abs(Math.sin(a)) > .7, w = kind === 'lift' ? .6 : .6, l = kind === 'lift' ? 1.7 : 1.25; solid(s - (k ? l : w), s + (k ? l : w), t - (k ? w : l), t + (k ? w : l), 2.1); if (kind === 'cart' && i % 2) H.at(s, t, a).box(TAN, 0, .5, -.35, .98, .66, 1.3, { side: i % 3 ? L.carton : L.apples, top: L.tape, m: .49, mh: .33, made: { cell: [.49, .33, .43], gap: .25 } }); }
  for (const [s, t] of UMBRELLAS) solid(s - .2, s + .2, t - .2, t + .2, 2.4);
  for (const [n, b] of BAYS.entries()) {
    if (n % 3 === 0) yield;
    if (b.row.id !== 'C') for (const side of [0, 1]) for (let j = 0; j < 3; j++) { const q = rnd(n * 3 + j, side + 90); if (q > .62) continue; const S = b.s0 + (j ? b.s1 - b.s0 - .9 : .9) + (j - 1) * .1 * q, T = side ? b.row.t1 + 1.7 + j * .62 : b.row.t0 - 1.7 - j * .62; if (j === 2) { for (let k = 0; k < 5; k++) H.at(S + (rnd(k, n) - .5) * 1.5, T + (rnd(k, n + side) - .5) * .8, rnd(k, 5) * 6, .02 + k * .03).box([TAN, WHITE, 0xd9b98c][k % 3], 0, 0, 0, .5, .05 + rnd(k, 2) * .16, .36, { side: k % 2 ? L.carton : L.plain, m: .5, mh: .3 }); } else stack(S, T, 3 + floor(q * 19), rnd(n, j + side * 4)); }
    const { row } = b, D = row.t1 - row.t0, m = (b.s0 + b.s1) / 2;
    for (const e of b.last ? [b.s0, b.s1] : [b.s0]) {
      const l = e > b.s0 ? n + 500 : n, only = b.first && e === b.s0 ? 1 : b.last && e === b.s1 ? -1 : 0; let t = row.t0 + 1.2;
      while (t < row.t1 - 3) {                                             // blocks of one to four pallets with a way through between them
        const q = rnd(l, t), k = 2 + floor(q * 5), full = rnd(l + 3, t) < .95, T = Math.min(row.t1 - .8, t + k * 1.22);
        if (full) { let top = 0; for (const a of only ? [only] : [-1, 1]) { const kind = pick(row.id, rnd(l * 1.7 + a, floor(t / 9))); for (let j = 0; j * 1.22 + t < T - .9; j++) { const h = .7 + rnd(l + a, t + j) * 1.25; if (rnd(l * 3 + a, t + j * 5) < .1) continue; H.at(e + a * .75, t + .61 + j * 1.22); load(H, 0, 0, 1.12, 1.12, kind, h, rnd(l + j, a)); top = max(top, h + .3); } }
          if (top) solid(e - (only === 1 ? .2 : 1.35), e + (only === -1 ? .2 : 1.35), t, T, top); }
        t = T + (rnd(l, t + 9) < .5 ? 1.6 : 2.6);
      }
      for (const p of [row.t0 + .25, row.t1 - .25]) solid(e - .17, e + .17, p - .17, p + .17, EVE);
    }
    const deep = row.id === 'C' ? [.12, .37, .63, .88] : [.2, .8]; deep.forEach((k, i) => lamp(m, row.t0 + D * k, row.eave - .55, i % 2 === 0 || row.id !== 'C' ? 2 : 0, .55));
    { const t = row.t0 + D * (.25 + rnd(n) * .5), a = rnd(n, 2) < .5 ? -1 : 1, s = a < 0 ? b.s0 + 1.9 : b.s1 - 1.9; who('hall-' + n, s, t, a * PI / 2 * -1, row.id === 'B' ? 'fruit' : 'greens', { hours: row.id === 'C' ? [0, 24] : [20, 15], col: n % 3 ? 0x2e6b46 : 0x25406e, work: ['shelve', 'shelve', null, 'till'] }); }
    if (n % 5 === 2) park(m + 1.8, row.t0 + D * .5, rnd(n) * .5 - .2, rnd(n, 4));
    if (n % 7 === 3) { H.at(m - 1, row.t0 + 6, PI / 2).box(0x6d7478, 0, 0, 0, 1.2, .74, .6).box(0xe8e6df, 0, .74, 0, 1.3, .04, .7).box(0x2c2f31, .2, .78, 0, .5, .3, .06).box(0x2c3e66, 0, 0, -.7, .42, .45, .42); }
    if (row.id !== 'C') continue;
    // the retail stands under the green awnings on the south side of row C, some under a parasol instead
    const line = rnd(n, 8) < .68 ? 'greens' : 'fruit', w = b.s1 - b.s0 - 3.4, t = row.t1 + 2.7; H.at(m, t); stand(H, w, line, rnd(n, 9)); solid(m - w / 2, m + w / 2, t - .7, t + .75, .9);
    who('stand-' + n, m + (rnd(n, 5) - .5) * 2, t - 1.25, 0, line, { hours: [21, 19] }); if (rnd(n, 21) < .55) who('buyer-' + n, m + (rnd(n, 22) - .5) * (w - 2), t + 1.45, PI, 'goods', { hours: [6, 19], duty: 'guest', col: undefined, work: [null, null, 'till'] }); shops.push({ id: 'stand-' + n, s: m, t: t + 1.6, line, w: w / 2 });
    H.at(m, row.t1 + 4.3, 0, 2.72).box(LAMP, 0, 0, 0, 1.3, .09, .14, { glow: 1 }); lights.push([m, row.t1 + 4, .7, 1.7]);
  }
  // ---- the wholesalers' row on the south lane: under each awning pallets of onions, potatoes, cabbages, stacks of bare pallets, a counter of greens, a cart; the door stays free
  for (const [n, [s1, s0]] of AWNINGS.entries()) {
    if (n % 6 === 5) yield; const k = max(1, Math.round((s1 - s0 - .7) / 1.32)), W = (s1 - s0 - .7) / k, door = floor(rnd(n, 111) * k), line = floor(rnd(n, 112) * 6);
    for (let i = 0; i < k; i++) { const s = s0 + .35 + W * (i + .5), q = rnd(n * 13 + i, 113), t = ROW.door - .78; if (abs(i - door) < 1 || k > 5 && i === (door + 3) % k) continue;
      if (q < .2) { const h = 4 + floor(q * 55); H.at(s, t - .5); const c = [0xa9c53a, 0x9c2f45, 0x2f6f58, 0x2f62a8]; for (let j = 0; j < h; j++) H.at(s + (rnd(j, q * 9) - .5) * .07, t - .5, (rnd(j, q) - .5) * .09, j * .15).box(c[floor(rnd(floor(j / 3), n + i) * 3.4)], 0, 0, 0, 1.1, .15, 1.1, { side: L.pallet, top: L.slats, m: 1.1, mh: .15 }); solid(s - .57, s + .57, t - 1.07, t + .07, h * .15); }
      else if (q < .86) { const kinds = [['onion', 'garlic', 'onion'], ['radish', 'cabbage', 'radish'], ['potato', 'carton', 'potato'], ['lettuce', 'greens', 'lettuce'], ['carton', 'foam', 'cucumber'], ['cabbage', 'cabbages', 'carton']][line], two = q > .45; let top = 0; for (const e of two ? [0, 1] : [0]) { const h = (e ? .35 : .75) + rnd(i + e, n + 114) * (e ? .5 : .95); H.at(s, t - e * 1.2); load(H, 0, 0, 1.12, 1.12, kinds[floor(rnd(i, n + e) * 3)], h, rnd(i + n, e)); top = max(top, h + .3); } solid(s - .58, s + .58, t - (two ? 1.78 : .58), t + .58, top); }
      else { H.at(s, t - .7, PI); stand(H, 1.12, 'greens', rnd(n, i)); solid(s - .58, s + .58, t - 1.42, t, .9); } }
    if (s1 - s0 > 3 && n % 2 === 0) { const s = s0 + .35 + W * (door + .5); who('row-' + n, s, ROW.door - .75, PI, 'greens', { hours: [20, 17], sex: rnd(n, 115) < .6 ? '남자' : '여자', age: 38 + floor(rnd(n, 116) * 28), col: [0x2b3440, 0x25406e, 0x5a3a3a, 0x3d4a3a][n % 4], work: ['shelve', 'till', null, 'shelve'] }); }
    if (rnd(n, 117) < .5) { const s = s0 + (s1 - s0) * (.2 + rnd(n, 118) * .6); park(s, 185.9, PI * (rnd(n, 119) < .5 ? .5 : 1.5) + (rnd(n, 120) - .5) * .2, rnd(n, 121)); }
  }
  // ---- the dock of the big hall: what stands along its edge and out on the lane, cell by cell between the ways through; a lane for the forklifts behind; against the wall more goods.
  //   The kinds by part of the hall after road view: red onion nets and vegetable boxes in the west of the south side, fruit cartons in the middle and east, melons at the north-west corner
  const { s0, s1, t0, t1 } = HALL, f = HALL.floor;
  const EDGE = (side, s) => side ? s < -55 ? ['onion', 'onion', 'carton', 'onion', 'tomato', 'onion'] : s < 57 ? ['carton', 'apples', 'lettuce', 'foam', 'melon', 'carton'] : ['carton', 'lettuce', 'apples', 'foam', 'cabbage', 'potato'] : s < -100 ? ['melon', 'foam', 'apples', 'carton', 'tomato'] : ['carton', 'foam', 'apples', 'lettuce', 'cucumber'];
  const pallets = (s, t, k, q) => { const L2 = [LIME, LIME, 0xa8303c, 0xa8303c, WOOD, 0x2f6fb0]; for (let j = 0; j < k; j++) H.at(s + (rnd(j, q * 9) - .5) * .06, t + (rnd(j, q * 7 + 2) - .5) * .06, (rnd(j, q) - .5) * .07, j * .15).box(L2[floor((q * 6 + (rnd(j >> 2, q) < .3 ? 2 : 0)) % 6)], 0, 0, 0, 1.12, .15, 1.12, { side: L.pallet, top: L.slats, m: 1.12, mh: .15 }); };
  solid(7.4, 13.8, -100, -97.8, 2.3);
  for (const side of [0, 1]) { const n = side ? 1 : -1, T = side ? t1 : t0; for (let i = 0; i < 104; i++) {
    const s = -206 + i * 4, q = rnd(i, side + 20), way = WAYS.some(w => s > w[0] - 3.2 && s < w[1] + 3.2), door = (side ? SOUTH_DOORS : NORTH_DOORS).some(d => s + 1.9 > d[0] && s - 1.9 < d[1]), park_ = PARKED.some(p => abs(p[0] - s) < 3.2 && abs(p[1] - (T + n * 4)) < 4);
    if (i % 5 === 2) lamp(s, T - n * 3, HALL.soffit - .5, i % 10 === 2 ? 2 : 0, .5, 1.2);
    if (way || !side && s > 5 && s < 16) continue;
    // the outer line: goods on pallets one to three deep, empty pallets in high stacks, a cart between
    if (!park_) { if (q < (side ? .55 : .42)) { const k = 3, deep = 1 + floor(rnd(i, side + 3) * 2.4), kind = EDGE(side, s)[floor(rnd(i >> 1, side + 5) * 5.99) % EDGE(side, s).length]; let top = 0; for (let j = 0; j < k; j++) for (let r = 0; r < deep; r++) { if (rnd(i * 9 + j, side * 3 + r) < .12) continue; const h = .55 + rnd(i + j * 3, r + side) * 1.35 * (r + 1 === deep && deep > 1 ? .6 : 1); H.at(s - 1.24 + j * 1.24, T + n * (.4 + r * 1.24), (rnd(j, i) - .5) * .06); load(H, 0, 0, 1.12, 1.12, kind, h, rnd(j, i)); top = max(top, h + .3); } if (top) { const a = T - n * .25, b = T + n * (.4 + deep * 1.24 - .6); solid(s - 1.86, s + 1.86, min(a, b), max(a, b), top); } }
      else if (q < .82) { const k = 1 + floor(rnd(i, 7) * 2.6), y = 5 + floor(rnd(i, 8) * 11); for (let j = 0; j < k; j++) pallets(s - (k - 1) * .61 + j * 1.22, T + n * .5, y - floor(rnd(j, i) * 4), rnd(j + i, side + 9)); const w = k * .61; solid(s - w, s + w, T + n * .5 - .6, T + n * .5 + .6, y * .15); }
      else if (q < .9) park(s, T + n * .9, rnd(i, 4) * .6 - .3, rnd(i, 14)); }
    // against the wall, never before a door
    if (!door && !(side && s > -21.5 && s < 18) && rnd(i, side + 40) < .62) { const c = T - n * 6.25, kind = EDGE(side, s)[floor(rnd(i, side + 41) * 5)], h = .9 + rnd(i, side + 42) * 1.1; if (PILLARS[1 - side].some(p => abs(p[0] - s) < 1.7)) continue; for (let j = 0; j < 2; j++) if (rnd(i, j + side * 2 + 50) < .3) pallets(s - .62 + j * 1.24, c, 4 + floor(rnd(i, j) * 9), rnd(j, i)); else { H.at(s - .62 + j * 1.24, c); load(H, 0, 0, 1.12, 1.0, kind, h, rnd(j, i + 3)); } solid(s - 1.25, s + 1.25, c - .58, c + .58, h + .3); }
    if (i % 3 === 0 && !park_) who(`dock-${side}-${i}`, s + .4, T - n * 1.15, side ? 0 : PI, 'greens', { hours: [18, 11], col: [0x2e6b46, 0x25406e, 0x7a3b52][i % 3], work: ['shelve', 'shelve', null, 'till'] });
  } yield; }
  for (const s of [s0 + .7, s1 - .7]) for (let i = 1; i < 16; i++) { const t = t0 + .7 + i * (t1 - t0 - 1.4) / 16; if (i % 3 === 0) { H.at(s + (s < 0 ? 4 : -4), t); load(H, 0, 0, 1.12, 2.3, pick('H', rnd(i, 44)), 1.3, rnd(i, 45)); solid(s + (s < 0 ? 3.4 : -4.6), s + (s < 0 ? 4.6 : -3.4), t - 1.2, t + 1.2, 1.7); } if (i % 4 === 1) lamp(s + (s < 0 ? 6 : -6), t, HALL.soffit - .5, 2.2, .6, 1.8); }
  // floodlights over the edge of the roof and along the shop roofs across the lane
  for (let i = 0; i < 18; i++) { const s = s0 + 12 + i * 24.2; for (const [t, turn, y] of [[t0 - .25, PI, HALL.top - .9], [t1 + .25, 0, HALL.top - .9], [193.8, PI, 5.42]]) { if (t > 190 && s > 206) continue; H.at(s, t, turn, y).box(0x3a3f42, 0, 0, 0, .7, .42, .16).box(0xf4faff, 0, .04, .1, .6, .34, .04, { glow: 1 }); lights.push([s, t + (t > 190 ? -10 : turn ? -5 : 5), .9, 2.8]); } }
  yield;
  // ---- the auction floor: lots in lines between yellow marks, the auction cart in front of them
  const lots = []; for (let i = 0; i < 9; i++) for (const [a, b] of [[f.t0 + 3, f.t0 + 24], [f.t0 + 29, f.t0 + 50]]) {
    const s = f.s0 + 6 + i * 7.8; for (const e of [-1.35, 1.35]) H.at(s + e, (a + b) / 2).box(0xe8bd2a, 0, .004, 0, .1, .012, b - a, {}); if (i === 4 && a < f.t0 + 20) continue;
    let t = a + .6, k = pick('F', rnd(i, a)); while (t < b - 1) { const n = 1 + floor(rnd(i, t) * 5); for (let j = 0; j < n && t < b - 1; j++, t += 1.22) for (const e of [-.6, .6]) { H.at(s + e, t); load(H, 0, 0, 1.12, 1.12, k, .5 + rnd(i + j, e + t) * .9, rnd(j + i, e)); } if (rnd(i, t + 1) < .4) k = pick('F', rnd(t, i)); t += .9; }
    solid(s - 1.2, s + 1.2, a, b - .5, 1.5); lots.push([s, a, b]);
  }
  for (let i = 0; i < 5; i++) for (const t of [f.t0 + 9, f.t0 + 27, f.t0 + 46]) lamp(f.s0 + 8 + i * 14.6, t, 6.2, 2.4, .9, 2);
  const A = { s: f.s0 + 6 + 4 * 7.8, t: f.t0 + 13 };  solid(A.s - .8, A.s + .8, A.t - 1.3, A.t + 1.3, 2.4);
  who('auctioneer', A.s + 1.25, A.t + .7, .35, 'greens', { hours: [0, 24], auction: 1, sex: '남자', age: 47, col: 0x25406e, work: ['call', null, 'till'] });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .24, r = 4.6 + (i % 2) * 1.1; who('bidder-' + i, A.s + Math.sin(a) * r, A.t + 1 + Math.cos(a) * r, PI + a, 'greens', { hours: [0, 24], auction: 1, sex: i % 4 ? '남자' : '여자', age: 36 + i * 4 % 31, col: [0x3f6b3a, 0xa8432a, 0x2f2f33][i % 3], work: ['till', null, null] }); }
  yield;
  // ---- Garak Mall, ground floor: three lanes from the three doors, meat, fish, dried goods and vegetables
  const M = MALL;
  M.doors.forEach(([a, b], z) => {
    const c = (a + b) / 2, trade = ['meat', 'fish', 'dried'][z]; for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const s = 241.4 + i * 4.7, q = rnd(i, z * 7 + side), id = `mall-${trade}-${side < 0 ? 'n' : 's'}${i}`;
        const t = c + side * 5.35; who(id, s + (q - .5) * 1.6, t, side < 0 ? 0 : PI, z === 2 && i > 3 ? 'greens' : trade, { hours: [8, 21] }); if (rnd(i, z * 11 + side + 60) < (z ? .55 : .8)) who('buyer-' + id, s + (rnd(i, z + 70) - .5) * 2.4, c + side * 2.7, side < 0 ? PI : 0, 'goods', { hours: [9, 20], duty: 'guest', work: [null, null, 'till'] }); shops.push({ id, s, t: c + side * 2.6, line: z === 2 && i > 3 ? 'greens' : trade, w: 2, mall: 1 });
      }
      // a second hand at the block behind every other case, more customers before the cases, some walking down the middle
      if (!z) for (let i = 0; i < 7; i++) { const s = 241.4 + i * 4.7; if ((i + (side > 0 ? 1 : 0)) % 2) who(`cutter-${side}${i}`, s - .45, c + side * 5.75, side < 0 ? PI : 0, 'meat', { hours: [7, 20], work: ['prep', 'prep', 'shelve'] }); if (rnd(i, side + 66) < .5) who(`buyer-meat2-${side}${i}`, s + (i % 2 ? 1.75 : -1.75), c + side * 2.55, side < 0 ? PI + .25 : .25, 'goods', { hours: [9, 20], duty: 'guest', work: [null, 'till', null] }); }
      for (let i = 0; i < 3; i++) who(`buyer-lane-${z}${side}${i}`, 243.5 + i * 9.6 + (side > 0 ? 4.3 : 0) + rnd(i, z + side) * 2, c + side * .85, side * PI / 2 + (rnd(i, z) - .5) * .8, 'goods', { hours: [9, 20], duty: 'guest', work: [null] });
      solid(238.9, 272, side < 0 ? c - 7.1 : c + 3.4, side < 0 ? c - 3.4 : c + 7.1, M.ceil);
    }
    for (let i = 0; i < 5; i++) lights.push([236.5 + i * 8, c, 1, 1.6]);
  });
  return { people, solids, lights, shops, auction: A, lots, carts };
}
/** the way of the forklift through the south dock and of the one in the north dock: [s, t] points, driven up and down */
export const DRIVES = [[[-60, 94.6], [72, 94.6]], [[-204, 94.6], [-118, 94.6]], [[-100, -94.6], [100, -94.6]]];

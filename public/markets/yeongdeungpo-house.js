// The eating house of the sundae alley: a room open to the alley, three guests, and a bowl of sundaeguk for the player at the first table.
//   The meal is written into the same mesh behind everything else, so it needs no draw of its own. Price, dishes and furniture are estimates (추정).
import { KIND as K, OPEN } from './yeongdeungpo-kit.js';
import { HOUSE, ROOFS, beside, LINES } from './yeongdeungpo-plan.js';
import { visitor } from '../lib/visitor.js';
import { TEXT } from './yeongdeungpo-signs.js';
import { marketHours, takeSeat, chopsticks, toWorld, cue } from '../visit/market-table.js';
const { sin, cos, PI, atan2, hypot, min, max } = Math, TOP = .74, SEAT = .45, BITES = 9, STEEL = 0xc3c7c8;
export const PRICE = 9000;
const W = HOUSE.s1 - HOUSE.s0;
export const ROOM = (() => { const s = (HOUSE.s0 + HOUSE.s1) / 2, [x, z] = beside(HOUSE.k, s, HOUSE.side, ROOFS.d.half - .1), [, , ux, uz] = LINES.d.at(s); return { x, z, yaw: atan2(uz * HOUSE.side, -ux * HOUSE.side), w: W, deep: HOUSE.deep }; })();
export const place = (x, z) => { const c = cos(ROOM.yaw), n = sin(ROOM.yaw); return [ROOM.x + c * x + n * z, ROOM.z - n * x + c * z]; };
/** tables [x, z]: benches before and behind each. The first one is the player's */
export const TABLES = [[1.1, -1.45], [-1.1, -1.45], [1.1, -3.45], [-1.1, -3.45]];
export const TABLE = [1.1, .68], CHAIR = .62;
const MINE = { x: 1.1, z: TABLES[0][1] + CHAIR, yaw: ROOM.yaw + PI };
export const guests = () => [[1, 1], [1, -1], [2, -1]].map(([t, e], i) => { const [x, z] = place(TABLES[t][0] + (i - 1) * .1, TABLES[t][1] + e * CHAIR); return { id: 'eats' + i, x, z, yaw: ROOM.yaw + (e > 0 ? PI : 0), seat: SEAT, work: ['sit'], duty: 'guest', age: [63, 58, 34][i], trade: 'food' }; });
export const corners = () => TABLES.map(([x, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => place(x + a * TABLE[0] / 2, z + b * TABLE[1] / 2)));

export function room(S, T, y) {
  const D = ROOM.deep, w = W / 2, H = 2.7; S.at(ROOM.x, y, ROOM.z, ROOM.yaw).when(0);
  S.quad([-w, .03, 0], [w, .03, 0], [w, .03, -D], [-w, .03, -D], 0x9a9082, K.brick, [[0, 0], [W, 0], [W, D], [0, D]]).quad([-w, H, -D], [w, H, -D], [w, H, 0], [-w, H, 0], 0xb08a5c, K.slats);
  S.quad([-w, 0, -D], [w, 0, -D], [w, H, -D], [-w, H, -D], 0xd9d0ba, K.matte); for (const e of [-1, 1]) { S.quad([e * w, 1, e > 0 ? 0 : -D], [e * w, 1, e > 0 ? -D : 0], [e * w, H, e > 0 ? -D : 0], [e * w, H, e > 0 ? 0 : -D], 0xd9d0ba, K.matte); S.quad([e * w, 0, e > 0 ? 0 : -D], [e * w, 0, e > 0 ? -D : 0], [e * w, 1, e > 0 ? -D : 0], [e * w, 1, e > 0 ? 0 : -D], 0x8a5f38, K.slats); }
  S.box(-w + .24, 2.2, -D / 2, .48, H - 2.2, D - .1, 0xd9d0ba, K.matte, 'ulb');
  // back: a pass to the kitchen, the menu over it
  S.box(0, 0, -D + .3, W - .1, 1.05, .5, 0x8a5f38, K.slats, 'db'); S.box(0, 1.05, -D + .3, W, .04, .56, STEEL, K.brush, 'db'); S.box(0, 1.95, -D + .05, W - .5, .5, .05, 0x2b2522, K.matte, 'b'); [...TEXT.pane].slice(0, 4).forEach((t, i) => T.write(S, 'b', t, -w + .72 + i * (W - .55) / 4, 2.2, -D + .08, .2, 0xfff2cf, { max: (W - .7) / 4 }));
  S.when(OPEN); for (const z of [-1.4, -3.4]) S.box(0, H - .07, z, 1.2, .05, .16, 0xfff4dc, K.lamp, 'u'); S.when(0);
  for (const e of [-1, 1]) S.box(e * (w - .04), 0, -.04, .08, H, .1, 0xc6c9c8, K.metal).box(e > 0 ? w + .16 : -w - .6, 0, -.1, e > 0 ? .32 : 1.2, ROOFS.d.g[1] + .3, .06, 0xb9bcb8, K.shutter, 'db');
  S.box(0, ROOFS.d.g[0], .1, W, .62, .09, 0x6f777d, K.metal, 'b');
}
/** tables, stools and what stands on them: only while the player is near */
export function furnish(S, T, y) {
  S.at(ROOM.x, y, ROOM.z, ROOM.yaw).when(0);
  TABLES.forEach(([x, z], i) => {
    S.box(x, TOP - .035, z, TABLE[0], .035, TABLE[1], 0xb98d5a, K.slats, ''); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(x + a * (TABLE[0] / 2 - .05), 0, z + b * (TABLE[1] / 2 - .05), .045, TOP - .035, .045, 0x3a3d40, K.metal);
    for (const b of [-1, 1]) for (const a of [-1, 1]) { const X = x + a * .28, Z = z + b * CHAIR; if (!i && a < 0 && b > 0) continue; S.lathe([[.15, SEAT - .05], [.155, SEAT - .02], [.13, SEAT], [.001, SEAT]], 9, i ? X : b > 0 ? x : X, 0, Z, 0x9c2f28, K.gloss); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.tube([[(i ? X : b > 0 ? x : X) + p * .14, 0, Z + q * .14], [(i ? X : b > 0 ? x : X) + p * .09, SEAT - .04, Z + q * .09]], .011, 3, STEEL, K.metal); }
    // spoon box, tissue, sauces
    S.when(OPEN); S.box(x + TABLE[0] / 2 - .14, TOP, z, .11, .06, .26, 0x6a4326, K.slats).box(x + TABLE[0] / 2 - .13, TOP + .06, z + .05, .1, .06, .12, 0xe9e9e4); for (const [q, c] of [[-.1, 0xa8231c], [-.17, 0x4a2a1c]]) S.lathe([[.026, 0], [.026, .09], [.01, .12]], 7, x + TABLE[0] / 2 - .27, TOP, z + q, c, K.gloss); if (i === 1 || i === 2) for (const e of i === 1 ? [-1, 1] : [-1]) dishes(S, x + (i === 1 ? -e * .1 : 0) - .04, TOP, z + e * .19, 1); S.when(0);
  });
}
/** an earthen bowl of soup with rice, kimchi, salted shrimp, green chillies. left: how full */
function dishes(S, x, y, z, left) {
  const r = .088; S.lathe([[r * .62, 0], [r * .95, .03], [r, .075], [r * 1.04, .08], [r * .93, .08], [r * .86, .045]], 14, x, y + .012, z, 0x2a211c, K.gloss); S.disc(x, y + .006, z, .11, 12, 0x4a3524, K.slats); const h = y + .05 + left * .028; S.disc(x, h, z, r * (.88 + left * .06), 14, 0xcdbb9a, K.wet);
  const n = Math.round(left * 7); for (let i = 0; i < n; i++) { const a = i * 2.4, q = .018 + (i % 3) * .018; i % 3 ? S.egg(x + cos(a) * q, h + .002, z + sin(a) * q, .02, .007, .017, 3, 6, [0xb98a72, 0xd9b49a, 0x8a5f50][i % 3], K.wet) : S.lathe([[.001, 0], [.016, 0], [.016, .01], [.001, .0105]], 8, x + cos(a) * q, h - .002, z + sin(a) * q, 0x3b2420, K.wet); } for (let i = 0; i < n * 2; i++) { const a = i * 1.9, q = .012 + (i % 5) * .011; S.quad([x + cos(a) * q, h + .009, z + sin(a) * q], [x + cos(a) * q + .007, h + .009, z + sin(a) * q], [x + cos(a) * q + .007, h + .009, z + sin(a) * q - .005], [x + cos(a) * q, h + .009, z + sin(a) * q - .005], i % 2 ? 0x5d9a3c : 0xc9dcae); }
  const small = (X, Z, c, k) => { S.lathe([[.03, 0], [.05, .018], [.052, .02], [.044, .016], [.001, .01]], 11, X, y, Z, 0xf1efe8, K.gloss); for (let i = 0; i < k; i++) S.egg(X + cos(i * 2.2) * .018, y + .018 + (i % 2) * .008, Z + sin(i * 2.2) * .018, .017, .009, .013, 3, 6, c[i % c.length], K.wet); }; const e = z > 0 ? 1 : 1; void e;
  small(x - .19, z - .06, [0xb5321e, 0xd06a3a, 0xe0a070], 6); small(x + .18, z - .07, [0xd9a59a, 0xcf8f86], 4); small(x - .18, z + .07, [0x4f7f36, 0x3f6b2c], 4); S.lathe([[.035, 0], [.05, .03], [.052, .055], [.047, .055], [.001, .045]], 11, x + .18, y, z + .06, STEEL, K.brush); if (left > .5) S.egg(x + .18, y + .05, z + .06, .043, .022, .043, 4, 8, 0xf4f1e8, K.matte, 0xf4f1e8, true);
}
export function meals(kit, S, origin, y, open) {
  const chop = chopsticks({ shape: () => null, along() {}, put() {} }), spot = place(MINE.x, MINE.z), bowl = place(MINE.x - .02, TABLES[0][1] + .15), G = kit.G; let chair = null, food = null, busy = false, dead = false;
  const L = place(MINE.x, TABLES[0][1]), reach = 2.4;
  async function order(cook) {
    if (busy || chair) return;
    const here = visitor(kit), valid = () => !dead && here() && kit.onFoot() && open(kit.hour()) && hypot(L[0] - G().st.pos.x, L[1] - G().st.pos.z) < reach;
    if (!valid()) return; busy = true;
    try {
      if (!await kit.pay(PRICE, valid)) { if (valid()) kit.say('돈이 모자라요. 국밥 한 그릇은 9,000원이에요'); return; }
      cue('card_pay', .4); food = { t: 0, left: BITES, wait: 0 };
      chair = takeSeat({ x: spot[0], y: y(), z: spot[1], yaw: MINE.yaw, h: SEAT, table: TOP }, { up: () => { chop.reset(); chair = food = null; }, ready: () => { G().st.camYaw = MINE.yaw + PI; } });
      if (!chair) { food = null; await kit.reward(0, PRICE); return; } // somebody pushed in between: the money comes back
      cook?.('뜨거우니까 천천히 들어요. 부추랑 새우젓은 앞에 있어요');
    } finally { busy = false; }
  }
  return {
    get chair() { return chair; }, get food() { return food; }, order,
    near(x, z, out, h, cook) {
      if (chair || busy) return;
      const d = hypot(L[0] - x, L[1] - z);
      if (d >= reach) return;
      const at = { s: MINE, x: L[0], z: L[1], d, r: reach };
      if (!open(h)) return marketHours(kit, out, at, '순대국밥은 매일 09:00~22:30에 드실 수 있어요.');
      out.push({ ...at, kind: 'visit', low: -1, icon: '🍲', label: kit.L('순대국밥 먹기 (9,000원)'), run: () => order(cook) });
    },
    /** true: something was written behind the goods */
    step(dt) {
      if (!chair || !food) return false; const job = chair.job, Y = y() + TOP; if (chair.on) { food.t += dt;
        if (food.t > 2.2) { chop.step(dt, job, [bowl[0], Y + .15, bowl[1]]); if (food.left && !chop.busy && (food.wait -= dt) < 0) { food.wait = .5; chop.bite([bowl[0], Y + .06, bowl[1]], null, null, () => { food && food.left--; cue('kiosk_tap', .04, undefined, undefined, { rate: .8 }); if (food && !food.left) { kit.reward(20); kit.say('속이 뜨끈해졌어요. 움직이면 일어나요'); } }); } } }
      S.at(ROOM.x, y(), ROOM.z, ROOM.yaw).when(0); const served = food.t > 1.2; if (served) { dishes(S, MINE.x - .02, TOP, TABLES[0][1] + .15, max(.05, food.left / BITES)); if (food.left) S.card(MINE.x - .02, TOP + .1, TABLES[0][1] + .15, .34, .44, K.steam, 0); }
      const a = job.arg; if (served && a.grip && a.axis && job.do) { const g = toWorld(a.grip), d = toWorld(a.axis, true); if (g) { const l = hypot(...d) || 1, at = k => [g[0] + d[0] / l * k, g[1] + d[1] / l * k, g[2] + d[2] / l * k], b = at(.125); S.at(0, 0, 0); S.tube([at(-.08), at(.03), at(.1)], [.0045, .003, .003], 5, STEEL, K.brush); S.egg(b[0], b[1], b[2], .02, .006, .027, 4, 9, STEEL, K.brush); if (chop.busy && a.lift > 0 && food.left) S.egg(b[0], b[1] + .004, b[2], .015, .006, .02, 3, 7, 0xcdbb9a, K.wet); } }
      return true;
    },
    dispose() { dead = true; chair?.end(); chair = food = null; },
  };
  void origin; void min;
}

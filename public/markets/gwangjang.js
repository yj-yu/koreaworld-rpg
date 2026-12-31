// Gwangjang Market round the food lane of ../visit/gwangjang.js: the gates, goods and boards in front of the shops, raw beef counters in the east lane,
// covers over the stalls at night, a merchant at every stand and guests at the counters. Where things stand, hours, prices: gwangjang-plan.js. Shapes: gwangjang-kit.js.
// To do: look at what a merchant shows and buy it, sit down at a raw beef counter and eat with chopsticks, queue for a twisted doughnut and eat it while walking.
//   One mesh, one more for the letters of the signs (gwangjang-signs.js, kit/signs.js), a second small one only while something is in the hand. The merchants belong to the street crowd (merchants.js).
import { visitor } from '../lib/visitor.js';
import { gameWeekday } from '../lib/game-day.js';
import { takeSeat, hand, chopsticks, solids, block, nightOf, smooth, cue, won } from '../visit/market-table.js';
import { BAYS, CARTS, BEEF, TRADES, FOOD, YUKHOE, DONUT, GATES, gateFrame, HALLS, stateOf, showing, out, front, chance, strips, stroll, roofs, filled } from './gwangjang-plan.js';
import { kit, paint, field, place } from './gwangjang-kit.js';
import { written } from './gwangjang-signs.js';
import { merchants, join, hash } from './merchants.js';

const { sin, cos, PI, hypot, max, min, abs, floor } = Math;
const TOP = .76, HB = .43, ZS = .98, ZP = .36, SEATS = [-1.55, -.75, .05, .85, 1.65], MINE = 2; // the counters for raw beef: seats along them, the middle one is free for the player
const STROLL = 180; // people walking up and down in the two lanes at the busiest (추정)
const LINE = 'market-gwangjang-lanes', DOUGH = BAYS.findIndex(b => b[4] === 'donut' && abs(b[0] - 1979) < .1); // the stand with the queue, near the north gate

/** what one must walk round: goods of the open bays, pots, counters, posts of the gates. state as stateOf() */
export function footprints(state, y, gates) {
  const list = [], box = (f, x0, x1, z0, z1, h) => { const p = out(f, 0, 0), top = y(p[0], p[1]) + h; list.push(block([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => out(f, a, b)), top)); };
  for (const b of BAYS) if (state === 2 || state === 1 && FOOD.has(b[4])) { const f = front(b); if (f.deep) box(b, f.x0, f.x1, 0, f.deep, 1); }
  for (const c of CARTS) { box(c, -1.95, 1.95, -.76, .76, .8); for (const e of [-1, 1]) box(c, -1.65, 1.65, e * 1.03 - .13, e * 1.03 + .13, .435); }
  for (const b of BEEF) { box(b, -2.2, 2.2, -.5, .5, TOP); for (const e of [-1, 1]) box(b, -2.1, 2.1, e - .16, e + .16, HB); }
  for (const g of gates) for (const e of [-1, 1]) box(g.at, e * g.wide / 2 - .24, e * g.wide / 2 + .24, -.3, .44, 6);
  return list;
}
/** true where somebody can stroll: nothing of the list within .4 m */
export const walkable = list => (x, z) => !list.some(({ pts: p, x0, x1, z0, z1 }) => { if (x < x0 - .4 || x > x1 + .4 || z < z0 - .4 || z > z1 + .4) return false; let inside = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) { const ax = p[j], az = p[j + 1], dx = p[i] - ax, dz = p[i + 1] - az, u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (hypot(ax + dx * u - x, az + dz * u - z) < .4) return true; if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside; } return inside; });
/** who works in the market in this state (rows for merchants.js) */
export function staff(state, y) {
  const list = [], put = (id, f, a, b, yaw, trade, more) => { const [x, z] = out(f, a, b); list.push({ id, x, z, y: y(x, z), yaw, trade, ...more }); };
  BAYS.forEach((b, i) => { if (front(b).staffed && (state === 2 || state === 1 && FOOD.has(b[4]))) put('b' + i, b, front(b).man, .42, b[2], TRADES[b[4]].work); });
  if (state) CARTS.forEach((c, i) => { put('c' + i, c, chance(i, 8) * 1.6 - .9, 0, c[2] + (chance(i, 2) < .5 ? PI : 0), 'food', { sex: chance(i, 4) < .85 ? '여자' : '남자', age: 48 + floor(chance(i, 5) * 24), work: ['prep', 'prep', 'serve', 'call'] }); });
  if (state) BEEF.forEach((b, i) => put('y' + i, b, 2.62, 0, b[2] - PI / 2, 'meat', { work: ['prep', 'prep', 'wipe', 'serve'] }));
  return list;
}
/** how many seats of a stall are taken: most of them where the lanes meet (추정) */
const full = c => HALLS.some(([at]) => hypot(c[0] - at[0], c[1] - at[1]) < 22) ? .8 : .5;
/** guests at the counters and the queue for doughnuts (outdoorVisitors, npc/npc.js). Ages, sexes and how many are estimates */
export function guests(state, y) {
  if (!state) return []; const list = [], put = (id, f, a, b, yaw, h, more) => { const [x, z] = out(f, a, b), q = hash(id); list.push({ id, uid: id, x, z, floor: y(x, z), y: -1e4, yaw, age: 20 + q % 48, sex: (q >>> 8) % 2 ? '여자' : '남자', p: (q % 100) / 100, mode: h ? 'sit' : 'stand', ...(h && { seatHeight: h, tableYaw: yaw, spoon: { weight: 0 } }), ...more }); };
  BEEF.forEach((b, i) => { for (const e of [1, -1]) SEATS.forEach((a, k) => { if (!(e > 0 && k === MINE) && chance(i * 7 + k, e + 3) < .6) put(`gj-y${i}-${e}-${k}`, b, a, e * ZS, b[2] + (e > 0 ? PI : 0), HB); }); });
  CARTS.forEach((c, i) => { for (const e of [1, -1]) for (const a of [-1.2, -.4, .45, 1.2]) if (chance(i * 3 + a, e) < full(c)) put(`gj-c${i}-${e}-${a}`, c, a, e * 1.03, c[2] + (e > 0 ? PI : 0), .437); });
  const d = BAYS[DOUGH]; for (let k = 0; k < 5; k++) put('gj-q' + k, d, .25 - k * .72, k ? 1.5 + chance(k, 2) * .16 : 1.32, k ? d[2] + PI / 2 + (chance(k, 3) - .5) * .5 : d[2] + PI, 0);
  return list;
}

export async function create(K) {
  const { THREE, L, G } = K, U = { n: { value: 0 }, d: { value: 1 }, o: { value: 1 } }, low = !!G.env?.isLow || (globalThis.matchMedia?.('(pointer: coarse)').matches ?? false), men = merchants(K, { prefix: 'gj', most: low ? 6 : 10 });
  let dead = false, mesh = null, keepOff = null, mat = null, state = -1, unblock = null, people = [], slow = 0, lit = false, signs = null, seat = null, meal = null, snack = null, busy = false, H = null, chop = null, S = null, looked = null;
  const y = (x, z) => K.ground(x, z), coll = () => G().streamer?.collider, P = () => G().st.pos;
  const gates = GATES.map(gateFrame), spot = new THREE.Vector3(), clear = (x, z) => { const h = y(x, z), c = coll(); if (!Number.isFinite(h) || !c?.push) return Number.isFinite(h); spot.set(x, h + .2, z); c.push(spot, .3, h); return hypot(spot.x - x, spot.z - z) < .03; }; let pick = 0, paths = [];
  const strollers = Array.from({ length: STROLL }, (_, i) => { const id = 'gj-w' + i, q = hash(id); return { id, uid: id, x: 0, z: 0, y: -1e4, floor: 0, yaw: 0, age: 19 + q % 52, sex: (q >>> 8) % 100 < 56 ? '여자' : '남자', p: (q % 100) / 100, mode: 'walk' }; });

  // the ground is only roughly known until the tiles under the lanes are in: wait for them, or gates and stalls sink or float
  const settled = async () => { const T = () => G()?.streamer, ks = new Set([...BAYS, ...CARTS, ...BEEF, ...gates.map(g => g.at)].map(b => floor(b[0] / 500) + ' ' + floor(b[1] / 500)));
    while (!dead && !K.signal.aborted && T()?.isChunkLoaded && ![...ks].every(k => T().isChunkLoaded(...k.split(' ').map(Number)))) await new Promise(r => setTimeout(r, 250)); };

  async function make() {
    const shapes = await kit(new URL(K.assetUrl?.('models/markets/gwangjang') ?? 'models/markets/gwangjang', document.baseURI).href, K.signal); if (dead || K.signal.aborted) return shapes.image.close();
    const F = await import('./floor.js').catch(() => null); if (dead || K.signal.aborted) return shapes.image.close(); // the shared floor.js keeps signs, motorbikes and boards of the game off our ground
    await settled(); if (dead || K.signal.aborted) return shapes.image.close();
    mat = paint(THREE, shapes.image, U); const m = field(THREE, shapes, place(shapes, y, !!F?.holdFloor), mat); if (!Number.isFinite(m.position.x + m.position.y + m.position.z)) { m.geometry.dispose(); mat.dispose(); return; }
    const room = walkable(footprints(2, y, gates)); paths = strips((x, z) => room(x, z) && clear(x, z)); mesh = K.show(m); const Q = await import('./kit/signs.js').catch(() => null); if (dead || K.signal.aborted) return; signs = Q?.boards(K, written(y, F?.holdFloor ? undefined : i => BAYS[i][5])); keepOff = F?.holdFloor?.(K.scene, filled); slow = 0;
  }
  const now = () => stateOf(K.hour(), G().weekday ?? gameWeekday());
  function turn(to) {
    state = to; mesh.userData.state(to); U.o.value = to ? 1 : .05; unblock?.(); unblock = solids(footprints(to, y, gates));
    men.set(staff(to, y)); const c = coll(); if (c) join(c, people, false); people = guests(to, y); looked = null;
  }
  // people who stroll through the lanes: the nearest ten walk (four on a phone), all by the clock everybody shares. They step aside for the player
  function walkers(dt) {
    const p = P(), t = Date.now() / 1e3; if ((pick -= dt) <= 0) {
      pick = .5; const c = coll(); if (!c) return; const n = !state || !paths.length ? 0 : state === 1 ? STROLL * .6 : STROLL, far = strollers.map((q, i) => { if (i >= n) return 1e9; const s = stroll(paths, i, t); return hypot(s.x - p.x, s.z - p.z) - (q.y > -1e3 ? 2 : 0); }), last = min(34, [...far].sort((a, b) => a - b)[(low ? 4 : 10) - 1] ?? 34), on = join(c, strollers, far.some(d => d < 34));
      strollers.forEach((q, i) => { q.near = on && far[i] <= last && far[i] < 34; if (!q.near) q.y = -1e4; });
    }
    strollers.forEach((q, i) => {
      if (!q.near) return; const s = stroll(paths, i, t), dx = s.x - p.x, dz = s.z - p.z, d = hypot(dx, dz) || 1, a = d < .9 ? (.9 - d) / d : 0, g = y(s.x, s.z); if (!Number.isFinite(g)) return; const fresh = q.y < -1e3;
      q.x = s.x + dx * a; q.z = s.z + dz * a; q.y = q.floor = g; q.mode = s.walk ? 'walk' : 'stand'; const turn = Math.atan2(sin(s.yaw - q.yaw), cos(s.yaw - q.yaw)); q.yaw = fresh ? s.yaw : q.yaw + turn * min(1, dt * 5);
    });
  }
  // guests near the player, the nearest eight (four on a phone)
  function seen() {
    const c = coll(), p = P(); if (!c) return; const far = people.map(q => hypot(q.x - p.x, q.z - p.z) - (q.y > -1e3 ? 1.5 : 0)), last = min(26, [...far].sort((a, b) => a - b)[low ? 3 : 7] ?? 26), on = join(c, people, far.some(d => d < 26));
    people.forEach((q, i) => { q.y = on && far[i] <= last && far[i] < 26 ? q.floor : -1e4; });
  }
  // light on the ground after dark: the tubes under every bay of the roof, the bulbs of the beef counters
  const rows = () => [...roofs().map(([x, z]) => [x, z, y(x, z) + 4.4, '', 0, 0, 0, 1, 6, .8, 1]), ...HALLS.flatMap(([[x, z]]) => [[-5, 0], [5, 0], [0, 5], [0, -5]].map(([a, b]) => [x + a, z + b, y(x, z) + 6.3, '', 0, 0, 0, 1, 7, .8, 1])), ...BEEF.map(([x, z]) => [x, z, y(x, z) + 2.4, '', 0, 0, 0, 1, 1.5, .8, 1])];
  function lamps(on) { const l = G()?.streetlights; if (!l || on === lit) return; lit = on; if (on) (l.areaFronts ||= new Map()).set(LINE, rows()); else l.areaFronts?.delete(LINE); }

  // ---- what is held or lies on the counter: plain colours, no picture
  function tools() {
    if (H) return; const dot = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dot.needsUpdate = true;
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, map: dot }); H = hand(K, plain, 3000); chop = chopsticks(H);
    const strips = (T, n, r, h) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt(i / n); T.box([0x8f1218, 0xa81c24, 0x7a0e14, 0xb52a2a][i % 4], sin(a) * q, h * (1 - q / r), cos(a) * q, .034, .007, .007, { ry: a * 1.7, rz: .3 * sin(i) }); } };
    S = {
      plate: H.shape(T => T.plate(0, 0, 0, .13, 0xf4f4f0)), beef: Array.from({ length: YUKHOE.bites }, (_, k) => H.shape(T => strips(T, 7 + k * 5, .035 + k * .009, .012 + k * .005))),
      side: H.shape(T => { for (let i = 0; i < 9; i++) T.box(0xf0ecc8, -.085 + (i % 3) * .008, .012 + floor(i / 3) * .006, -.03 + i % 3 * .012, .045, .005, .006, { ry: i * .2 }); T.ring(0xf2a81e, .085, .008, -.02, .018, .012, .014, 8).disc(0xf6b832, .085, .022, -.02, .013, 8).disc(0x4f7a30, .08, .012, .05, .02, 6); }),
      bit: H.shape(T => strips(T, 5, .012, .008)),
      dough: Array.from({ length: DONUT.bites }, (_, k) => H.shape(T => { for (let i = 0; i < 3; i++) { const v = -.075 + (k + i / 3) * .15 / DONUT.bites, a = (k * 3 + i) * .9; for (const e of [0, PI]) T.add(new THREE.SphereGeometry(.018, 6, 4), i & 1 ? 0xc07a30 : 0xd8964a, sin(a + e) * .012, v, cos(a + e) * .012); } })),
      paper: H.shape(T => T.box(0xf1ede2, 0, -.085, -.014, .07, .07, .004)),
    };
    plain.addEventListener('dispose', () => dot.dispose());
  }

  // ---- raw beef
  const at = (b, a, h, z) => { const [x, w] = out(b, a, z); return [x, y(b[0], b[1]) + h, w]; };
  function sit(i) {
    tools(); const b = BEEF[i], p = at(b, SEATS[MINE], 0, ZS), who = men.by('y' + i);
    const c = takeSeat({ x: p[0], y: p[1], z: p[2], yaw: b[2] + PI, h: HB, table: TOP }, {
      up: () => { if (meal?.left && meal.stage === 'eat') men.say(who, '남은 건 두고 가셔도 돼요. 조심히 가세요!'); seat = meal = null; chop.reset(); men.busy(who, null); },
      ready: () => { G().st.camYaw = b[2]; men.busy(who, 'serve'); men.say(who, '어서 오세요. 육회는 바로 무쳐 드려요.'); K.say('움직이면 일어나요'); },
    }); if (c) seat = { i, b, c, who };
  }
  async function order() {
    const chair = seat, current = visitor(K), valid = () => !dead && state > 0 && current() && seat === chair && chair?.c.on && G().st.seat === chair.c; if (busy || !valid()) return; busy = true;
    try {
      const paid = await K.pay(YUKHOE.won, valid); if (!valid()) return; if (!paid) { cue('switch', .2); return K.say('돈이 모자라요. {n}원이 필요해요', { n: won(YUKHOE.won) }); }
      cue('card_pay', .45); K.say('{name} {unit} {n}원을 냈어요', { name: L(YUKHOE.name), unit: L(YUKHOE.unit), n: won(YUKHOE.won) }); meal = { t: 0, stage: 'cook', left: YUKHOE.bites }; men.busy(chair.who, 'prep'); men.say(chair.who, '참기름에 무쳐서 금방 드릴게요!');
    } finally { busy = false; }
  }
  function bite() {
    const m = meal; if (!seat?.c.on || m?.stage !== 'eat' || chop.busy || !m.left) return; const p = at(seat.b, SEATS[MINE], TOP, ZP);
    chop.bite([p[0], p[1] + .03, p[2]], null, S.bit, () => { cue('switch', .1, undefined, undefined, { rate: 2 }); if (m.left) return; m.stage = 'done'; m.t = 0; const k = K.kept, first = !k.yukhoe; k.yukhoe = (k.yukhoe || 0) + 1; K.save(); K.reward(first ? 25 : 8); K.say('참기름 향이 고소하고 배가 시원해요'); if (seat) { men.busy(seat.who, null); men.say(seat.who, '맛있게 드셨어요? 또 오세요!'); } }); m.left--;
  }

  // ---- the doughnut, eaten on one's feet
  const arg = { p: [-.18, 1.13, .37], how: 'cup', k: 1 };
  const drop = () => { if (snack) { snack = null; G().hands?.carry(null); } };
  async function dough(i) {
    const current = visitor(K), who = men.by('b' + i), valid = () => !dead && state > 0 && current() && !snack; if (busy || !valid()) return; busy = true;
    try {
      const paid = await K.pay(DONUT.won, valid); if (!valid()) return; if (!paid) { cue('switch', .2); return K.say('돈이 모자라요. {n}원이 필요해요', { n: won(DONUT.won) }); }
      cue('card_pay', .45); tools(); men.busy(who, 'serve'); men.say(who, '방금 튀겨서 따끈해요. 설탕 묻혀 드렸어요!'); snack = { left: DONUT.bites, bite: -1, who, t: 0 }; G().hands?.carry('hold_at', { arg }); K.say('{name} {n}원을 냈어요', { name: L(DONUT.name), n: won(DONUT.won) });
    } finally { busy = false; }
  }
  function chew(dt) {
    if (G().st.mode !== 'walk') return drop(); let up = 0; const s = snack; if ((s.t += dt) > 4 && s.who) { men.busy(s.who, null); s.who = null; }
    if (s.bite >= 0) { const t = s.bite += dt; up = t < .5 ? t / .5 : t < .95 ? 1 : max(0, 1 - (t - .95) / .5); if (t > .7 && !s.got) { s.got = true; s.left--; } if (t > 1.45) { s.bite = -1; s.got = false; up = 0; if (!s.left) { const k = K.kept, first = !k.donut; k.donut = (k.donut || 0) + 1; K.save(); K.reward(first ? 15 : 5); K.say('겉은 바삭하고 속은 쫄깃해요. 설탕이 입가에 묻었어요'); return drop(); } } }
    up = smooth(up); arg.p[0] = -.18 + .13 * up; arg.p[1] = 1.13 + .33 * up; arg.p[2] = .37 - .09 * up;
    const st = G().st, c = cos(st.yaw), n = sin(st.yaw), x = st.pos.x + arg.p[0] * c + arg.p[2] * n, h = st.pos.y + arg.p[1] + .07, z = st.pos.z - arg.p[0] * n + arg.p[2] * c;
    for (let k = 0; k < s.left; k++) H.put(S.dough[k], x, h, z, st.yaw, .25 - .5 * up); H.put(S.paper, x, h, z, st.yaw, .25 - .5 * up);
  }

  // ---- buying from a merchant: first look and hear about it, then pay
  function look(i) { const b = BAYS[i], it = showing(b[4], i), who = men.by('b' + i); looked = { i, t: 20 }; men.busy(who, 'serve'); men.say(who, it[2], 5.5); cue('switch', .12); K.say('{name}, {n}원이에요. 한 번 더 누르면 사요', { name: L(it[0]), n: won(it[1]) }); }
  async function buy(i) {
    const it = showing(BAYS[i][4], i), who = men.by('b' + i), current = visitor(K), valid = () => !dead && state === 2 && current() && looked?.i === i; if (busy || !valid()) return; busy = true;
    try {
      const paid = await K.pay(it[1], valid); if (!valid()) return; if (!paid) { cue('switch', .2); return K.say('돈이 모자라요. {n}원이 필요해요', { n: won(it[1]) }); }
      cue('card_pay', .45); const k = K.kept; (k.bought ||= {})[it[0]] = (k.bought[it[0]] || 0) + 1; K.save(); if (k.bought[it[0]] === 1) K.reward(10); K.say('{name} {n}원에 샀어요', { name: L(it[0]), n: won(it[1]) }); men.say(who, '고맙습니다. 또 들러 주세요!'); looked = null; men.busy(who, null);
    } finally { busy = false; }
  }

  const offer = (list, key, x, z, d, r, low, icon, label, run) => list.push({ kind: 'visit', s: key, x, z, d, r, low, icon, label, run });
  const keys = BAYS.map(() => ({})), beefKeys = BEEF.map(() => ({})), mouth = {};
  await make();
  if (dead) return null;
  return {
    get state() { return { state, seat, meal, snack, looked, mesh, people, men: men.list }; }, sit, order, bite, dough, look, buy, chew: () => { if (snack?.bite < 0) snack.bite = 0; },
    near(x, z, list) {
      if (!mesh || dead || state < 0) return;
      if (seat) { if (!seat.c.on || busy) return; if (!meal || meal.stage === 'done' && meal.t > 1.2) offer(list, mouth, x, z, 0, 1, -1, '', L('{name} {unit} 주문 ({n}원)', { name: L(YUKHOE.name), unit: L(YUKHOE.unit), n: won(YUKHOE.won) }), order); else if (meal.stage === 'eat' && meal.left && !chop.busy) offer(list, mouth, x, z, 0, 1, -1, '', L('한 입 먹기'), bite); return; }
      if (!K.onFoot()) return;
      if (snack) { if (snack.bite < 0) offer(list, mouth, x, z, 0, 1, -1, '', L('한 입 먹기'), () => { if (snack?.bite < 0) snack.bite = 0; }); return; }
      if (!state) { const i = BEEF.findIndex(b => hypot(b[0] - x, b[1] - z) < 3); if (i >= 0) return offer(list, beefKeys[i], x, z, 1, 1.6, 0, '', L('먹자골목은 9시부터 23시까지'), () => K.say('지금은 자리를 덮어 두었어요. 아침 9시에 다시 열어요')); }
      if (state) BEEF.forEach((b, i) => { const p = out(b, SEATS[MINE], ZS + .3), d = hypot(p[0] - x, p[1] - z); if (d < 1.9) offer(list, beefKeys[i], b[0], b[1], d * .6, 1.6, -1, '', L('육회 자리에 앉기 ({n}원)', { n: won(YUKHOE.won) }), () => sit(i)); });
      let best = -1, B = 1.7; BAYS.forEach((b, i) => { if (abs(b[0] - x) > 5 || abs(b[1] - z) > 5) return; const p = out(b, front(b).man - .5, 1.15), d = hypot(p[0] - x, p[1] - z); if (d < B && front(b).staffed && (b[4] === 'donut' || TRADES[b[4]].sells.length)) { B = d; best = i; } });
      if (best < 0) return; const b = BAYS[best], food = FOOD.has(b[4]), say = (icon, label, run) => offer(list, keys[best], b[0], b[1], B * .7, 1.5, 0, icon, label, run);
      if (food ? !state : state < 2) say('', L(food ? '먹자골목은 9시부터 23시까지' : '상점은 9시부터 18시까지, 일요일 휴무'), () => K.say(food ? '지금은 자리를 덮어 두었어요. 아침 9시에 다시 열어요' : '상점은 셔터를 내렸어요. 먹거리는 밤 11시까지 해요'));
      else if (food) say('', L('{name} 사기 ({n}원)', { name: L(DONUT.name), n: won(DONUT.won) }), () => dough(best));
      else { const it = showing(b[4], best); if (looked?.i === best) say('', L('{name} 사기 ({n}원)', { name: L(it[0]), n: won(it[1]) }), () => buy(best)); else say('', L('{name} 구경하기', { name: L(it[0]) }), () => look(best)); }
    },
    step(dt) {
      if (dead || !mesh) return;
      if ((slow -= dt) <= 0) { slow = .5; const to = now(); if (to !== state) turn(to); { const n = nightOf(); U.n.value = state ? n : n * .12; U.d.value = 1 - n * .97; } lamps(state > 0 && U.n.value > .3); seen(); }
      walkers(dt); men.step(dt, state > 0); if (looked && (looked.t -= dt) <= 0) { men.busy(men.by('b' + looked.i), null); looked = null; }
      if (meal) { meal.t += dt; if (meal.stage === 'cook' && meal.t > 6) { meal.stage = 'eat'; cue('kiosk_tap', .2, undefined, undefined, { rate: .8 }); if (seat) men.busy(seat.who, 'serve'); } }
      if (!H || !seat?.c.on && !snack) { if (H?.triangles) { H.begin(0, 0, 0); H.end(); } return; }
      const p = P(); H.begin(p.x, p.y, p.z); if (snack) chew(dt);
      if (seat?.c.on) {
        const j = seat.c.job, m = meal, T = at(seat.b, SEATS[MINE], TOP, ZP);
        if (m && (m.stage === 'eat' || m.stage === 'done' && m.t < 1.2)) { chop.step(dt, j, [T[0], T[1] + .1, T[2]]); chop.draw(j); } else { j.do = 'table'; j.at = null; }
        if (m && (m.stage !== 'cook' || m.t > 5.2)) { const u = m.stage === 'cook' ? smooth((m.t - 5.2) / .8) : 1, q = at(seat.b, SEATS[MINE] + (1 - u) * .5, TOP + .12 * sin(PI * u), ZP * u); H.put(S.plate, ...q, seat.b[2]); if (m.stage !== 'done' || m.left) { if (m.left) H.put(S.beef[m.left - 1], q[0], q[1] + .012, q[2], seat.b[2]); } H.put(S.side, ...q, seat.b[2]); }
      }
      H.end();
    },
    dispose() { dead = true; signs?.dispose(); keepOff?.(); drop(); lamps(false); seat?.c.end(); unblock?.(); const c = coll(); if (c) { join(c, people, false); join(c, strollers, false); } men.clear(); mesh = null; },
  };
}

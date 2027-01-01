// The lunch box of Tongin Market in Seochon that is paid with old brass coins. At the desk of the customer centre 10,000 won become a string of
// 20 coins and a black tray; walk along the lane, lay coins down at the shops with the member plate, and have dishes put in the tray until the
// coins are gone; then sit at the tables and eat what you chose with chopsticks. Without coins (the desk closes at 15 or 16) a shop sells one
// dish for won, eaten standing.
//   The market itself, its shops, counters, desk and tables: ../markets/tongin.js. In reality people eat on the upper floor of the centre, and until
//   January 2027 the coins are sold in a shop across the lane while the hall is renovated (a visitor's notes); tables in the lane are a simplification.
//   Rules, hours and coins: market-food-core.js. One small mesh, a second one while something is in the hand.
import { visitor } from '../lib/visitor.js';
import { pause } from './pause.js';
import * as R from './market-food-core.js';
import { sheet, paint, builder, hand, takeSeat, chopsticks, crowd, solids, block, voices, route, chance, nightOf, smooth, cue, won, PIC, cellUv } from './market-table.js';
import { LINE } from '../markets/tongin-line.js';

const { sin, cos, PI, hypot, min, max, abs, floor } = Math;
// Places along the lane by their x: the shops of ../markets/tongin.js whose trade fits the dish. Desk and tables stand before the customer centre.
const HALF = 2.9, TOP = .86, AISLE = .75;          // reach of the counters from the middle, their height, how much farther out the tables stand
export const SHOPS = [[-709.2, 1, 'japchae'], [-721.1, -1, 'egg'], [-677.7, 1, 'tteok'], [-682.8, 1, 'jeon'], [-727, 1, 'chicken'], [-686.7, 1, 'pumpkin'], [-720.5, 1, 'mandu']];
const DESK = [-702, -1], TABLES = [[-705.6, -1], [-708.4, -1], [-711.2, -1]];
const PICOF = { tteok: PIC.tteok, chicken: PIC.chicken, jeon: PIC.jeon, japchae: PIC.japchae, egg: PIC.egg, pumpkin: PIC.pumpkin, mandu: PIC.mandu, rice: PIC.rice };
const SLOT = i => [(i % 3 - 1) * .098, i > 2 ? .052 : -.052];

export function create(K) {
  const { THREE, L } = K, G = K.G, lane = route([...LINE].reverse()), U = { t: { value: 0 }, n: { value: 0 }, sheet: { value: .34 } }, tex = sheet(K, []), mat = paint(K, tex, U), H = hand(K, mat), chop = chopsticks(H), folk = crowd(), talk = voices(L);
  let dead = false, mesh = null, unblock = null, slow = 0, open = null, near0 = 1e9, busy = false, seat = null, fly = null, plate = null, carrying = '';
  const along = x => { let a = 0, b = lane.length; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; lane.at(m).x < x ? a = m : b = m; } return a; }, at = ([x, side]) => ({ ...lane.at(along(x)), side });
  const shops = SHOPS.map(([s, side, id], i) => ({ ...at([s, side]), i, id, d: R.dish(id), key: {} })), desk = { ...at(DESK), key: {}, rice: {} }, tables = TABLES.map((t, i) => { const q = at(t), a = q.side > 0 ? q.yaw : q.yaw + PI; return { ...q, x: q.x + sin(a) * AISLE, z: q.z + cos(a) * AISLE, i, key: {} }; }), me = {};
  // own metres: x along the lane, z from its middle to the shop's side (s.side turns the frame)
  const face = s => s.side > 0 ? s.yaw : s.yaw + PI;
  const W = (s, x, y, z) => { const a = face(s), c = cos(a), n = sin(a); return [s.x + c * x + n * z, s.y + y, s.z - n * x + c * z]; };
  const own = (s, x, z) => { const a = x - s.x, b = z - s.z, f = face(s), c = cos(f), n = sin(f); return [c * a - n * b, n * a + c * b]; };
  const day = () => K.kst().toISOString().slice(0, 10), box = () => K.kept.box;
  { const b = K.kept.box; if (b && b.day !== day()) { b.food = []; b.day = day(); if (!b.coins) delete K.kept.box; } }
  const CZ = HALF - .95;          // middle of the counters

  function counter(T) {          // what lies on the desk: trays, coins, the rice pot, spoons. The desk itself belongs to the market's mesh
    T.at(desk.x, desk.y, desk.z, face(desk));
    for (let k = 0; k < 6; k++) T.box(k & 1 ? 0x1b1c1e : 0x232527, -.45, TOP + .01 + k * .022, CZ, .31, .02, .22); for (const [x, z] of [[-1.15, 0], [-1.05, .1], [-.95, -.05]]) T.ring(0xb98a35, x, TOP + .01, CZ + z, .03, .03, .07, 8).disc(0xd3a548, x, TOP + .08, CZ + z, .03, 8);
    T.ring(0xe9e6de, .95, TOP + .01, CZ, .21, .21, .20, 14).ring(0xb4b8bb, .95, TOP + .21, CZ, .215, .215, .02, 14).heap(PIC.rice, .95, TOP + .20, CZ, .2, .07, 10).steam(.95, TOP + .24, CZ, .35, .6).ring(0xc7cacc, .30, TOP + .01, CZ, .05, .05, .11, 8);
  }

  async function build() {
    for (const s of [...shops, desk, ...tables]) s.y = K.ground(s.x, s.z); if (![...shops, desk, ...tables].every(s => Number.isFinite(s.y))) return false;
    const T = builder(K); if (!await pause(K.signal, 6)) return false; counter(T);
    for (const s of shops) if (s.id === 'tteok' || s.id === 'mandu') { T.at(s.x, s.y, s.z, face(s)); for (const x of [-.8, .8]) T.steam(x, TOP + .12, CZ + .1, .7, .9); }
    if (!await pause(K.signal, 6) || dead) return dead; mesh = K.show(T.finish('visit-tongin', mat, 0));
    const wall = (s, w, z0, z1, h) => block([[-w, z0], [w, z0], [w, z1], [-w, z1]].map(([x, z]) => { const p = W(s, x, 0, z); return [p[0], p[2]]; }), s.y + h);
    unblock = solids([wall(desk, 1.55, CZ - .34, CZ + .34, 1), ...tables.map(t => wall(t, .95, 1.0, 1.64, .75))]);
    const who = (id, s, x, z, turn, o) => { const p = W(s, x, 0, z); return { id: 'tongin-' + id, x: p[0], y: s.y, z: p[2], yaw: face(s) + turn, ...o }; };
    folk.set([...shops.map(s => who('shop' + s.i, s, -.1, HALF - .07, PI, { age: 48 + s.i * 5 % 22, sex: s.i % 4 === 3 ? '남자' : '여자', task: 'prep', duty: 'cook', col: [0xb3202a, 0x23407a, 0x2f6b3c, 0xa8322a][s.i % 4] })), who('desk', desk, 0, HALF - .32, PI, { age: 57, sex: '여자', task: 'till', duty: 1 }),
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
    b.food.forEach((f, i) => {
      const left = f.left - (seat?.lifted === i ? 1 : 0);
      if (!left || fly?.i === i) return;
      const [x, z] = SLOT(i); put(PORTION[f.id], x, .008, z, left > 1 ? 1 : .72);
    });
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
    talk.tell(s.who, ['두 냥, 고마워요!', '넉넉히 담았어요. 맛있게 드세요!', '엽전 받았어요. 따뜻할 때 드세요!'][d.coins === 2 ? 0 : 1 + (s.i || 0) % 2], 3.5); const n = b.coins; K.say(n >= R.cheapest && b.food.length < R.SLOTS ? '{name} {k}냥. 남은 엽전 {n}냥' : '{name} {k}냥. 이제 고객만족센터 앞 자리에서 드세요', { name: L(d.name), k: d.coins, n });
  });
  const snack = s => one(async () => {
    const cost = s.d.coins * R.COIN, current = visitor(K); let ok = false; await reach(s, .35, TOP + .03, CZ - .22, { touch: () => { ok = true; } });
    if (!ok || !current()) return;
    if (!await K.pay(cost, current)) { if (current()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(cost) }); return; }
    cue('card_pay', .4); plate = { id: s.id, left: 3, current }; K.say('{name} 한 접시 {n}원', { name: L(s.d.name), n: won(cost) }); talk.tell(s.who, '이쑤시개로 콕 찍어 드세요!', 3);
  });
  const nibble = one(async () => {
    const p = plate;
    if (!p || !p.current()) return;
    G().hands?.carry(null); carrying = 'x'; G().hands?.react('snack', { seconds: 2.9, side: 'R' });
    if (!await pause(K.signal, 1500) || !p.current() || plate !== p) return;
    cue('switch', .1, undefined, undefined, { rate: 2.2 }); p.left--;
    if (!await pause(K.signal, 1300) || !p.current() || plate !== p) return;
    if (!p.left) { plate = null; K.fun(); K.reward(8); K.say('따끈하게 잘 먹었어요'); }
  });
  function sit(t) {
    const p = W(t, 0, 0, .72), c = takeSeat({ x: p[0], y: t.y, z: p[2], yaw: face(t), h: .45, table: .742 }, { up: () => { seat = null; chop.reset(); const b = box(); if (b && b.food.length && !b.food.some(f => f.left)) { if (b.coins) b.food = []; else delete K.kept.box; K.save(); } }, ready: () => { G().st.camYaw = face(t) + PI; cue('kiosk_tap', .2, undefined, undefined, { rate: .7 }); } }); if (c) { G().hands?.carry(null); carrying = ''; seat = { t, c }; }
  }
  function bite() {
    const b = box(), i = b?.food.findIndex(f => f.left > 0) ?? -1, chair = seat;
    if (i < 0 || chop.busy || !chair?.c.on) return;
    // The chopsticks hold a portion in transit. Save consumption only on contact.
    const current = visitor(K);
    chair.lifted = i;
    const p = onTable(chair.t), [x, z] = SLOT(i), a = face(chair.t), c = cos(a), n = sin(a); const id = b.food[i].id;
    chop.bite([p[0] + c * x + n * z, p[1] + .035, p[2] - n * x + c * z], null, BIT[id], () => {
      chair.lifted = null;
      if (seat !== chair || !chair.c.on || G().st.seat !== chair.c || !current() || box() !== b) return;
      cue('switch', .1, undefined, undefined, { rate: 2.2 });
      const portion = R.bite(b);
      if (!portion?.last) { K.save(); return; }
      const k = K.kept, kinds = new Set(b.food.map(f => f.id)).size; k.boxes = (k.boxes || 0) + 1; k.kinds = max(k.kinds || 0, kinds); K.save(); K.fun(); K.reward(20 + kinds * 5);
      K.say(R.refund(b) ? '내가 고른 반찬 {k}가지로 든든해요. 남은 엽전은 엽전 가게에서 바꿀 수 있어요' : '내가 고른 반찬 {k}가지로 든든하게 먹었어요', { k: kinds });
    });
  }

  function draw(dt) {
    const P = G().st.pos, b = box(); H.begin(P.x, P.y, P.z); if (fly && (fly.t += dt) > .7) { fly = null; cue('switch', .12, undefined, undefined, { rate: 1.4 }); }
    if (seat) { const t = seat.t, a = face(t), p = onTable(t), jb = seat.c.job; if (b) drawBox(b, p, a); if (seat.c.on) { if (b?.food.some(f => f.left) || chop.busy) { chop.step(dt, jb, [p[0], p[1] + .12, p[2]]); chop.draw(jb); } else { jb.do = 'table'; jb.at = null; } } }
    else if (carrying === 'box' && b) { const h = holding(); drawBox(b, h, h[3] + PI); } else if (plate && carrying) { const h = holding(); H.put(DISH, h[0], h[1], h[2], h[3]); if (plate.left > 0) H.put(PORTION[plate.id], h[0], h[1] + .008, h[2], h[3], 0, 0, .8 + plate.left * .22); }
    H.end();
  }

  build().catch(e => console.warn('[tongin]', e));
  const why = { day: '엽전 가게는 월요일과 셋째 일요일에 쉬어요', early: '엽전은 11시부터 바꿔 줘요', late: '엽전은 평일 15시, 주말 16시까지 바꿔 줘요' };
  const api = {
    destination() {
      if (dead || !mesh || busy) return null;
      const p = G().st.pos, b = box();
      if (seat || plate) {
        const out = []; api.near(p.x, p.z, out);
        return out.length ? { x: p.x, z: p.z, r: 1, label: out[0].label } : null;
      }
      const aim = (s, a, c, label) => {
        const [x, , z] = W(s, a, 0, c);
        return { x, z, r: 1, label };
      };
      const counter = label => aim(desk, -.75, CZ - .72, label);
      const h = K.hour(), shut = R.coinDesk(K.kst(), h);
      if (b?.food.some(f => f.left)) return aim(tables[0], 0, .4, L('앉아서 도시락 먹기'));
      if (b && R.refund(b)) return counter(L('남은 엽전 {k}냥 돌려주기', { k: b.coins }));
      if (!shut && (!b || b.coins < R.cheapest && b.food.length < R.SLOTS)) {
        return counter(L(b ? '엽전 스무 냥 더 바꾸기 10,000원' : '엽전 도시락: 10,000원을 스무 냥으로'));
      }
      // The lunch box counter closes before the stalls. Cash snacks are still available.
      if (R.stallOpen(h)) {
        const coins = b && (b.coins || b.food.length);
        let best, distance = Infinity;
        for (const s of shops) {
          if (coins && (b.coins < s.d.coins || b.food.length >= R.SLOTS)) continue;
          const d = hypot(p.x - s.x, p.z - s.z);
          if (d < distance) { distance = d; best = s; }
        }
        if (best) {
          const d = best.d, name = L(d.name);
          return aim(best, coins ? .1 : .35, CZ - .72, coins ? L('{name} {k}냥 담기', { name, k: d.coins }) : L('{name} 한 접시 {n}원', { name, n: won(d.coins * R.COIN) }));
        }
      }
      return shut ? counter(L('엽전 가게는 닫혀 있어요')) : null;
    },
    get shops() { return shops; }, desk, tables, get mesh() { return mesh; }, hand: H, get state() { return { seat, box: box(), plate, busy, fly }; }, W, change, back, choose, sit, bite, snack,
    near(x, z, out) {
      if (!mesh || dead || busy) return; const b = box(), add = (s, d, r, icon, label, run) => out.push({ kind: 'visit', s, x, z, d: max(0, d), r, low: -1, icon, label, run });
      if (seat) { if (seat.c.on && !chop.busy && b?.food.some(f => f.left)) add(me, 0, 1, '🥢', L('{name} 한 입', { name: L(R.dish(b.food.find(f => f.left).id).name) }), bite); return; }
      if (near0 > 14 || !K.onFoot()) return; if (plate) { add(me, 0, 1, '😋', L('한 입 먹기'), nibble); return; }
      { const [a, c] = own(desk, x, z); if (abs(a) < 1.9 && c > -HALF && c < CZ) { const d = hypot(a + .75, c - CZ + .72) * .6, shut = R.coinDesk(K.kst(), K.hour()); if (b && b.coins >= 2 && !shut && a > .2) add(desk.rice, hypot(a - .9, c - CZ + .72) * .6, 1.4, '🍚', L('밥 담기 2냥'), choose(desk, 'rice', .85)); else if (b && R.refund(b)) add(desk.key, d, 1.5, '🪙', L('남은 엽전 {k}냥 돌려주기', { k: b.coins }), back); else if (shut) add(desk.key, d, 1.5, '🪙', L('엽전 가게는 닫혀 있어요'), () => K.say(why[shut])); else if (!b || b.coins < 6 && b.food.length < R.SLOTS) add(desk.key, d, 1.5, '🪙', L(b ? '엽전 스무 냥 더 바꾸기 10,000원' : '엽전 도시락: 10,000원을 스무 냥으로'), change); } }
      if (open) for (const s of shops) { const [a, c] = own(s, x, z); if (abs(a) > 1.9 || c < -HALF || c > CZ) continue; const d = hypot(a, c - CZ + .72) * .6; if (b && (b.coins || b.food.length)) add(s.key, d, 1.5, '🪙', L('{name} {k}냥 담기', { name: L(s.d.name), k: s.d.coins }), choose(s, s.id, .1)); else add(s.key, d, 1.5, '🍢', L('{name} 한 접시 {n}원', { name: L(s.d.name), n: won(s.d.coins * R.COIN) }), snack(s)); }
      for (const t of tables) { if (t.i === 1 && open) continue; const [a, c] = own(t, x, z); if (abs(a) < 1.6 && c < 1 && c > -HALF) add(t.key, hypot(a, c - .4) * .6, 1.3, '🪑', L(b?.food.some(f => f.left) ? '앉아서 도시락 먹기' : '앉기'), () => sit(t)); }
    },
    step(dt) {
      if (dead || !mesh) return; U.t.value = (U.t.value + dt) % 1000; talk.step(dt); const P = G().st.pos;
      if ((slow -= dt) <= 0) { slow = .5; near0 = min(...[...shops, desk, ...tables].map(s => hypot(s.x - P.x, s.z - P.z))); mesh.visible = near0 < 200; const on = R.stallOpen(K.hour()); if (on !== open) { open = on; mesh.geometry.setDrawRange(0, on ? Infinity : 0); } const n = nightOf(); U.n.value = on ? n : n * .35 - .15; folk.step(on && near0 < 45); const d = desk.who; if (d) d.away = !!R.coinDesk(K.kst(), K.hour()); }
      if (plate && !plate.current()) plate = null;
      carry(); if (seat || carrying || fly) draw(dt); else if (H.triangles) { H.begin(0, 0, 0); H.end(); }
    },
    dispose() { dead = true; seat?.c.end(); if (carrying) G().hands?.carry(null); unblock?.(); folk.clear(); talk.clear(); K.clear(); tex.dispose(); },
  };
  return api;
}

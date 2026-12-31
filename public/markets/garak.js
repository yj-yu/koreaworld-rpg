// Garak Market (가락시장) and Garak Mall (가락몰): what fills the halls that structs/garak-halls.js opens. Goods, forklifts, merchants, the night auction, buying.
//   Loaded on approach (visit/index.js) and given back on leaving. Goods and vehicles are one instanced draw (garak-goods.js), the merchants are guests of the street
//   crowd (merchants.js). Where things stand: garak-lay.js. Auction rules: garak-auction.js. The market never closes, but its parts have their hours.
import { visitor } from '../lib/visitor.js';
import { toWorld, toLocal, yard, SOUTH, HALL, SITE } from '../structs/garak-plan.js';
import { pictures, heap, stock, L as PIC } from './garak-goods.js';
import { laying, DRIVES, SALE } from './garak-lay.js';
import { kit, ink, build } from './garak-kit.js';
import { fresh } from './garak-fresh.js';
import { dress } from './garak-dress.js';
import { forklift, FORK, WORDS } from './garak-models.js';
import { quaySide, DOCK_WORDS } from './garak-dock.js';
import { southRow, hallSigns, LETTERS, ROW_WORDS, HALL_WORDS, MALL_WORDS } from './garak-signs.js';
import { lotAt, nextSale, saleAt, score, LOT } from './garak-auction.js';
import { merchants } from './merchants.js';
import { holdFloor, strip } from './floor.js';
import { ROW, HOUSES } from '../structs/garak-row.js';
import { nightOf } from '../visit/market-table.js';
const { hypot, min, max, abs, floor, PI } = Math, won = n => n.toLocaleString('ko-KR'), cue = (n, g, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o);
const within = (h, [a, b]) => a <= b ? h >= a && h < b || b === 24 && a === 0 : h >= a || h < b;

/** works a generator off a few milliseconds at a time, so that no frame waits for the market */
async function slices(g, signal) { for (;;) { const t = performance.now(); let r; do { r = g.next(); if (r.done) return r.value; } while (performance.now() - t < 4); await new Promise(f => setTimeout(f, 8)); if (signal?.aborted) return null; } }

const distance = (q, x, z) => {
  const [s, t] = toLocal(x, z);
  return hypot(max(0, abs(s - q.s) - q.w + .4), t - q.t);
};

// One seller changes the offer as soon as a purchase succeeds. A quick
// second press should never pick up a different bag at a different price.
export function counterSales(K, men, info, active) {
  const { L } = K;
  let busy = false;
  return async (q, turn = q.turn) => {
    const current = visitor(K);
    const valid = () => {
      if (!active() || !current()) return false;
      const p = K.G().st.pos;
      return q.turn === turn && K.onFoot() &&
        within(K.hour(), info.get(q.id).hours) && distance(q, p.x, p.z) <= 1.7;
    };
    if (busy || performance.now() < (q.readyAt ?? 0) || !valid()) return;
    const [name, price] = SALE[q.line][q.turn % SALE[q.line].length], who = men.by(q.id);
    busy = true;
    try {
      if (!await K.pay(price, valid)) { if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(price) }); return; }
      q.readyAt = performance.now() + 650;
      cue('card_pay', .4); men.busy(who, 'serve'); setTimeout(() => men.busy(who, null), 4000); men.say(who, ['고맙습니다, 또 오세요!', '좋은 걸로 골라 담았어요!', '덤도 조금 넣었어요!'][q.turn % 3]);
      const k = K.kept, first = !k.bag; k.bag ||= {}; k.bag[name] = (k.bag[name] || 0) + 1; K.save(); K.say('{s} 샀어요', { s: L(name) }); if (first) void K.reward(20); q.turn++;
    } finally { busy = false; }
  };
}

export async function create(K) {
  const { L } = K, G = K.G, H = heap(yard, toWorld, SOUTH), plan = await slices(laying(H), K.signal), art = plan && await slices(pictures(K.THREE), K.signal); if (!art) return null;
  const origin = [11903, 18, 8065], P = () => G().st.pos; let dead = false;
  DRIVES.forEach((_, i) => { H.at(0, 0, 0, 0, i); if (i !== 1) { H.box(0xb98f5c, 0, .13, 1.44, 1.1, .15, 1.1, { side: PIC.pallet, top: PIC.slats, m: 1.1, mh: .15 }); for (let j = 0; j < 4; j++) for (const a of [-1, 1]) for (const b of [-1, 1]) H.box(i ? 0xe9d9c0 : 0xffffff, a * .265, .28 + j * .3, 1.44 + b * .265, .52, .295, .52, { side: i ? PIC.carton : PIC.lettuce, top: PIC.tape, m: .52, mh: .295, turn: (j * 7 + a + b * 2) % 5 * .012 }); } });
  const goods = stock(K, H.list, art.map, origin, DRIVES.length); K.show(goods.mesh); K.show(goods.bags);
  // ---- what is no box: canvas, glass, pipes, vehicles, words (garak-kit.js)
  const words = await slices(ink(K.THREE, [...WORDS, ...LETTERS([...ROW_WORDS, ...HALL_WORDS, ...MALL_WORDS, ...DOCK_WORDS])]), K.signal); if (!words) return null; FORK.ink = words; const D = kit(yard, toWorld, SOUTH, origin);
  DRIVES.forEach((_, i) => { D.place('drive' + i, 0, 0, 1e4).at(0, 0, 0, 0, i); forklift(D, [0xc8501e, 0xc99418, 0xc8501e][i], String(i + 1)); D.stain(0, .3, 1.9, 3.6, 0x0b0c0d, .5); });
  if (await slices(dress(D, words, plan.carts), K.signal) === null || await slices(southRow(D, words), K.signal) === null || await slices(hallSigns(D, words), K.signal) === null || await slices(quaySide(D, words), K.signal) === null) return null; const fit = build(K.THREE, D, goods.U, words.map, origin, DRIVES.length); K.show(fit.mesh);
  // ---- heaps of vegetables, fruit, fish: they come when the shared pictures are here, the market opens without waiting for them
  const heaps = fresh(K, origin); let food = null;
  heaps.material.ready.then(() => slices(heaps.make([...H.trays, ...D.trays]), K.signal)).then(f => { if (!f || dead) return; food = f; K.show(f.mesh); f.pick(P().x, P().z); }).catch(e => console.warn('[garak] heaps', e));
  // ---- merchants
  const men = merchants(K, { most: 20, seen: 38, calls: null }), rows = plan.people.map(p => { const [x, z] = toWorld(p.s, p.t); return { ...p, x, z, y: yard(p.s), yaw: SOUTH + p.turn }; });
  DRIVES.forEach((_, i) => rows.push({ id: 'driver-' + i, x: 0, z: 0, y: -1e4, yaw: 0, trade: 'greens', seat: .5, sex: '남자', age: 34 + i * 9, col: [0x2e6b46, 0x25406e, 0xa8432a][i], hours: [0, 24], drive: i, work: ['till'] }));
  men.set(rows); for (const q of men.list) if (/^(buyer|bidder|driver|dock|hall)-/.test(q.key)) q.duty = undefined;   // their own clothes, no apron
  const info = new Map(rows.map(r => [r.id, r])), drivers = DRIVES.map((_, i) => men.by('driver-' + i));
  // the made-up shop fronts of the map stay off the south lane: the real ones stand there
  const off = holdFloor(K.scene || G().scene, strip([toWorld(HOUSES[0][0] - 1, ROW.door), toWorld(HOUSES.at(-1)[1] + 1, ROW.door)], 8.5, 9));
  // ---- solid things
  const solids = plan.solids.map(([a, b, c, d, top]) => { const p = [[a, c], [b, c], [b, d], [a, d]].map(q => toWorld(...q)), X = p.map(q => q[0]), Z = p.map(q => q[1]); return { pts: new Float32Array(p.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: yard(a) + top }; });
  const coll = () => G().streamer?.collider; coll()?.addExtra?.(solids);
  // ---- lamps: they light the asphalt and the walls through the map of street lights
  const lamps = plan.lights.map(([s, t, k, r]) => { const [x, z] = toWorld(s, t); return [x, z, yard(s) + 2.9, '', 0, 0, 0, 1, k * 3, r, 1, 0]; }); let lit = null;
  const light = on => { const l = G().streetlights; if (!l || on === lit) return; lit = on; if (on) (l.areaFronts ||= new Map()).set('market-garak', lamps); else l.areaFronts?.delete('market-garak'); };
  // ---- the forklifts: up and down their lane, where the clock of all players has them; they wait for whoever stands in the way
  const cars = DRIVES.map(([a, b], i) => ({ i, a, b, len: hypot(b[0] - a[0], b[1] - a[1]), u: null, yaw: 0, stop: false }));
  const place = (c, u) => { const T = c.len / 2.2, turn = 3, round = 2 * (T + turn), q = ((u % round) + round) % round, back = q >= T + turn, k = back ? q - T - turn : q, w = min(1, k / T), e = back ? 1 - w : w, dir = c.b[0] > c.a[0] ? 0 : PI, spin = k > T ? (k - T) / turn : 0; return [c.a[0] + (c.b[0] - c.a[0]) * e, c.a[1] + (c.b[1] - c.a[1]) * e, dir + (back ? PI : 0) + PI * spin, k > T]; };
  function drive(dt) {
    const now = Date.now() / 1e3 % 1e6, p = P(), M = goods.U.uMove.value;
    for (const c of cars) {
      const want = now + c.i * 37; if (c.u == null || abs(want - c.u) > 60) c.u = want; const [s, t, yaw, turning] = place(c, c.u), [x, z] = toWorld(s, t), Y = SOUTH + PI / 2 + yaw, fx = Math.sin(Y), fz = Math.cos(Y), dx = p.x - x, dz = p.z - z, f = dx * fx + dz * fz, side = abs(dx * fz - dz * fx);
      const block = abs(p.y - yard(s)) < 2.5 && (turning ? hypot(dx, dz) < 2.6 : f > -1.4 && f < 4.2 && side < 1.25); if (block && !c.stop && hypot(dx, dz) < 6) cue('bike_bell', .25, x, z, { late: true }); c.stop = block; c.u += block ? 0 : dt * (want - c.u > .4 ? 1.35 : 1);
      M.set([x - origin[0], yard(s) - origin[1], z - origin[2], Y], c.i * 4); c.x = x; c.z = z; const d = drivers[c.i]; if (d) { d.x = x - fx * .28; d.z = z - fz * .28; d.yaw = Y; d.floor = yard(s) + .36; if (d.y > -1e3) d.y = d.floor; }
    }
  }
  // ---- the auction
  const [ax, az] = toWorld(plan.auction.s, plan.auction.t); const game = auctionGame(K, ax, az); let shown = '', bell = -1, session;
  function auction() {
    const h = K.hour(), lot = lotAt(h, Date.now() / 1e3), d = hypot(ax - P().x, az - P().z); let lines;
    if (lot) lines = [[L(lot.sale.name) + ' ' + L('경매'), '#7fe0a8', 20], [L(lot.name), '#ffffff', 17], [L('{n}원', { n: won(lot.shown) }), lot.stage === 'sold' ? '#ff6a5a' : '#ffd84a', 25], [lot.stage === 'sold' ? L('낙찰 {n}번', { n: lot.dealer }) : lot.stage === 'call' ? L('응찰 중') : L('{n}상자', { n: lot.boxes }), '#9fd0ff', 18]];
    else { const [, s] = nextSale(h); lines = [[L('다음 경매'), '#7fe0a8', 20], [L(s.name), '#ffffff', 22], [`${String(s.from % 24 | 0).padStart(2, '0')}:${s.from % 1 ? '30' : '00'}`, '#ffd84a', 28]]; }
    const key = lines.map(q => q[0]).join('|'); if (key !== shown && d < 90) { shown = key; art.board(lines); }
    if (!lot || d > 22) { game.update(null); return; }
    if (session !== lot.sale) { session = lot.sale; bell = -1; }
    game.update(lot);
    const caller = men.by('auctioneer'); if (lot.stage === 'call' && bell !== lot.n + .5) { bell = lot.n + .5; men.say(caller, ['자, {0} 나갑니다! 응찰하세요!', '{0}, 얼마 나옵니까!', '{0}, 자 올라갑니다!'].map(t => L(t, { 0: L(lot.name) }))[lot.n % 3], 4); }
    if (lot.stage === 'sold' && bell !== lot.n) { bell = lot.n; cue('kiosk_tap', .5, ax, az, { rate: 1.3 }); cue('kiosk_tap', .5, ax, az, { rate: 1, delay: .18 }); men.say(caller, L('{n}번, {w}원 낙찰!', { n: lot.dealer, w: won(lot.price) }), 3.5); }
  }
  const shops = plan.shops.map(q => { const [x, z] = toWorld(q.s, q.t); return { ...q, x, z, turn: 0 }; });
  const buy = counterSales(K, men, info, () => !dead);
  let slow = 0, look = 0, lx = 1e9, lz = 1e9, open = [];
  drive(0); goods.choose(P().x, P().z); fit.pick(P().x, P().z);
  return {
    plan, goods, fit, men, get food() { return food; }, cars, buy, shops, get lit() { return lit; },
    near(x, z, out) {
      if (dead || !K.onFoot()) return;
      if (hypot(x - ax, z - az) < 9) game.near(out);
      const h = K.hour();
      for (const q of shops) {
        if (abs(q.x - x) > 8 || abs(q.z - z) > 8) continue;
        const d = distance(q, x, z);
        if (d > 1.7) continue;
        const { hours } = info.get(q.id), turn = q.turn;
        const prompt = { kind: 'visit', s: 'garak-' + q.id, x: q.x, z: q.z, d: d + .4, r: 2.1, low: -1, icon: '🛍️' };
        if (!within(h, hours)) {
          out.push({ ...prompt, low: 0, label: L('영업시간 보기'), run: () => K.say('이 가게는 {a}시부터 {b}시까지 열어요.', { a: hours[0], b: hours[1] }) });
          continue;
        }
        const [name, price] = SALE[q.line][turn % SALE[q.line].length];
        out.push({ ...prompt, label: L('{s} 사기 ({n}원)', { s: L(name), n: won(price) }), run: () => buy(q, turn) });
      }
    },
    step(dt) {
      if (dead) return; const p = P(); drive(dt); men.step(dt, true);
      if ((slow -= dt) <= 0) {
        slow = .3; const h = K.hour(), sale = saleAt(h), n = nightOf(); goods.U.uNight.value += (n - goods.U.uNight.value) * .5;
        for (const q of men.list) { const r = info.get(q.key ?? q.id); if (r) q.away = r.auction ? !sale : !within(h, r.hours); } auction(); light(n > .3);
        if (hypot(p.x - lx, p.z - lz) > 6) { lx = p.x; lz = p.z; goods.choose(lx, lz); fit.pick(lx, lz); food?.pick(lx, lz); }
      }
    },
    dispose() { dead = true; off(); coll()?.removeExtra?.(solids); light(false); men.clear(); art.map.dispose(); words.map.dispose(); K.clear(); heaps.release(); },
  };
}

// One street action opens the three prices. No wallet transaction: the
// player is watching the board, not bidding as a licensed dealer.
export function auctionGame(K, ax, az) {
  const { L } = K;
  let guess = null;
  const same = (a, b) => a && b && a.n === b.n && a.sale === b.sale;
  const now = () => lotAt(K.hour(), Date.now() / 1000);
  const day = () => floor(K.kst().getTime() / 864e5);
  const close = () => {
    const p = K.G().st.pos;
    return K.onFoot() && hypot(p.x - ax, p.z - az) < 9;
  };
  function active(lot) {
    if (!guess) return null;
    if (!lot || lot.sale !== guess.sale || !guess.current() || !close()) {
      guess = null;
    } else if (lot.n !== guess.n) {
      // On a phone, a tab can skip every frame between the bell and
      // the next lot. The scanner may come back before the board does.
      if (lot.n === guess.n + 1 && guess.day === day()) settle(guess);
      guess = null;
    }
    return guess;
  }
  function choose(lot) {
    const current = visitor(K);
    const [, lo, hi] = lot.sale.lots.find(([name]) => name === lot.name);
    const hint = L('예상 낙찰가 {a}~{b}원', { a: won(lo), b: won(hi) });
    const k = K.kept, sub = [hint];
    if (k.guesses) sub.push(L('지금까지 {n}번 중 {r}번 맞혔어요', { n: k.guesses, r: k.right || 0 }));
    const rows = lot.choices.map(w => [L('{n}원', { n: won(w) }), null, () => {
      if (!current() || !close()) return;
      const live = now();
      if (!same(lot, live) || live.stage !== 'ask') return K.say('이번 물건은 응찰이 시작됐어요. 다음 물건을 기다려요');
      if (active(live)) return;
      guess = { n: lot.n, sale: lot.sale, won: w, price: lot.price, day: day(), current };
      cue('kiosk_tap', .3); K.say('{n}원으로 적었어요. 낙찰을 기다려요', { n: won(w) });
    }]);
    return K.G().interact.show(L('{s} 낙찰가 맞히기 (무료)', { s: L(lot.name) }), sub, rows);
  }
  function settle(lot) {
    const got = score(guess.won, lot.price), k = K.kept, today = day();
    if (today !== guess.day) return;
    if (k.day !== today) { k.day = today; k.paid = 0; }
    k.guesses = (k.guesses || 0) + 1; if (got > 10) k.right = (k.right || 0) + 1; const pay = got && k.paid < 8; if (pay) k.paid++; K.save();
    K.say(got > 10 ? '맞혔어요! {n}원에 낙찰됐어요' : got ? '아깝네요. {n}원에 낙찰됐어요' : '이번에는 {n}원에 낙찰됐어요', { n: won(lot.price) }); if (pay) void K.reward(got);
  }
  return {
    update(lot) {
      if (active(lot) && lot.stage === 'sold') { settle(lot); guess = null; }
    },
    near(out) {
      const lot = now(), offer = { kind: 'visit', s: 'garak-guess', x: ax, z: az, d: .2, r: 9, low: -1, icon: '🔨' };
      if (!lot) {
        guess = null;
        out.push({ ...offer, s: 'garak-next', label: L('경매 시간표 보기'), run() {
          const [wait, s] = nextSale(K.hour());
          K.say('다음은 {s} 경매예요. {n}시간쯤 뒤에 시작해요', { s: L(s.name), n: Math.max(1, Math.round(wait)) });
        } });
        return;
      }
      const label = active(lot) ? L('내 예상가 {n}원', { n: won(guess.won) })
        : lot.stage === 'ask' ? L('{s} 낙찰가 맞히기 (무료)', { s: L(lot.name) })
        : L('다음 물건까지 {n}초', { n: Math.ceil(LOT - lot.k) });
      out.push({ ...offer, label, run() {
        if (!close()) return;
        const live = now();
        if (!same(live, lot)) return K.say('물건이 바뀌었어요. 전광판을 다시 확인해 보세요.');
        if (live.stage === 'ask' && !active(live)) return choose(live);
        if (live.stage === 'sold') return K.say('이번에는 {n}원에 낙찰됐어요', { n: won(live.price) });
        K.say('다음 물건까지 {n}초', { n: Math.ceil(LOT - live.k) });
      } });
    },
  };
}

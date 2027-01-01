// Noryangjin fish market (노량진수산시장), as built in 2016: walk in through the gates in the south or over the loading deck. Day and night
// live fish is sold on the first floor: choose one, ask for a better price, have it sliced and eat it at a table upstairs. After midnight
// the auctions run in the hall in the west. Everything stands in the open world, so all players of a channel see each other in it.
//   noryangjin/plan.js: places, hours, prices, collision   hall.js, pieces.js, atlas.js: the one mesh   people.js: who is there
import * as M from './noryangjin/plan.js';
import { buildHall } from './noryangjin/hall.js';
import { createPeople } from './noryangjin/people.js';
import { createMeal } from './noryangjin/meal.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { cue, won } from '../visit/market-table.js';
import { visitor, interruptVisitors } from '../lib/visitor.js';
const { sin, cos, hypot, abs, floor } = Math;

export function create(K) {
  const { L, G } = K, base = G().heightAt(M.CENTRE.x, M.CENTRE.z); if (!Number.isFinite(base)) throw new Error('no ground yet');
  const RY = M.CENTRE.ry, ground = (x, z) => G().heightAt(...M.toWorld(x, z)) - base, here = () => { const P = G().st.pos, [x, z] = M.toPlan(P.x, P.z); return { x, y: P.y - base, z }; };
  const F = { base, RY, world: (x, y, z) => { const p = M.toWorld(x, z); return [p[0], base + y, p[1]]; }, here };
  const V = buildHall(K.THREE, ground, K.G().renderer?.getContext?.()); V.mesh.position.set(M.CENTRE.x, base, M.CENTRE.z); V.mesh.rotation.y = RY; K.scene.add(V.mesh); V.mesh.visible = true;
  const reg = solidsOf(), body = reg.add(M.solidParts(ground)), stairs = reg.add(M.stairParts());
  reg.move(body, M.CENTRE.x, base, M.CENTRE.z, sin(RY), cos(RY)); reg.move(stairs, M.CENTRE.x, base, M.CENTRE.z, cos(RY), -sin(RY));
  const folk = createPeople(K, F, V), meal = createMeal(K, F, V, folk);
  const edge = ground(72, 40);
  let dead = false, paying = false, slow = 0, lots = false, sale = null, lot = null, place = '', deal = null, bet = null, called = -1, hum = 0, told = false;
  const clock = () => Date.now() / 1000, money = n => L('{n}원', { n: won(n) });

  function menu(title, hint, rows) {
    const current = visitor(K);
    return G().interact?.show?.(title, hint, rows.map(([label, price, run]) =>
      [label, price, () => { if (!dead && current() && K.onFoot()) return run(); }]));
  }
  // ---- choosing a fish and asking for a better price
  const stallAt = p => { if (p.y > M.C1 || p.y < .6) return null; let best = null, d = 2.3; for (const s of M.STALLS) { const a = abs(p.x - s.x), b = (p.z - s.z) * (s.yaw ? -1 : 1); if (a > 1.5 || b < -.3 || b > 2) continue; const e = a + b * .5; if (e < d) { d = e; best = s; } } return best; };
  // A second search can land on the roof, since the hall is already solid.
  // Restore the sales floor once, only at the requested live fish counter.
  let lastTrip;
  function arrive(p) {
    const st = G().st, trip = st.tpFrom;
    if (trip === lastTrip) return;
    lastTrip = trip;
    if (trip?.[3] !== 'search' || !K.onFoot() || performance.now() - trip[2] > 15000 ||
        !(hypot(st.pos.x - trip[4], st.pos.z - trip[5]) < .7) || M.placeAt(p.x, M.F1, p.z) !== 'hall' ||
        stallAt({ ...p, y: M.F1 })?.trade !== 'live') return;
    const y = Math.max(base + M.F1, G().heightAt(st.pos.x, st.pos.z));
    if (!Number.isFinite(y) || y >= base + M.C1) return;
    st.pos.y = y; st.vy = 0; p.y = y - base;
  }
  const expired = () => K.kept.bag && Date.now() - K.kept.bag.at > M.KEEP_HOURS * 36e5;
  function liveFish(s, add, h) {
    const bag = K.kept.bag;
    if (!bag || expired()) return add('🐟', '활어 고르기', () => look(s));
    if (!M.isOpen('eat', h)) return add('🌙', '식당은 9시부터 23시까지',
      () => K.say('지금은 불을 껐어요. 아침 9시에 다시 열어요'));
    const current = visitor(K);
    add('🍽️', '2층 식당으로 가기', () => {
      if (dead || !current() || !K.onFoot() || bag !== K.kept.bag || expired() ||
          !M.isOpen('eat', K.hour()) || stallAt(here()) !== s) return;
      // Move only within this loaded hall. A city search here could
      // land on the roof. The doorway is clear of tables and partitions.
      const p = here(), { st, velVec } = G();
      let door, best = Infinity;
      for (const r of M.ROOMS) {
        const x = (r.x0 + r.x1) / 2, z = (r.front > 0 ? r.z1 : r.z0) - r.front * .58;
        const d = hypot(p.x - x, p.z - z);
        if (d < best) { door = { x, z, front: r.front }; best = d; }
      }
      if (!door) return;
      interruptVisitors(st);
      st.pos.set(...F.world(door.x, M.F2, door.z));
      st.vy = 0; velVec?.set(0, 0, 0);
      st.yaw = RY + (door.front > 0 ? Math.PI : 0);
    });
  }
  function look(s) {
    const who = folk.seller(s), list = M.offer(s, K.kst());
    folk.busy(who, 'serve'); folk.say(who, '어서 오세요! 뭐 찾으세요?');
    menu((s.name ? L(s.name) + ', ' : '') + L('활어 {n}', { n: M.signNo(s) }), [L('오늘 들어온 활어예요. 무게를 달고 값을 흥정한 다음, 회로 떠서 2층 식당에서 먹어요.')], list.map(o => [L('{name} {kg} kg', { name: L(o.name), kg: o.kg }) + ', ' + L('1 kg에 {n}원', { n: won(o.rate) }), money(o.won), () => { talk(s, o, { off: 0, n: 0, gift: false }); }]));
  }
  function talk(s, o, d) {
    const who = folk.seller(s), price = M.priceOf(o, d.off); deal = { s, o, d };
    const sub = [L('저울 {kg} kg. 회로 뜨면 {g} g쯤 나와요.', { kg: o.kg, g: M.FISH[o.k].steam ? floor(o.kg * 1000) : floor(o.kg * M.YIELD * 100) * 10 })]; if (d.off) sub.push(L('{a}원에서 {b}원으로 깎았어요.', { a: won(o.won), b: won(price) })); if (d.gift) sub.push(L('덤으로 멍게를 얹어 줘요.')); if (d.say) sub.push(L('사장님: {say}', { say: L(d.say) }));
    menu(L(o.name) + ' ' + money(price), sub, [
      [L(M.FISH[o.k].steam ? '이걸로 주세요, 쪄 먹을게요' : '이걸로 회 떠 주세요'), price, () => buy(s, o, price, d.gift)],
      ...(d.end ? [] : [[L(d.n ? '조금만 더 빼 주세요' : '조금만 깎아 주세요'), null, () => { const r = M.haggle(s, K.kst(), d.n); folk.say(who, r.say); talk(s, o, { off: d.off + r.off, n: d.n + 1, gift: d.gift || !!r.gift, say: r.say, end: r.end || d.n >= 1 && !r.off }); }]]),
      [L('다른 걸 볼게요'), null, () => { look(s); }],
    ]);
  }
  async function buy(s, o, price, gift) {
    const ok = visitor(K), valid = () => !dead && ok() && K.onFoot() && stallAt(here()) === s;
    if (paying) return;
    if (expired()) { delete K.kept.bag; K.save(); }
    if (K.kept.bag) { K.say('손에 든 생선부터 2층에서 먹고 오세요'); return; }
    paying = true; let paid = false; try { paid = await K.pay(price, valid); } finally { paying = false; }
    if (!paid) { if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(price) }); return; }
    K.kept.bag = { k: o.k, kg: o.kg, gift: gift ? 1 : 0, at: Date.now() }; K.kept.deals = (K.kept.deals || 0) + 1; K.save(); cue('card_pay', .45);
    const who = folk.seller(s); folk.busy(who, 'prep', 12); folk.say(who, M.FISH[o.k].steam ? '2층에 올라가면 바로 쪄 드려요!' : '바로 떠 드릴게요. 2층 식당으로 올라가세요!');
    K.say('{s} 샀어요', { s: L(o.name) });
  }

  // ---- the auction: a guess of the price while a lot is called
  const atBoard = (p, session) => M.placeAt(p.x, p.y, p.z) === 'sale' && hypot(p.x - M.siteOf(session), p.z - 8) < 26;
  function guess() {
    const session = M.saleAt(K.kst(), K.hour());
    if (!session || session !== sale || !atBoard(here(), session)) return;
    if (bet) return K.say('내 예상가 {n}원', { n: won(bet.won) });
    const l = M.lotAt(session, clock()), pick = M.choices(l);
    if (l.k > M.CALL - 4) return K.say('이번 경매는 거의 끝났어요. 다음 물건에서 맞혀 보세요');
    const hint = [L('{name} {unit}. 얼마에 낙찰될까요?', { name: L(l.name), unit: L(l.unit) }),
      L('예상 낙찰가 {a}~{b}원', { a: won(l.lo), b: won(l.hi) }),
      L('손가락 신호를 보낸 중도매인의 번호와 값이 전광판에 떠요.')];
    menu(L(sale.name), hint, pick.map(n => [L('{n}원에 낙찰', { n: won(n) }), null, () => {
      const p = here(), live = M.lotAt(session, clock());
      if (bet || !atBoard(p, session)) return;
      if (M.saleAt(K.kst(), K.hour()) !== session || live.n !== l.n || live.sold)
        return K.say('이번 경매는 거의 끝났어요. 다음 물건에서 맞혀 보세요');
      bet = { n: l.n, won: n, price: l.won, session, day: floor(K.kst().getTime() / 864e5), current: visitor(K) };
      K.say('전광판을 지켜보세요');
    }]));
  }
  function settle(q) {
    if (q.won !== q.price) {
      K.say('{n}원에 낙찰됐어요. 다음에 또 맞혀 보세요', { n: won(q.price) });
      return;
    }
    const count = K.kept.right = (K.kept.right || 0) + 1;
    K.save();
    K.reward(count < 4 ? 20 : 8);
    K.say('맞혔어요! {n}원에 낙찰됐어요', { n: won(q.price) });
  }
  function auction(p) {
    const l = lot = sale ? M.lotAt(sale, clock()) : null;
    if (!l) { bet = null; return; }
    if (bet) {
      const q = bet, d = K.kst();
      const valid = q.current() && q.session === sale && M.saleAt(d, K.hour()) === sale &&
        floor(d.getTime() / 864e5) === q.day && atBoard(here(), sale);
      if (!valid || l.n !== q.n || l.sold) {
        bet = null;
        // A tab returning on the following lot may have missed the bell.
        if (valid && (l.n === q.n && l.sold || l.n === q.n + 1)) settle(q);
      }
    }
    if (l.sold && called !== l.n) {
      called = l.n;
      if (p) folk.call(sale, L('{cap}번, {n}원 낙찰!', { cap: l.cap, n: won(l.won) }));
    }
  }

  // ---- every frame
  // The one point light of the world (src/hall.js) hangs over the player in here, or the people would stand in the dark under all these lamps
  const lamp = K.scene.children.find(o => o.isPointLight); let lit = false;
  function light(P) { const on = !!lamp && (place === 'hall' || place === 'sale' || place === 'up') && G().st.mode === 'walk'; if (on) { lamp.position.set(P.x, P.y + 7, P.z); lamp.intensity = 170; } else if (lit) lamp.intensity = 0; lit = on; }
  function ride(p, dt) {        // the steps of the escalator carry whoever stands on them
    const { x0, x1, lanes, w } = M.RISE; if (p.x < x0 - .9 || p.x > M.ATRIUM.x1 || !K.onFoot()) return;
    for (const l of lanes) if (abs(p.z - l.z) < w / 2 && abs(p.y - M.risen(p.x)) < .5) { if (l.up > 0 ? p.x < M.ATRIUM.x1 : p.x > x0 - .8) { const P = G().st.pos, d = l.up * .5 * dt; P.x += cos(RY) * d; P.z -= sin(RY) * d; const y = base + M.risen(p.x + d); if (P.y < y) P.y = y; } return; }
  }
  const api = {
    // Keep E and F with this table between bites. Before service there is
    // no offer yet. The player can still stand up by moving at any time.
    get settling() { return !!meal.seat && !meal.seat.came; },
    get reservesKey() { return !!meal.seat; },
    // The coarse ground of the overview lies up to two metres off the fine ground that streams in later: stand up again on that, and take whoever is inside along
    needsRefresh() {
      if (paying || meal.seat) return false; const y = G().heightAt(M.CENTRE.x, M.CENTRE.z) - base; if (!Number.isFinite(y) || abs(y) < .05 && abs(ground(72, 40) - edge) < .3) return false;
      if (place && y > 0) G().st.pos.y += y + .02; return true;
    },
    V, F, folk, meal, guess, look, talk, buy, get place() { return place; }, get deal() { return deal; }, get sale() { return sale; }, body, stairs,
    near(x, z, out) {
      if (dead) return; const p = here(), add = (icon, label, run, d = .4) => out.push({ kind: 'visit', s: 'noryangjin', x, z, d, r: 1.6, low: -1, icon, label: L(label), run });
      if (meal.near(out, x, z, p)) return; if (!K.onFoot()) return; const at = M.placeAt(p.x, p.y, p.z), h = K.hour();
      if (at === 'hall') { const s = stallAt(p); if (!s) return; if (s.trade === 'live') liveFish(s, add, h); else if (!M.isOpen(s.trade, h)) add('🌙', '지금은 닫은 점포', () => K.say(s.trade === 'fresh' ? '선어 점포는 새벽 1시 반에 열고 밤 10시에 닫아요' : s.trade === 'shell' ? '패류 점포는 새벽 1시에 열고 밤 10시에 닫아요' : '냉동 점포는 새벽 3시 반에 열고 밤 10시에 닫아요')); }
      else if (at === 'sale') {
        if (sale && hypot(p.x - M.siteOf(sale), p.z - 8) < 26) {
          const l = M.lotAt(sale, clock());
          const label = bet ? L('내 예상가 {n}원', { n: won(bet.won) })
            : l.k > M.CALL - 4 ? L('다음 물건까지 {n}초', { n: Math.ceil(M.LOT - l.k) })
              : L('{s} 낙찰가 맞히기 (무료)', { s: L(l.name) });
          add('🔨', label, guess, 1);
        } else if (!sale) add(lots ? '🌙' : '📋', '경매 시간 보기', times, 1.2);
      }
    },
    step(dt) {
      if (dead) return; const p = here(); arrive(p); V.U.uT.value = (V.U.uT.value + dt) % 1000; ride(p, dt); if (lot?.sold === false && lot.k + dt >= M.CALL || slow <= .2) auction(place === 'sale' || place === 'dock');
      if ((slow -= dt) <= 0) {
        slow = .25; const h = K.hour(), d = K.kst(); sale = M.saleAt(d, h); lots = M.lotsOut(d, h); if (!sale) bet = null; place = M.placeAt(p.x, p.y, p.z); V.eat = M.isOpen('eat', h); V.aim(p.x, p.y, p.z, lots); folk.hours(h, sale);
        if (!told && (place === 'hall' || place === 'sale')) { told = true; if (!K.kept.in) { K.kept.in = 1; K.save(); K.reward(15); K.say('노량진수산시장. 활어를 고르고 흥정해서 2층에서 먹어 보세요'); } }
        if ((place === 'hall' || place === 'sale') && (hum -= .25) <= 0) { hum = 5 + 4 * Math.random(); const P = G().st.pos; cue('puddle', .07, P.x + 4 * (Math.random() - .5), P.z + 3, { rate: .7 + .3 * Math.random() }); }
      }
      folk.step(dt, p, place, sale, lot); folk.feet(V, p); meal.step(dt, p, sale, lot); light(G().st.pos);
    },
    dispose() { dead = true; if (lit) lamp.intensity = 0; meal.dispose(); folk.dispose(); reg.remove(body); reg.remove(stairs); V.dispose(); },
  };
  function times() { menu(L('경매장'), [L('경매는 일요일과 명절을 빼고 매일 새벽에 열려요.')], M.SALES.map(s => [L(s.name), `${String(floor(s.h)).padStart(2, '0')}:${s.h % 1 ? '30' : '00'}`, () => {}])); }
  return api;
}

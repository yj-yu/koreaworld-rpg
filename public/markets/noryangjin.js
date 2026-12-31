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
import { visitor } from '../lib/visitor.js';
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
  const clock = () => Date.now() / 1000, menu = (...a) => G().interact?.show?.(...a), money = n => L('{n}원', { n: won(n) });

  // ---- choosing a fish and asking for a better price
  const stallAt = p => { if (p.y > M.C1 || p.y < .6) return null; let best = null, d = 2.3; for (const s of M.STALLS) { const a = abs(p.x - s.x), b = (p.z - s.z) * (s.yaw ? -1 : 1); if (a > 1.5 || b < -.3 || b > 2) continue; const e = a + b * .5; if (e < d) { d = e; best = s; } } return best; };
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
    const ok = visitor(K), valid = () => !dead && ok() && stallAt(here()) !== null;
    if (paying) return; if (K.kept.bag) { K.say('손에 든 생선부터 2층에서 먹고 오세요'); return; }
    paying = true; let paid = false; try { paid = await K.pay(price, valid); } finally { paying = false; }
    if (!paid) { if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(price) }); return; }
    K.kept.bag = { k: o.k, kg: o.kg, gift: gift ? 1 : 0, at: Date.now() }; K.kept.deals = (K.kept.deals || 0) + 1; K.save(); cue('card_pay', .45);
    const who = folk.seller(s); folk.busy(who, 'prep', 12); folk.say(who, M.FISH[o.k].steam ? '2층에 올라가면 바로 쪄 드려요!' : '바로 떠 드릴게요. 2층 식당으로 올라가세요!');
    K.say('{name}을(를) 샀어요. 에스컬레이터로 2층에 올라가 식당에 앉으세요', { name: L(o.name) });
  }

  // ---- the auction: a guess of the price while a lot is called
  function guess() {
    const t = clock(); if (!sale) return; const l = M.lotAt(sale, t), pick = M.choices(l);
    if (l.k > M.CALL - 4) return K.say('이번 경매는 거의 끝났어요. 다음 물건에서 맞혀 보세요');
    menu(L(sale.name), [L('{name} {unit}. 얼마에 낙찰될까요?', { name: L(l.name), unit: L(l.unit) }), L('손가락 신호를 보낸 중도매인의 번호와 값이 전광판에 떠요.')], pick.map(n => [L('{n}원에 낙찰', { n: won(n) }), null, () => { bet = { n: l.n, won: n }; K.say('전광판을 지켜보세요'); }]));
  }
  function auction(p) {
    const l = lot = sale ? M.lotAt(sale, clock()) : null; if (!l) return;
    if (l.sold && called !== l.n) {
      called = l.n; if (p) folk.call(sale, L('{cap}번, {n}원 낙찰!', { cap: l.cap, n: won(l.won) }));
      if (bet?.n === l.n) { const right = bet.won === l.won; bet = null; if (right) { const n = K.kept.right = (K.kept.right || 0) + 1; K.save(); K.reward(n < 4 ? 20 : 8); K.say('맞혔어요! {n}원에 낙찰됐어요', { n: won(l.won) }); } else K.say('{n}원에 낙찰됐어요. 다음에 또 맞혀 보세요', { n: won(l.won) }); }
      else if (bet && bet.n < l.n) bet = null;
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
    // The coarse ground of the overview lies up to two metres off the fine ground that streams in later: stand up again on that, and take whoever is inside along
    needsRefresh() {
      if (paying) return false; const y = G().heightAt(M.CENTRE.x, M.CENTRE.z) - base; if (!Number.isFinite(y) || abs(y) < .05 && abs(ground(72, 40) - edge) < .3) return false;
      if (place && y > 0) G().st.pos.y += y + .02; return true;
    },
    V, F, folk, meal, guess, look, talk, buy, get place() { return place; }, get deal() { return deal; }, get sale() { return sale; }, body, stairs,
    near(x, z, out) {
      if (dead) return; const p = here(), add = (icon, label, run, d = .4) => out.push({ kind: 'visit', s: 'noryangjin', x, z, d, r: 1.6, low: -1, icon, label: L(label), run });
      if (meal.near(out, x, z, p)) return; if (!K.onFoot()) return; const at = M.placeAt(p.x, p.y, p.z), h = K.hour();
      if (at === 'hall') { const s = stallAt(p); if (!s) return; if (s.trade === 'live') add('🐟', '활어 고르기', () => look(s)); else if (!M.isOpen(s.trade, h)) add('🌙', '지금은 닫은 점포', () => K.say(s.trade === 'fresh' ? '선어 점포는 새벽 1시 반에 열고 밤 10시에 닫아요' : s.trade === 'shell' ? '패류 점포는 새벽 1시에 열고 밤 10시에 닫아요' : '냉동 점포는 새벽 3시 반에 열고 밤 10시에 닫아요')); }
      else if (at === 'sale') { if (sale && !bet) { if (hypot(p.x - M.siteOf(sale), p.z - 8) < 26) add('🔨', '낙찰가 맞히기', guess, 1); } else if (!sale && lots) add('🌙', '경매 시간 보기', times, 1.2); else if (!sale && p.z > 8) add('📋', '경매 시간 보기', times, 1.4); }
    },
    step(dt) {
      if (dead) return; const p = here(); V.U.uT.value = (V.U.uT.value + dt) % 1000; ride(p, dt); if (lot?.sold === false && lot.k + dt >= M.CALL || slow <= .2) auction(place === 'sale' || place === 'dock');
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

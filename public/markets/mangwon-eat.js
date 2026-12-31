// Buying and eating at the shops of Mangwon and World Cup markets. Snacks are eaten standing at the counter, noodles on the stool in front of the shop, groceries go home in a bag.
//   Prices are those named in articles of 2025 and 2026, rounded; what one shop asks is an estimate (추정).
import { chopsticks, cue, hand, takeSeat, toWorld, voices, won } from '../visit/market-table.js';
import { visitor } from '../lib/visitor.js';
import { stand } from './mangwon-shops.js';
import { isOpen } from './mangwon-plan.js';
const { hypot, sin, cos, PI } = Math;
/** trade: [name, won, bites, in the hand or from a dish, what one says after it] */
export const MENU = {
  chicken: ['닭강정 한 컵', 5000, 5, 'cup', '겉은 바삭하고 양념이 달콤하게 매워요'], croquette: ['감자 고로케', 1000, 4, 'hand', '갓 튀겨서 뜨겁고 속이 포슬포슬해요'], hotteok: ['씨앗호떡', 2000, 4, 'hand', '뜨거운 꿀이 흘러요. 씨앗이 고소해요'], bunsik: ['떡볶이 한 접시', 4000, 6, 'cup', '쫄깃한 떡에 양념이 진하게 뱄어요'],
  twist: ['찹쌀 꽈배기', 1000, 4, 'hand', '설탕이 묻은 겉이 바삭하고 속은 쫄깃해요'],
  jeon: ['동그랑땡 한 접시', 5000, 5, 'cup', '달걀옷이 노릇하고 속이 촉촉해요'], mandu: ['손만두', 6000, 5, 'cup', '피가 얇고 속이 꽉 찼어요'], galbi: ['떡갈비 한 장', 3000, 5, 'cup', '불 향이 나고 달큰해요'], tteok: ['콩가루 인절미', 3000, 4, 'cup', '말랑하고 콩가루가 고소해요'], noodle: ['손칼국수', 5000, 7, 'bowl', '손으로 민 면이 도톰하고 국물이 시원해요'],
};
export const BAG = { banchan: ['반찬 세 팩', 10000], fruit: ['제철 과일 한 바구니', 5000], greens: ['나물과 채소 한 봉지', 3000], fish: ['고등어 두 마리', 7000], meat: ['불고깃감 한 근', 12000], dried: ['볶음멸치 한 봉지', 8000], goods: ['국그릇 두 개', 6000], clothes: ['면양말 세 켤레', 5000], shoes: ['털실내화 한 켤레', 10000], bedding: ['베갯잇 한 장', 7000] };
const HI = ['어서 오세요!', '뭐 드릴까요?', '금방 해 드릴게요!'], BYE = ['맛있게 드세요!', '또 오세요!', '고마워요, 조심히 가요!'], HIGH = .46;

/** what a shop sells to eat: one known for its croquettes sells twisted doughnuts too */
export const dishOf = q => q.trade === 'hotteok' && q.name.includes('고로케') ? 'twist' : MENU[q.trade] ? q.trade : null;

export function table(K, all, who) {
  const { THREE, L } = K, G = K.G, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, map: white }), H = hand(K, mat, 5000), chop = chopsticks(H), talk = voices(L); let meal = null, busy = false, dead = false;
  const lump = (c, r, sy = .8, n = 7) => T => T.add(new THREE.SphereGeometry(r, n, 5), c, 0, 0, 0, { sy }), S = {
    twist: H.shape(T => { for (let i = 0; i < 6; i++) T.add(new THREE.SphereGeometry(.021, 8, 6), i % 2 ? 0xc98a3a : 0xdba552, (i - 2.5) * .02, 0, (i % 2 ? .006 : -.006)); }), croquette: H.shape(lump(0xc88a34, .042, .55, 10)), hotteok: H.shape(T => T.add(new THREE.CylinderGeometry(.05, .05, .014, 14), 0xdca654)), chicken: H.shape(lump(0xa5260c, .017)), bunsik: H.shape(T => T.add(new THREE.CylinderGeometry(.009, .009, .055, 7), 0xb5340c, 0, 0, 0, { rz: PI / 2 })), jeon: H.shape(T => T.add(new THREE.CylinderGeometry(.023, .023, .01, 10), 0xe6b545)), mandu: H.shape(lump(0xefe8d6, .028, .75)), galbi: H.shape(lump(0x6b3216, .022, .5)), tteok: H.shape(T => T.box(0xd2a95e, 0, -.012, 0, .032, .024, .03)),
    noodle: H.shape(T => { for (let i = 0; i < 5; i++) T.box(0xf0e4c6, (i - 2) * .006, -.10, sin(i * 9) * .006, .0045, .11, .0045); }), cup: H.shape(T => T.ring(0xf4f1ea, 0, 0, 0, .036, .048, .075, 14).ring(0xc22a1e, 0, .03, 0, .0415, .0455, .022, 14)), dish: H.shape(T => T.ring(0xf4f1ea, 0, 0, 0, .06, .085, .03, 14).disc(0xf4f1ea, 0, .004, 0, .06, 14)), bowl: H.shape(T => T.ring(0xe9e5da, 0, 0, 0, .06, .1, .075, 16).disc(0xdac896, 0, .052, 0, .09, 16)), nest: H.shape(T => { for (let i = 0; i < 14; i++) T.add(new THREE.TorusGeometry(.025 + (i % 5) * .009, .0035, 4, 12), 0xf0e6c8, sin(i * 2.1) * .014, .056 + (i % 4) * .004, cos(i * 1.7) * .014, { rx: PI / 2 + sin(i) * .25 }); for (let i = 0; i < 6; i++) T.box(i % 2 ? 0x5f8f3a : 0xd8641c, sin(i * 2) * .02, .074, cos(i * 3) * .02, .025, .003, .004, { ry: i }); }),
  };
  const seatOf = a => { const p = stand(a.q, a.P), sit = a.q.trade === 'noodle', r = -a.q.w / 3.4 * (a.q.h % 3 === 0 ? 0 : 1), [x, z] = sit ? a.P.at(r, 1.5) : [p.cx, p.cz], [tx, tz] = sit ? a.P.at(r, 1.14) : a.P.at(0, 0); return { x, z, sit, r, yaw: p.cyaw, tx, tz }; };
  const dishAt = (a, s) => { if (s.sit) return [s.tx, a.P.y + .775, s.tz]; const f = [sin(s.yaw), cos(s.yaw)]; return [s.x + f[0] * .5, a.P.y + .885, s.z + f[1] * .5]; };
  const orderHere = a => {
    const here = visitor(K), [x, z] = a.P.at(0, 1.9);
    return () => !dead && here() && K.onFoot() && isOpen(a.q, K.hour(), K.kst().getUTCDay()) && hypot(G().st.pos.x - x, G().st.pos.z - z) < 1.7;
  };
  async function pay(n, valid) { const ok = await K.pay(n, valid); if (!valid()) return false; if (!ok) { cue('switch', .2); K.say('돈이 모자라요. {n}원이 필요해요', { n: won(n) }); return false; } cue('card_pay', .45); return true; }
  async function eat(a) {
    if (busy || meal) return; const food = dishOf(a.q), M = a.q.menu || MENU[food], s = seatOf(a), man = who(a), valid = orderHere(a); if (!valid()) return; busy = true;
    try {
      talk.tell(man, HI[a.q.h % 3], 3); if (!await pay(M[1], valid) || !valid()) return; K.say('{name} {n}원을 냈어요', { name: L(M[0]), n: won(M[1]) }); if (man) man.busy = 'serve';
      const m = { a, M, food, s, t: 0, left: M[2], dish: dishAt(a, s), rest: 0 }; m.c = takeSeat({ x: s.x, y: K.ground(s.x, s.z), z: s.z, yaw: s.yaw, stand: !s.sit, h: HIGH, table: s.sit ? .78 : .9 }, { back: s.sit ? .42 : .12, up: () => { if (man) man.busy = null; chop.reset(); if (meal === m) meal = null; } });
      if (!m.c) { K.say('{name} 포장해 드렸어요', { name: L(M[0]) }); if (man) man.busy = null; return; } m.c.netPose = () => ({ sit: s.sit ? HIGH : 0, do: 'spoon' }); meal = m; if (['croquette', 'hotteok', 'twist', 'jeon', 'galbi'].includes(food)) cue('sizzle', .25, s.x, s.z, { dur: 2 });
    } finally { busy = false; }
  }
  async function buy(a) {
    if (busy) return; const [name, n] = a.q.bag || BAG[a.q.trade], man = who(a), valid = orderHere(a); if (!valid()) return; busy = true;
    try { talk.tell(man, HI[(a.q.h + 1) % 3], 3); if (!await pay(n, valid)) return; if (man) { man.busy = 'serve'; setTimeout(() => { man.busy = null; }, 4000); } const k = K.kept; k.bag ||= {}; const first = !k.bag[a.q.trade]; k.bag[a.q.trade] = (k.bag[a.q.trade] || 0) + 1; K.save(); K.reward(first ? 15 : 4); K.say('{name} {n}원에 장바구니에 담았어요', { name: L(name), n: won(n) }); talk.tell(man, BYE[a.q.h % 3], 3); } finally { busy = false; }
  }
  function done(m) { const k = K.kept, t = m.a.q.menu ? m.a.q.id : m.food; k.ate ||= {}; const first = !k.ate[t]; k.ate[t] = (k.ate[t] || 0) + 1; K.save(); K.reward(first ? 25 : 8); K.say(m.M[4]); talk.tell(who(m.a), BYE[(m.a.q.h >>> 2) % 3], 3); m.end = 1.4; }
  return {
    get meal() { return meal; }, eat, buy,
    /** the shop in front of somebody, if it is open: for the E key */
    near(x, z, out, open) {
      if (dead || busy || meal || !K.onFoot()) return; let best = null;
      for (const a of all) if (a.P) { const [cx, cz] = a.P.at(0, 1.9), d = hypot(cx - x, cz - z); if (d < 1.7 && (!best || d < best.d)) best = { a, d }; }
      if (!best) return; const { a, d } = best, t = a.q.trade, item = { kind: 'visit', s: a.q.id, x, z, d: d * .5, r: 1.6, low: -1 };
      if (!open(a.q)) {
        const i18n = globalThis.__i18n, shop = a.q.name;
        const name = shop ? i18n?.on ? i18n.name?.(shop, 'shop') || L('이 가게') : shop : L('이 가게');
        out.push({ ...item, icon: '🌙', label: L('{name}: 문 닫음', { name }),
          run: () => K.say('이 가게는 {a}시쯤 열어요', { a: a.q.hours[0] }) });
        return;
      }
      const M = a.q.menu || MENU[dishOf(a.q)], offer = M || a.q.bag || BAG[t]; if (!offer) return; const [n, w] = offer; out.push({ ...item, icon: M ? M[3] === 'bowl' ? '🍜' : '🥢' : '🛍️', label: L(M ? '{name} 먹기 ({n}원)' : '{name} 사기 ({n}원)', { name: L(n), n: won(w) }), run: () => (M ? eat(a) : buy(a)) });
    },
    step(dt) {
      talk.step?.(dt); const m = meal; if (!m) { if (H.on) { H.begin(0, 0, 0); H.end(); H.on = false; } return; } const job = m.c.job, P = G().st.pos, d = m.dish, held = m.M[3] === 'hand'; H.begin(P.x, P.y, P.z); H.on = true;
      if (m.c.on) { m.t += dt; if (m.t > 1.3 && m.left > 0 && !chop.busy && (m.rest -= dt) <= 0) { const i = m.left, o = held ? [0, .03, 0] : [sin(i * 2.4) * .02, m.M[3] === 'bowl' ? .06 : .05, cos(i * 2.4) * .02]; chop.bite([d[0] + o[0], d[1] + o[1], d[2] + o[2]], null, held ? null : S[m.food], () => { cue(m.M[3] === 'bowl' ? 'puddle' : 'switch', .12, undefined, undefined, { rate: 2 }); m.left--; m.rest = .35; if (!m.left) done(m); }); } chop.step(dt, job, [d[0], d[1] + .16, d[2]]); if (m.end && (m.end -= dt) < .1) m.c.phaseOut = true; }
      if (m.t > 1.1) {
        if (held) { const g = job.arg.grip, k = .35 + .65 * m.left / m.M[2]; if (g && m.left) { const p = toWorld(g); if (p) H.put(S[m.food], p[0], p[1] + .015, p[2], m.s.yaw, 0, 0, k); } }
        else { const y = m.s.yaw; if (m.M[3] === 'bowl') { H.put(S.bowl, ...d, y); if (m.left) H.put(S.nest, d[0], d[1] - .012 * (1 - m.left / m.M[2]), d[2], y, 0, 0, .55 + .45 * m.left / m.M[2]); } else { const cup = m.food === 'chicken'; H.put(cup ? S.cup : S.dish, ...d, y); const n = m.left + (cup ? 2 : 0); for (let i = 0; i < n && m.left; i++) { const r = cup ? .018 : .038; H.put(S[m.food], d[0] + sin(i * 2.4) * r, d[1] + (cup ? .066 : .022), d[2] + cos(i * 2.4) * r, i * 2.1); } } chop.draw(job); }
      }
      H.end(); if (m.c.phaseOut) { m.c.end(); } if (m.c.over && meal === m) meal = null;
    },
    dispose() { dead = true; meal?.c.end(); const o = K.scene.getObjectByName('visit-market-hand'); if (o?.material === mat) { o.removeFromParent(); o.geometry.dispose(); } mat.dispose(); white.dispose(); talk.clear?.(); },
  };
}

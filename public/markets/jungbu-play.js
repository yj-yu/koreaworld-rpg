// What one can do in Jungbu and Bangsan markets: buy at a stall (a card with the goods of that stall), taste, and once a day fetch the three things for a soup stock.
import { GOODS, STOCK, dayOf } from './jungbu-rules.js';
const { hypot } = Math, wonOf = n => n.toLocaleString('ko-KR'), REACH = 1.9;
const BESIDE = { anchovy: ['anchovy', 'shrimp'], pollack: ['pollack', 'jwipo'], squid: ['squid', 'jwipo'], laver: ['laver', 'kelp'], shrimp: ['shrimp', 'anchovy'], gulbi: ['gulbi', 'pollack'], roe: ['roe', 'saeujeot'], box: ['box', 'bags'], bags: ['bags', 'bubble'], bubble: ['bubble', 'box'], mould: ['mould', 'flour'], wall: ['wall'] };
export function play(K, { stalls, men, open }) {
  const list = stalls.filter(q => q.part === 'bangsan' || q.out || q.lane === 'mid').map((q, i) => ({ q, i, ...q.art.counter(q) }));
  let busy = false; const kept = () => K.kept.jungbu ||= {}, today = () => dayOf(K.kst());
  const errand = () => { const k = kept(); if (k.day !== today()) { k.day = today(); k.stock = []; k.done = false; } return k; };
  const keeper = s => men.list.filter(m => m.y > -1e3).reduce((b, m) => { const d = hypot(m.x - s.x, m.z - s.z); return d < (b?.d ?? 4) ? { m, d } : b; }, null)?.m;
  async function buy(s, id) {
    if (busy) return; busy = true; const g = GOODS[id], who = keeper(s); men.busy(who, 'serve');
    try {
      if (!await K.pay(g.won, () => open(s.q.part))) { if (!K.signal.aborted && open(s.q.part)) K.say('돈이 모자라요. {n}원이에요', { n: wonOf(g.won) }); return; }
      const k = errand(); (k.bag ||= {})[id] = (k.bag[id] || 0) + 1; globalThis.__koopSfx?.cue?.('card_pay', .3); K.say('{name} 샀어요', { name: K.L(g.name) }); if (who) men.say(who, s.q.part === 'jungbu' ? '덤으로 조금 더 넣었어요' : '필요하면 또 오세요');
      if (!k.done && STOCK.includes(id) && !k.stock.includes(id)) { k.stock.push(id); if (k.stock.length === STOCK.length) { k.done = true; K.save(); K.say('육수 재료를 다 모았어요'); await K.reward(40, 3000); } else K.say('육수 재료 {n}/{all}', { n: k.stock.length, all: STOCK.length }); }
      K.save();
    } finally { men.busy(who, null); busy = false; }
  }
  async function choose(s) {
    const { sideCard } = await import('../god/visit.js'); if (K.signal.aborted) return; const esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), ids = BESIDE[s.q.kind.buy] || ['anchovy'], dried = s.q.part === 'jungbu', k = errand();
    const more = dried ? [{ t: K.L('조금 맛보기'), f: () => { const who = keeper(s); if (who) men.say(who, '짜지 않고 고소해요'); K.say('한 점 맛봤어요. 고소하고 짭짤해요'); } }] : [];
    sideCard(`<h4>${esc(K.L(s.q.kind.pans ? '젓갈 가게' : dried ? '건어물 가게' : '포장재 가게'))}</h4><p>${esc(dried && !k.done ? K.L('육수 심부름: 멸치, 다시마, 황태채 ({n}/{all})', { n: k.stock.length, all: STOCK.length }) : K.L('도매 시장이라 봉지째 싸게 팔아요. 가격은 추정이에요.'))}</p>`,
      [...ids.map(id => ({ t: K.L('{name} ({n}원)', { name: K.L(GOODS[id].name), n: wonOf(GOODS[id].won) }) })), ...more.map(({ t }) => ({ t }))], i => i < ids.length ? buy(s, ids[i]) : more[i - ids.length].f(), '다음에', '', K.signal);
  }
  return {
    list, buy, errand,
    near(x, z, out) { let b = null; for (const s of list) { const d = hypot(s.x - x, s.z - z); if (d < REACH && d < (b?.d ?? 9)) b = { s, d }; } if (b && open(b.s.q.part)) out.push({ kind: 'visit', s: 'jungbu-' + b.s.i, x: b.s.x, z: b.s.z, d: b.d, r: REACH, low: -1, icon: b.s.q.part === 'jungbu' ? '🐟' : '📦', label: K.L('구경하고 사기'), run: () => choose(b.s) }); },
    step() {}, dispose() {},
  };
}

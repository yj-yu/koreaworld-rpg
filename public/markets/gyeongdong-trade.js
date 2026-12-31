// Buying at the shops of Gyeongdong Market and of the herb street, and what one cannot walk through.
//   A press at a shop shows what lies there, with its price on the card. Six herbs make the ssanghwa brew: gather them, and a brewing house boils them.
import { marketHours } from '../visit/market-table.js';
import { visitor } from '../lib/visitor.js';
import { sideCard } from '../god/visit.js';
const { hypot, abs, max, min } = Math, won = n => n.toLocaleString('en-US');
/** what goes into the brew (쌍화탕), of the herbs whose pictures lie in the shops. A brewing house adds the rest (추정) */
export const BREW = ['작약', '당귀', '황기', '감초', '계피', '대추'];
export const CUP = 7000, BOIL = 4000;          // won: a cup at the counter, boiling herbs one brings (추정)
export const missing = kept => BREW.filter(n => !(kept?.herbs?.[n] > 0));
const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

/** The solids near the player, taken from a long list: { pts: 8 numbers, top, when: 1 only open, 0 only closed } */
export function walls(K, list, ground) {
  const all = list.map(({ pts, top, when }) => { const X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]), x0 = min(...X), x1 = max(...X), z0 = min(...Z), z1 = max(...Z); return { when, high: top, s: { pts: new Float32Array(pts), x0, x1, z0, z1, top: 0 } }; });
  let held = [], owner = null, was = null, px = 1e9, pz = 1e9;
  const put = next => { if (held.length) owner?.removeExtra?.(held); held = next; owner = K.G().streamer?.collider; if (held.length) owner?.addExtra?.(held); };
  return {
    step(open) {
      const p = K.G().st.pos; if (open === was && owner === K.G().streamer?.collider && hypot(p.x - px, p.z - pz) < 12) return; was = open; px = p.x; pz = p.z;
      put(all.filter(({ when, s }) => (when === undefined || !!when === open) && s.x1 > px - 45 && s.x0 < px + 45 && s.z1 > pz - 45 && s.z0 < pz + 45 && !(s.x0 < px + .3 && s.x1 > px - .3 && s.z0 < pz + .3 && s.z1 > pz - .3 && within(s.pts, px, pz))).map(({ s, high }) => { s.top = ground((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2) + high; return s; }));
    },
    clear() { put([]); }, get count() { return held.length; },
  };
}
// whoever stands where a stand opens is not walled in: it becomes solid when they have moved on
function within(p, x, z) { let c = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }

/** A test for holdFloor(): is (x, z), h metres over the street, on one of our fronts [x, z, yaw, half width, back, front, top] */
export function ours(fronts) {
  const cells = new Map(), C = 8; for (const f of fronts) for (let i = Math.floor((f[0] - 6) / C); i <= (f[0] + 6) / C; i++) for (let j = Math.floor((f[1] - 6) / C); j <= (f[1] + 6) / C; j++) { const k = i * 65536 + j; cells.get(k)?.push(f) ?? cells.set(k, [f]); }
  return (x, z, h = 0) => { for (const [a, b, yaw, w, back, front, top] of cells.get(Math.floor(x / C) * 65536 + Math.floor(z / C)) || []) { if (h > top) continue; const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - a, dz = z - b, u = c * dx - s * dz, v = s * dx + c * dz; if (abs(u) < w && v > back && v < front) return true; } return false; };
}

/** shops: [{ id, x, z (where a customer stands), face: [x, z], brew, goods: [[name, won]...] }] */
export function trade(K, men, shops, { open, unit, herbs = false }) {
  let busy = false, dead = false; const P = () => K.G().st.pos, close = s => !dead && hypot(P().x - s.x, P().z - s.z) < 5, L = K.L;
  function card(title, text, list, run) {
    const current = visitor(K);
    return sideCard(`<h4>${esc(title)}</h4><p>${esc(text)}</p>`, list.map(t => ({ t })), i => current() && run(i), '다음에', '', K.signal);
  }
  const cue = (n, v) => globalThis.__koopSfx?.cue?.(n, v);
  async function deal(s, price, done, own = false) {
    const current = visitor(K);
    const valid = () => !dead && current() && K.onFoot() && open() && hypot(P().x - s.x, P().z - s.z) < 1.5 &&
      (!own || !missing(K.kept).length);
    if (busy || !valid()) return; busy = true; const who = men.by(s.id);
    try {
      if (!await K.pay(price, valid)) { if (valid()) K.say('돈이 모자라요. {n}원이 필요해요', { n: won(price) }); return; }
      cue('card_pay', .35); men.busy(who, 'serve'); setTimeout(() => men.busy(who, null), 4000); done(who, current); K.save();
    } finally { busy = false; }
  }
  const buy = (s, [name, price]) => deal(s, price, who => {
    const k = K.kept, box = k[herbs ? 'herbs' : 'bag'] ||= {}, first = !Object.keys(box).length, before = herbs ? missing(k).length : 0; box[name] = (box[name] || 0) + 1; s.turn = (s.turn || 0) + 1;
    men.say(who, ['고맙습니다, 또 오세요!', '좋은 걸로 골라 담았어요!', '덤도 조금 넣었어요!'][s.turn % 3]); const left = herbs ? missing(k) : null;
    if (left && before && !left.length) K.say('쌍화탕 약재를 다 모았어요. 탕제원에 맡겨 보세요'); else if (left?.length && left.length < before) K.say('{s} 샀어요. 쌍화탕까지 {n}가지 남았어요', { s: L(name), n: left.length }); else K.say('{s} 샀어요', { s: L(name) });
    if (first) void K.reward(20);
  });
  const drink = (s, own) => deal(s, own ? BOIL : CUP, (who, current) => {
    const k = K.kept, first = !k.cups; if (own) for (const n of BREW) k.herbs[n]--; k.cups = (k.cups || 0) + 1;
    men.say(who, own ? '약재가 좋네요. 금방 달여 드릴게요!' : '뜨거우니 천천히 드세요!'); cue('sizzle', .2);
    setTimeout(() => { if (current() && close(s)) K.say(own ? '직접 모은 약재로 달인 쌍화탕이에요. 몸이 따뜻해져요' : '진한 쌍화탕 한 잔에 몸이 따뜻해져요'); }, 3500); if (own || first) void K.reward(own ? 80 : 20);
  }, own);
  function show(s) {
    if (s.brew) { const own = !missing(K.kept).length, list = [L('쌍화탕 한 잔 {n}원', { n: won(CUP) }), ...(own ? [L('모은 약재 달이기 {n}원', { n: won(BOIL) })] : [])]; return card(L('탕제원'), own ? L('약재를 다 모았어요.') : L('쌍화탕에는 {s} 같은 약재가 들어가요. 거리에서 모아 오면 달여 드려요.', { s: missing(K.kept).map(n => L(n)).join(', ') }), list, i => drink(s, i === 1)); }
    const goods = s.goods.map(([n, w]) => {
      const price = L('{n}원', { n: won(w) });
      return L(n) + ' ' + price + (herbs && K.kept.herbs?.[n] ? ' (' + L('보유 중') + ')' : '');
    });
    card(L(herbs ? '약재상' : '가게'), L(unit), goods, i => buy(s, s.goods[i]));
  }
  return {
    near(x, z, out) {
      if (dead || busy || !K.onFoot()) return; let best = null, bd = 1.5;
      for (const s of shops) { if (abs(s.x - x) > 3 || abs(s.z - z) > 3) continue; const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
      if (!best) return;
      const prompt = { s: 'gyeongdong-' + best.id, x: best.x, z: best.z, d: bd + .3, r: 1.8 };
      if (!open()) return marketHours(K, out, prompt, herbs
        ? '약령시는 09:00~19:00에 열고 일요일에는 쉬어요.'
        : '경동시장은 08:00~18:00에 열고 격주 일요일에 쉬어요.');
      out.push({ ...prompt, kind: 'visit', low: -1, icon: best.brew ? '🍵' : '🛍️', label: L(best.brew ? '쌍화탕 마시기' : herbs ? '약재 고르기' : '물건 고르기'), run: () => show(best) });
    },
    buy, drink, show, end() { dead = true; },
  };
}

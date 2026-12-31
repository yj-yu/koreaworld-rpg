// Buying at the flea market: pull something out of a heap, ask for less, pay, put it on. Also old things and a bite to eat.
// A person deals with one seller at a time; the money leaves the purse once (kit.js pay).
import { visitor } from '../lib/visitor.js';
import { rummage, haggle, dressed } from './dongmyo-core.js';
const { hypot } = Math, G = () => globalThis.__game;
export const won = n => n.toLocaleString('ko-KR');
const cue = (n, g = .3) => globalThis.__koopSfx?.cue?.(n, g);

export function shopping(K, men, trading = () => true) {
  let hold = null, busy = false, dead = false, turn = Date.now() % 1e6, wearing = 0; // hold: { at, q, price, asked }
  const L = K.L, tell = (who, s, slots) => { const m = who && men?.by(who); m ? men.say(m, L(s, slots)) : K.say(s, slots); }, title = q => (q.colour ? L(q.colour) + ' ' : '') + L(q.name);
  const near = q => { const P = G().st.pos; return hypot(P.x - q.x, P.z - q.z) < q.r + 1.2; };
  const reach = q => q.ref ? new Promise(r => setTimeout(r, 350)) : G().hands?.do?.('use_at', { x: q.hx ?? q.x, y: (q.y ?? G().st.pos.y) + (q.hy ?? .45), z: q.hz ?? q.z }, { away: .5, hold: .7, palm: [-.3, -.9, 0] });
  /** one deal at a time: nothing else can be pressed until it is over */
  const once = f => async () => { if (busy || dead) return; busy = true; try { await f(); } catch (e) { console.warn('[dongmyo]', e); } finally { busy = false; } };
  async function pay(price, at) {
    const valid = () => !dead && near(at) && trading(at);
    if (!valid()) return false;
    if (await K.pay(price, valid)) { cue('pay', .5); return true; }
    if (valid()) K.say('돈이 모자라요. {won}원이 필요해요.', { won: won(price) });
    return false;
  }
  async function dig(at) {
    const current = visitor({ G, signal: K.signal });
    await reach(at);
    if (dead || !current() || !near(at) || !trading(at)) return;
    cue('step_land', .1);
    const q = rummage(K.place.id + at.id, ++turn);
    hold = { at, q, price: q.won, asked: false, current };
    K.say(q.pick ? '옷더미 맨 밑에서 멀쩡한 {what}, 오늘의 보물이에요! {won}원.' : '옷더미에서 {what}, 이거 괜찮네요. {won}원.', { what: title(q), won: won(q.won) });
  }
  function ask() { const h = hold; h.asked = true; const p = haggle(h.price, h.at.id + h.q.key + turn); tell(h.at.who, p === h.price ? '이건 정말 남는 게 없어요.' : '에이, {won}원만 줘요.', { won: won(p) }); h.price = p; }
  async function buy() {
    const h = hold; if (!await pay(h.price, h.at)) return; hold = null; tell(h.at.who, '잘 골랐네, 고마워요!');
    const k = K.kept; k.n = (k.n || 0) + 1; if (h.q.wear) k.last = h.q; (k.got ||= {})[h.q.key] = 1; K.save(); K.reward?.(h.q.wear ? 6 : 10); K.say('{what} 샀어요. 지금까지 {n}가지를 모았어요.', { what: title(h.q), n: Object.keys(k.got).length }); if (h.q.wear) wearing = 20;
  }
  async function wear() { const q = K.kept.last, A = G().avatar, av = typeof A === 'function' ? A() : A, p = av?.profile; wearing = 0; if (!q || !p || !av.apply) return; if (await av.apply(dressed(p, q))) K.say('{what}, 바로 입었어요!', { what: title(q) }); }
  return {
    /** what can be pressed at a spot. kind: 'heap', 'thing' (with q), 'food' (with dish) */
    offer(at, x, z, out) {
      const d = hypot(at.x - x, at.z - z);
      if (d > at.r || busy || dead) return;
      const same = a => a && (a === at || a.ref && a.ref === at.ref);
      if (hold && (!hold.current() || !same(hold.at) && !near(hold.at))) hold = null;
      const shown = hold, price = shown?.price, asked = shown?.asked;
      const add = (icon, label, run, k = 0) => out.push({ kind: 'visit', d: d + k * .01, x: at.x, z: at.z, r: at.r, icon, label,
        run: once(() => {
          if (hold !== shown || shown && (!shown.current() || price !== shown.price || asked !== shown.asked)) return;
          if (near(at) && trading(at)) return run();
        }) });
      if (same(hold?.at)) { add('🛍️', L('{what} 사기 ({won}원)', { what: title(hold.q), won: won(hold.price) }), buy); if (!hold.asked && hold.price > 1000) add('💬', L('조금만 깎아 주세요'), ask, 1); add(at.kind === 'heap' ? '🧺' : '🔄', at.kind === 'heap' ? L('더 뒤져 보기') : L('다시 내려놓기'), at.kind === 'heap' ? () => dig(at) : () => { hold = null; }, 2); return; }
      if (at.kind === 'heap') { if (wearing > 0 && K.kept.last) add('🧣', L('{what} 입어 보기', { what: title(K.kept.last) }), wear); add('🧺', L('옷더미 뒤져 보기'), () => dig(at), 1); }
      else if (at.kind === 'thing') add('🔎', L('{what} 살펴보기', { what: title(at.q) }), async () => { const current = visitor({ G, signal: K.signal }); await reach(at); if (dead || !current() || !near(at) || !trading(at)) return; hold = { at, q: at.q, price: at.q.won, asked: false, current }; tell(at.who, '이거 구하기 힘든 거예요. {won}원.', { won: won(at.q.won) }); });
      else if (at.kind === 'food') add(at.icon, L('{what} 먹기 ({won}원)', { what: L(at.dish), won: won(at.won) }), async () => { if (!await pay(at.won, at)) return; tell(at.who, '뜨거우니까 천천히 드세요!'); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'eat', icon: at.icon } })); K.say(at.after); });
    },
    step(dt) { if (wearing > 0) wearing -= dt; }, get hold() { return hold; }, get busy() { return busy; }, putBack() { hold = null; }, dispose() { dead = true; hold = null; },
  };
}

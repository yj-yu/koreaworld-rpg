// The E key at a place of the west: spots that offer something, one thing at a time, and a hand that really goes there first.
import { visitor } from '../../../lib/visitor.js';

const { hypot, max } = Math;

export function createActs(K) {
  let busy = false, dead = false; const keys = new Map(), P = () => K.G().st.pos;
  // A hand gesture or payment can outlive the visitor who started it.
  let acting;
  const active = (current = acting) => !dead && !K.signal?.aborted && (!current || current());
  const acts = {
    get busy() { return busy; },
    /** in near(x, z, out): a spot { x, z } with what E does there. low: smaller wins over other things in reach */
    offer(out, x, z, id, spot, icon, words, run, { r = 1.6, slots, low = -1 } = {}) {
      if (busy || !active()) return; const d = hypot(spot.x - x, spot.z - z); if (d > r) return;
      // A per-serving handle must expire with the recipe. Cache only fixed spot names.
      let s = typeof id === 'object' ? id : keys.get(id);
      if (!s) keys.set(id, s = {});
      out.push({ kind: 'visit', s, x: spot.x, z: spot.z, d: max(0, d), r, low, icon, label: K.L(words, slots), run });
    },
    // Only on request. Use the same hours, stage and label as E at the chosen
    // spot. Never pass an action callback or the mutable model to the guide.
    destination(near, point) {
      if (!point || busy || !active() || !K.onFoot()) return null;
      const out = [];
      near(point.x, point.z, out);
      const q = out.find(o => o.d === 0);
      return q ? { x: q.x, z: q.z, r: q.r, label: q.label } : null;
    },
    /** f runs alone; a second press meanwhile does nothing */
    only: f => async (...a) => {
      if (busy || !active()) return;
      acting = visitor(K);
      busy = true;
      try { if (active()) return await f(...a); }
      catch (e) { console.warn('[visit west]', K.place.id, e); }
      finally { busy = false; acting = null; }
    },
    /** the hand goes to a point. Resolves true when it was there */
    async touch(point, { stand = null, name = 'use_at', ...more } = {}) {
      const current = acting || visitor(K);
      if (!active(current)) return false;
      const hands = K.G().hands;
      if (!hands) return true;
      let ok = false;
      await hands.do(name, point, {
        ...(stand && { stand }), hand: 'pinch', palm: [-.3, -.8, .1], hold: .25, ...more,
        touch: d => { if (!active(current)) return; ok = true; more.touch?.(d); },
      });
      return ok && active(current);
    },
    wait: s => new Promise(r => setTimeout(r, s * 1000)),
    async buy(won, available = null) {
      const current = acting || visitor(K);
      const valid = () => active(current) && (!available || available());
      if (!valid()) return false;
      const paid = await K.pay(won, valid);
      if (!active(current)) return false;
      if (paid) { globalThis.__koopSfx?.cue?.('card_pay', .4); return true; }
      if (!valid()) return false;
      K.say('돈이 모자라요. {n}원이 필요해요', { n: won.toLocaleString('ko-KR') }); return false;
    },
    away: (spot, r) => hypot(P().x - spot.x, P().z - spot.z) > r,
    /** the first time a thing is done brings more */
    done(name, first, again = 5) { if (!active()) return false; const k = K.kept, new1 = !k[name]; k[name] = (k[name] || 0) + 1; K.save(); K.fun?.(); K.reward(new1 ? first : again); return new1; },
    dispose() { dead = true; keys.clear(); },
  };
  return acts;
}

// The E key at a place of the west: spots that offer something, one thing at a time, and a hand that really goes there first.
const { hypot, max } = Math;

export function createActs(K) {
  let busy = false, dead = false; const keys = new Map(), P = () => K.G().st.pos;
  const acts = {
    get busy() { return busy; },
    /** in near(x, z, out): a spot { x, z } with what E does there. low: smaller wins over other things in reach */
    offer(out, x, z, id, spot, icon, words, run, { r = 1.6, slots, low = -1 } = {}) {
      if (busy) return; const d = hypot(spot.x - x, spot.z - z); if (d > r) return; let s = keys.get(id); if (!s) keys.set(id, s = {});
      out.push({ kind: 'visit', s, x: spot.x, z: spot.z, d: max(0, d), r, low, icon, label: K.L(words, slots), run });
    },
    /** f runs alone; a second press meanwhile does nothing */
    only: f => async (...a) => { if (busy || dead) return; busy = true; try { return await f(...a); } catch (e) { console.warn('[visit west]', K.place.id, e); } finally { busy = false; } },
    /** the hand goes to a point. Resolves true when it was there */
    async touch(point, { stand = null, name = 'use_at', ...more } = {}) {
      const hands = K.G().hands; if (!hands) return true; let ok = false;
      await hands.do(name, point, { ...(stand && { stand }), hand: 'pinch', palm: [-.3, -.8, .1], hold: .25, ...more, touch: d => { ok = true; more.touch?.(d); } }); return ok && !dead;
    },
    wait: s => new Promise(r => setTimeout(r, s * 1000)),
    async buy(won, words) { if (await K.pay(won)) { globalThis.__koopSfx?.cue?.('card_pay', .4); return true; } K.say('돈이 모자라요. {n}원이 필요해요', { n: won.toLocaleString('ko-KR') }); return false; },
    away: (spot, r) => hypot(P().x - spot.x, P().z - spot.z) > r,
    /** the first time a thing is done brings more */
    done(name, first, again = 5) { const k = K.kept, new1 = !k[name]; k[name] = (k[name] || 0) + 1; K.save(); K.reward(new1 ? first : again); return new1; },
    dispose() { dead = true; keys.clear(); },
  };
  return acts;
}

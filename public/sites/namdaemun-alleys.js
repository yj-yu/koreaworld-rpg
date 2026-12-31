// Namdaemun's food and the gate beside it: the kalguksu alley, the braised hairtail alley and the vegetable hotteok stall
//   (namdaemun-alleys-food.js), Sungnyemun's paths, wall, board and guards (namdaemun-alleys-gate.js).
// The two are 130 m apart and each has its own mesh: near the food only the food is drawn, near the gate only the gate.
import { createFood } from './namdaemun-alleys-food.js';
import { createGate } from './namdaemun-alleys-gate.js';

export function create(kit) {
  const { st, g } = kit; let mine = null, off = false, tick = 0;
  const net = {
    off: () => off,
    /** builds in slices, so that no frame waits for a whole alley */
    build(gen, then) { const go = () => { if (off) return; const e = performance.now() + 4; let r; try { do r = gen.next(); while (!r.done && performance.now() < e); } catch (x) { console.warn('[namdaemun-alleys]', x); return; } if (r.done) then(r.value); else requestAnimationFrame(go); }; requestAnimationFrame(go); },
    wx: () => g.weather?.()?.mode || 'clear',
    date: () => { const d = new Date(Date.now() + 324e5); return { day: d.getUTCDay(), month: d.getUTCMonth() + 1 }; },
    /** people in place are guests of the citizens' module (npc/npc.js). Its own street sellers stay in the list; another module's guests come first. */
    people(list) {
      const N = g.npc?.(); if (!N) return false;
      if (!list || N.guestOnly || g.home?.room) { if (mine && N.guests === mine) N.guests = []; mine = null; return false; }
      if (N.guests?.length && N.guests !== mine) return false;
      const more = globalThis.__game?.streamer?.collider?.outdoorVisitors; if (!mine || mine.from !== list || mine.n !== list.length || mine.length !== list.length + (more?.length || 0) || more?.some((q, i) => q !== mine[list.length + i])) { mine = [...list, ...(more || [])]; mine.from = list; mine.n = list.length; }
      N.guests = mine; return true;
    },
  };
  const food = createFood(kit, net), gate = createGate(kit, net); let F = false, A = false;
  return {
    near(x, z, out) { if (F) food.near(x, z, out); if (A) gate.near(x, z, out); },
    step(dt) {
      if ((tick -= dt) <= 0) {
        tick = .3; const f = food.far(st.pos.x, st.pos.z), a = gate.far(st.pos.x, st.pos.z);
        F = f < (F ? 66 : 60); A = a < 118 || !F && a < 200; food.show(F, f); gate.show(A, a);
        if (f > 50 && a > 78) net.people(null);
      }
      if (F) food.step(dt); if (A) gate.step(dt);
    },
    keep: () => food.busy(),
    dispose() { off = true; net.people(null); food.dispose(); gate.dispose(); },
  };
}

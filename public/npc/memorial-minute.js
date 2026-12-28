// Memorial Day (6 June), 10:00: a siren sounds all over the country for one minute and people pause where they are.
// The news already announced it (public/news/news.js T.memorial); this is the minute itself. The near citizens (npc.js), the far crowd
// (ambient-events.js) and the siren (public/sfx/memorial-siren.js) read the one minute kept here. No THREE and no DOM.
//   When: the date and the clock of the game, so a citizen whose own day comes to 10:00 hears it as well. The game clock can run faster
//   than a real one, so the minute is counted in real seconds: it lasts as long as the real one.
//   Who: nobody has published how many people stop in the street. The share and the delays are estimates.
//   Not here: traffic goes on, and there is no siren in the North.
import { gameDay } from '../lib/game-day.js';

export const DAY = '-06-06', HOUR = 10, SECONDS = 60, SHARE = .6, LATE = 6, AFTER = 4;
const LAND = .25;   // h after 10:00 within which a clock that jumps ahead still meets the siren
const roll = (seed, k) => { let h = Math.imul(seed ^ Math.imul(k + 1, 2654435761), 1597334677); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const clock = () => { const g = globalThis.__game, h = g?.hour ?? g?.clockH?.(); return h != null && +h >= 0 ? +h % 24 : NaN; };

/** When this person stops, in seconds from the start of the siren, or null: they walk on. The same person always does the same. */
export const pauseAt = seed => (roll(seed, 1) < SHARE ? .5 + (LATE - .5) * roll(seed, 2) : null);
/** How long they stay after the siren has ended (s), less than AFTER */
export const lingers = seed => 1 + 2 * roll(seed, 3);
/** Seconds they still stand, t seconds after the start. Asked again when the siren ends: with few frames a second people live slower than the clock */
export const stands = (seed, t) => Math.max(0, SECONDS + lingers(seed) - t);

export function createMemorialMinute({ day = gameDay, hour = clock, now = () => performance.now() / 1000 } = {}) {
  let from = -Infinity, last = NaN, seen = '', look = -Infinity, serial = 0;
  // Reads the clock twice a second, whoever asks.
  function tick() {
    const t = now();
    if (t - look >= .5) {
      look = t; const d = day(), h = hour();
      if (d !== seen) { seen = d; last = d && h < HOUR ? h : NaN; }
      if (d?.endsWith(DAY) && (last < HOUR ? h >= HOUR && h < HOUR + LAND : Number.isNaN(last) && h >= HOUR && h < HOUR + 1 / 60) && t - from > SECONDS) { from = t; serial++; }
      last = h;
    }
    return t - from;
  }
  return {
    /** Seconds since the siren began, or null when it is silent */
    get at() { const t = tick(); return t >= 0 && t < SECONDS ? t : null; },
    /** The same, going on until the last people have walked off */
    get since() { const t = tick(); return t >= 0 && t < SECONDS + AFTER ? t : null; },
    /** Which minute this is: whoever has answered it is not asked again */
    get serial() { return serial; },
    /** One near citizen in one frame. at: since. free: may stand still here (not on the road, not seated) */
    step(a, at, free) {
      if (at >= SECONDS) { if (a._ms === serial) a.wt = Math.min(a.wt, stands(a.hs0, at)); return; }
      if (a._mm === serial) return;
      if (a._mw !== serial) { if (at > LATE) { a._mm = serial; return; } a._mw = serial; } // came along once it was under way: walks on
      const p = pauseAt(a.hs0); if (p == null) { a._mm = serial; return; }
      if (at < p || !free) return; // on a crossing they reach the kerb first
      a._mm = a._ms = serial; a.wt = Math.max(a.wt || 0, stands(a.hs0, at)); a.ph = 0;
    },
  };
}
export const memorialMinute = createMemorialMinute();

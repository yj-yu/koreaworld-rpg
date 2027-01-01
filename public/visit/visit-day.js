// A saved citizen advances the shared date at midnight. Only an unsaved
// free clock needs the local New Year's Eve rollover in createDay.
import { gameDay, realKey } from '../lib/game-day.js';
import { createDay, dateOf } from './east/when.js';

export function createVisitDay() {
  let free, key, date;
  return {
    step(h, now) {
      const day = gameDay(now);
      if (day === realKey(now) && globalThis.__game?.online?.hour == null) {
        free ??= createDay();
        return free.step(h, now);
      }
      // Returning from online play or loading a different citizen must
      // not inherit a pending midnight from the previous clock.
      free = null;
      if (key !== day) {
        key = day;
        date = dateOf(Date.parse(day) / 864e5);
      }
      date.h = h;
      return date;
    },
  };
}

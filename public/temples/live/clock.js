// Which part of the day is played. The clock of the game runs an hour in a minute and a half, or as in Korea together with others: the round of the dawn and the four
// instruments are therefore played to their end in real seconds, whatever the clock says meanwhile, and the service follows them. Pure, tested by tests/temples-live.mjs.
import { partAt } from '../day.js';
import { bellGap, sequence } from '../strokes.js';

const LEAST = { round: 42, dawn: 45, evening: 45 }; // real seconds
const NEXT = { round: 'dawnSet', dawnSet: 'dawn', eveningSet: 'evening' };
export const SET = { dawnSet: 'dawn', eveningSet: 'evening' };
export const AWAIT = 9; // seconds until those who strike have come to their places
const JUMP = .4; // hours: more than this between two looks is a leap of the clock, not its course

export function createClock(table, order) {
  let part = null;
  let s = 0;
  let last = null;
  let pace = 90; // real seconds of an hour
  let set = null;
  const until = (from, to) => (to - from) * pace;

  function begin(next, hour, fresh) {
    part = next;
    // somebody who arrives in the middle does not hear it from the beginning
    s = !next || fresh ? 0 : Math.max(0, until(next.from, hour < next.from ? hour + 24 : hour));
    const which = SET[next?.id];
    set = which ? sequence(which, order[which], bellGap(which, until(next.from, next.to) - AWAIT)) : null;
  }
  return {
    get id() { return part?.id; },
    get seconds() { return s; },
    /** The strokes of the set that is played, or null */
    get set() { return set; },
    step(dt, hour) {
      const gone = last === null ? 0 : (hour - last + 36) % 24 - 12;
      const leap = last === null || gone < -.01 || gone > JUMP;
      if (!leap && gone > 1e-5 && dt > 0) pace += (Math.min(3600, Math.max(60, dt / gone)) - pace) * Math.min(1, dt);
      last = hour;
      s += dt;
      const now = partAt(table, hour);
      if (leap) { begin(now, hour, false); return; }
      if (now === part) return;
      if (s < (set ? set.seconds + AWAIT : LEAST[part?.id] ?? 0)) return;
      begin(table.find(p => p.id === NEXT[part?.id]) ?? now, hour, true);
    },
  };
}

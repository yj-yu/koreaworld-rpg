import { distance } from './line.js';
import { nextLeg } from './itinerary.js';
import { survey } from './fetch.js';
import { readJournal } from './journal.js';

// Never move the player. A transfer requires a verified shared endpoint,
// a fresh next stage and an actor who is still at that endpoint. A network
// miss leaves the current certificate intact and the next stage selectable.
const waits = [2000, 6000];
export function continuation(ctx, line, chain, current, load = survey) {
  const row = nextLeg(line, chain);
  let request = null, ready = null, failures = 0, retryAt = 0;
  function eligible() {
    if (!row || !current()) return false;
    const book = readJournal(ctx.active());
    if (!book) return false;
    const old = book.legs[row.key];
    return !old || (old.revision === row.revision && old.day == null && old.at === 0);
  }
  function cancel() {
    request?.abort();
    request = ready = null;
    failures = retryAt = 0;
  }
  function approach(state) {
    if (!row || !state.last || request || line.length - state.at > 120 ||
        performance.now() < retryAt) return;
    // A previously walked stage cannot be joined automatically. Avoid
    // reading the full journal on each fix, but recheck after a short
    // interval in case another tab changes it or storage recovers.
    if (!eligible()) {
      retryAt = performance.now() + waits[0];
      return;
    }
    request = new AbortController();
    const { signal } = request;
    load(row, signal).then(next => {
      if (!signal.aborted && current() && next.row.key === row.key &&
          distance(line.points.at(-1), next.points[0]) <= 1.5) ready = next;
    }).catch(() => {
      // A late failure after suspension must not release a newer request.
      // No timers: two further attempts only while moving near the end.
      if (signal.aborted || !current()) return;
      request = null;
      retryAt = failures < waits.length ? performance.now() + waits[failures++] : Infinity;
    });
  }
  function take() {
    const pos = ctx.position();
    return ready && pos && eligible() && distance(ready.points[0], pos) <= 12 ? ready : null;
  }
  return { approach, cancel, take };
}

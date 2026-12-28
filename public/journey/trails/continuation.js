import { distance } from './line.js';
import { nextLeg } from './itinerary.js';
import { survey } from './fetch.js';
import { readJournal } from './journal.js';

// Never move the player. A transfer requires a verified shared endpoint,
// a fresh next stage and an actor who is still at that endpoint. A network
// miss leaves the current certificate intact and the next stage selectable.
export function continuation(ctx, line, chain, current, load = survey) {
  const row = nextLeg(line, chain);
  let request = null, ready = null;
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
  }
  function approach(state) {
    if (!row || !state.last || request || line.length - state.at > 120 || !eligible()) return;
    request = new AbortController();
    const { signal } = request;
    load(row, signal).then(next => {
      if (!signal.aborted && current() && next.row.key === row.key &&
          distance(line.points.at(-1), next.points[0]) <= 1.5) ready = next;
    }).catch(() => { /* The explicit next button retries after a failed load. */ });
  }
  function take() {
    const pos = ctx.position();
    return ready && pos && eligible() && distance(ready.points[0], pos) <= 12 ? ready : null;
  }
  return { approach, cancel, take };
}

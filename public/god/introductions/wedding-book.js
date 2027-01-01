import { budget, envelopes, guestTrip, transportHint } from './wedding-travel.js';
import { arrange, preferences, seatCount } from './wedding-seats.js';

function initial() {
  return { stage: 'gift', gift: null, rides: [], seats: Array(seatCount).fill(null), locks: [], toast: null };
}
function checkState(list, state) {
  const trip = guestTrip(list, state.rides);
  if (!trip || state.gift + trip.fare > budget) return false;
  if (state.stage === 'gift') return true;
  if (!envelopes.includes(state.gift)) return false;
  if (state.stage === 'ride') return true;
  if (trip.remaining.length || !preferences(list.guests, state.seats) ||
      state.seats.some(id => id != null && !trip.attending.includes(id))) return false;
  if (state.stage === 'seat') return true;
  const size = seats => seats.filter(id => id != null).length;
  return size(state.seats) === trip.attending.length &&
    Math.abs(size(state.seats.slice(0, 4)) - size(state.seats.slice(4))) <= 1;
}

function perform(list, current, action, value) {
  if (current.stage === 'album') return null;
  const draft = structuredClone(current);
  const { stage, seats, locks, rides } = draft;
  const seat = n => Number.isInteger(n) && n >= 0 && n < seatCount;
  if (stage === 'gift' && action === 'give' && envelopes.includes(value)) {
    draft.gift = value;
    draft.stage = 'ride';
  } else if (stage === 'ride' && action === 'book') {
    if (!Array.isArray(value) || value.length !== 2) return null;
    rides.push(value.slice());
  } else if (stage === 'ride' && action === 'cancel') {
    const i = rides.findIndex(([id]) => id === value);
    if (i < 0) return null;
    rides.splice(i, 1);
  } else if (stage === 'ride' && action === 'dispatch') {
    draft.stage = 'seat';
  } else if (stage === 'seat' && action === 'place') {
    if (!Array.isArray(value) || value.length !== 2) return null;
    const [id, at] = value;
    const from = seats.indexOf(id);
    if (!Number.isInteger(id) || !seat(at) || locks.includes(at) || locks.includes(from) || from === at) return null;
    if (from >= 0) seats[from] = seats[at];
    seats[at] = id;
  } else if (stage === 'seat' && action === 'clear' && seat(value) && !locks.includes(value) && seats[value] != null) {
    seats[value] = null;
  } else if (stage === 'seat' && action === 'pin' && seat(value) && seats[value] != null) {
    const i = locks.indexOf(value);
    if (i < 0) locks.push(value);
    else locks.splice(i, 1);
  } else if (stage === 'seat' && action === 'arrange') {
    const plan = arrange(list.guests, guestTrip(list, rides).attending, seats.map((id, i) => locks.includes(i) ? id : null));
    if (!plan) return null;
    draft.seats = plan.seats;
  } else if (stage === 'seat' && action === 'ceremony') {
    draft.stage = 'toast';
  } else if (stage === 'toast' && action === 'toast' && ['thanks', 'memory', 'promise'].includes(value)) {
    draft.toast = value;
    draft.stage = 'album';
  } else return null;
  return checkState(list, draft) ? draft : null;
}

// These are rehearsal decisions. Rewinding a ceremony never pays XP,
// modifies a household, or moves money in a citizen's real save.
export function weddingBook(list) {
  const history = [initial()];
  let cursor = 0;
  const current = () => history[cursor];
  function commit(state) {
    if (!state) return false;
    history.splice(cursor + 1, history.length, state);
    if (history.length > 100) history.shift();
    else cursor++;
    return true;
  }
  function change(action, value) {
    return commit(perform(list, current(), action, value));
  }
  function seek(index) {
    if (!Number.isInteger(index) || !history[index]) return false;
    cursor = index;
    return true;
  }
  function suggest(fastest) {
    const s = current();
    return s.stage === 'ride' ? transportHint(list, s.gift, s.rides, fastest) : null;
  }
  function follow(fastest) {
    const hint = suggest(fastest);
    if (!hint || !hint.move) return false;
    const draft = structuredClone(current());
    draft.rides.length -= hint.rewind;
    return commit(perform(list, draft, 'book', hint.move));
  }
  function view() {
    const state = structuredClone(current());
    const trip = guestTrip(list, state.rides);
    const seating = preferences(list.guests, state.seats);
    const ready = !!perform(list, state, 'ceremony');
    return { ...state, trip, seating, ready, cursor, redo: history.length - 1 - cursor,
      balance: budget - trip.fare - (state.gift ?? 0) };
  }
  return { change, seek, follow, suggest, view };
}

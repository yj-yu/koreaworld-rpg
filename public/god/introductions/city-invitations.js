import { appointments, closing, take, travel } from './city-calendar.js';

// Guests must be new to both parties. For the first handoff each team
// may call any prior contact, but still travels from the joint venue.
export function invitationRound(graph, pair, view) {
  if (!view?.score) return null;
  const venue = view.states[0].place;
  const known = new Set(view.states.flatMap(state => state.log.map(m => m.to)));
  const budget = view.left + 2;
  const start = {
    time: view.score.end, place: venue, walk: 0, wait: 0,
    left: budget, log: [], at: pair.target, returned: false,
  };
  return { graph, day: pair.day, venue, known, budget, start };
}

export function invitationChoices(round, state) {
  if (state.returned) return [];
  const { graph, day, known, venue } = round;
  const choices = new Map();
  if (state.log.length < 2) {
    const sources = state.log.length ? [state.at] : known;
    for (const source of sources) {
      for (const move of appointments(graph, day, source, { ...state, at: source })) {
        if (known.has(move.to) || move.late) continue;
        // Multiple friends can introduce the same person. Use the
        // shortest conversation at each slot, keeping both travel modes.
        const previous = choices.get(move.key);
        if (!previous || previous.end > move.end ||
            previous.end === move.end && source < previous.source) {
          choices.set(move.key, { ...move, source });
        }
      }
    }
  }
  if (state.log.length) {
    const walk = travel(state.place, venue, false);
    for (const ride of [false, true]) {
      if (ride && !state.left) continue;
      const trip = ride ? travel(state.place, venue, true) : walk;
      const end = state.time + trip.minutes;
      if (end > closing || ride && trip.minutes >= walk.minutes) continue;
      const key = ride ? 'bus' : 'back';
      choices.set(key, { key, ride, trip, end, returning: true });
    }
  }
  return [...choices.values()];
}

function advance(round, state, move) {
  if (!move.returning) return take(state, move);
  return {
    ...state, returned: true, place: round.venue, time: move.end, left: state.left - Number(move.ride),
    walk: state.walk + (move.ride ? 0 : move.trip.metres), homeward: move,
  };
}

function result(round, a, b) {
  return {
    guests: a.log.length + b.log.length, end: Math.max(a.time, b.time),
    used: 2 * round.budget - a.left - b.left, walk: a.walk + b.walk,
    gap: Math.abs(a.time - b.time),
  };
}

export function rankInvitation(a, b) {
  return b.guests - a.guests || a.end - b.end || a.used - b.used || a.walk - b.walk || a.gap - b.gap;
}

function available(round, states, side) {
  const other = states[1 - side];
  const remaining = states[side].left + other.left - round.budget;
  return invitationChoices(round, states[side]).filter(m =>
    (!m.ride || remaining > 0) && !other.log.some(guest => guest.to === m.to));
}

export function replayInvitations(round, trail) {
  if (!Array.isArray(trail) || trail.length > 6) return null;
  const states = [round.start, round.start];
  for (const event of trail) {
    if (!Array.isArray(event) || event.length !== 2) return null;
    const [side, key] = event;
    if (side !== 0 && side !== 1) return null;
    const move = available(round, states, side).find(m => m.key === key);
    if (!move) return null;
    states[side] = advance(round, states[side], move);
  }
  const left = states[0].left + states[1].left - round.budget;
  const score = states.every(s => s.returned) ? result(round, ...states) : null;
  return { states, left, score, choices: [0, 1].map(i => available(round, states, i)) };
}

// Enumerate single-team loops only. The paths can then be paired in
// either order, as long as their guest lists and fares are compatible.
export function invitationLoops(round) {
  const loops = [];
  function visit(state, path) {
    if (state.returned) {
      loops.push({ state, path });
      return;
    }
    for (const move of invitationChoices(round, state)) {
      visit(advance(round, state, move), [...path, move.key]);
    }
  }
  visit(round.start, []);
  return loops;
}

export function bestInvitation(round, loops, trail = [], compare = rankInvitation) {
  let best = null;
  const prefixes = [[], []];
  for (const [side, key] of trail) prefixes[side].push(key);
  const [left, right] = prefixes.map(keys => loops.filter(loop => keys.every((k, i) => loop.path[i] === k)));
  for (const a of left) {
    for (const b of right) {
      if (a.state.left + b.state.left < round.budget) continue;
      if (a.state.log.some(m => b.state.log.some(n => m.to === n.to))) continue;
      const score = result(round, a.state, b.state);
      if (!best || compare(score, best.score) < 0) {
        best = { score, paths: [a.path, b.path] };
      }
    }
  }
  return best;
}

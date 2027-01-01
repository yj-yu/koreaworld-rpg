import { shifts } from './swap-story.js';

export const target = 6;
export const stamps = 2;
export const maxEnergy = 5;
export const moves = [
  { work: 2, cost: 2 },
  { work: 1, cost: 1 },
  { work: 0, cost: -2 },
];

export function morning() {
  return { step: 0, people: [0, 1].map(() => ({ energy: maxEnergy, work: 0, sent: 0, mail: false })) };
}

export function available(state, side, move) {
  return state.step < shifts.length && [0, 1].includes(side) && Number.isInteger(move) &&
    move >= 0 && move < moves.length && (move !== 1 || state.people[side].sent < stamps) &&
    moves[move].cost <= state.people[side].energy;
}

// Mail arrives at the next shift, except the final handover which is
// read before closing. Both sides resolve against the same snapshot.
export function advance(state, pair) {
  if (!Array.isArray(pair) || pair.length !== 2 ||
      !available(state, 0, pair[0]) || !available(state, 1, pair[1])) return null;
  const last = state.step + 1 === shifts.length;
  return {
    step: state.step + 1,
    people: state.people.map((p, i) => {
      const move = moves[pair[i]];
      const incoming = pair[1 - i] === 1;
      const help = Number(p.mail) + Number(last && incoming);
      return {
        energy: Math.min(maxEnergy, p.energy - move.cost),
        work: p.work + move.work + help,
        sent: p.sent + Number(pair[i] === 1),
        mail: !last && incoming,
        help,
      };
    }),
  };
}

export function result(state) {
  if (state.step !== shifts.length) return null;
  const done = state.people.filter(p => p.work >= target).length;
  if (!done) return 'unfinished';
  if (done === 1) return 'uneven';
  if (state.people.some(p => !p.energy)) return 'tired';
  return state.people.every(p => p.sent) ? 'together' : 'apart';
}

// No peek at the player's current choice. A co-worker responds to what
// arrived earlier and to the outstanding job count at the two desks.
export function colleague(state, side) {
  if (!available(state, side, 2)) return null;
  const self = state.people[side], peer = state.people[1 - side];
  const need = p => target - p.work - Number(p.mail);
  if (!self.energy || (self.energy <= 2 && state.step === 2)) return 2;
  if (self.sent === stamps) return need(self) > 0 && self.energy >= 2 ? 0 : 2;
  if (state.step === 3) {
    if (need(self) <= 0 && need(peer) <= 0) return 2;
    if (need(self) > 1 && self.energy >= 2) return 0;
    return 1;
  }
  if (!self.sent && (side === 0 || state.step > 0)) return 1;
  if ((self.mail || need(peer) > need(self)) && need(peer) > 0) return 1;
  return self.energy > 1 ? 0 : 2;
}

export function play(state, role, choice) {
  if (![0, 1, 2].includes(role)) return null;
  const pair = role === 2 ? choice : [0, 1].map(i => i === role ? choice : colleague(state, i));
  const after = advance(state, pair);
  return after ? { pair: pair.slice(), after } : null;
}

export function replay(role, choices) {
  if (![0, 1, 2].includes(role) || !Array.isArray(choices) || choices.length > shifts.length) return null;
  let state = morning();
  const history = [];
  for (const choice of choices) {
    const event = play(state, role, choice);
    if (!event) return null;
    history.push(event);
    state = event.after;
  }
  return { state, history, ending: result(state) };
}

// The hint reports feasible endings, not a prescribed route. A complete
// paired day has at most 9^4 leaves and never touches the world clock.
export function outlook(state, role) {
  const options = new Map();
  if (![0, 1, 2].includes(role) || state.step >= shifts.length) return options;
  function walk(s, first) {
    const ending = result(s);
    if (ending) {
      const counts = options.get(first);
      counts[ending] = (counts[ending] || 0) + 1;
      return;
    }
    for (let i = 0; i < (role === 2 ? 9 : 3); i++) {
      const pick = role === 2 ? [Math.floor(i / 3), i % 3] : i;
      const event = play(s, role, pick);
      if (!event) continue;
      if (first == null) options.set(i, {});
      walk(event.after, first ?? i);
    }
  }
  walk(state, null);
  return options;
}

export function journal() {
  const routes = [[], [], []];
  const past = new Map();
  const seen = new Set();
  let role = null;
  function read() {
    return role == null ? null : replay(role, routes[role]);
  }
  return {
    read,
    get role() { return role; },
    get unlocked() { return seen.has(0) && seen.has(1); },
    get endings() { return [...past.keys()]; },
    cleared(side) { return seen.has(side); },
    select(next) {
      if (next !== null && next !== 0 && next !== 1 && !(next === 2 && this.unlocked)) return false;
      role = next;
      return true;
    },
    choose(choice) {
      const day = read();
      if (!day) return false;
      const event = play(day.state, role, choice);
      if (!event) return false;
      routes[role].push(role === 2 ? event.pair : choice);
      const ending = result(event.after);
      if (ending) {
        seen.add(role);
        past.set(ending, { role, choices: routes[role].slice() });
      }
      return true;
    },
    revisit(ending) {
      const entry = past.get(ending);
      return entry && { role: entry.role, ...replay(entry.role, entry.choices) };
    },
    rewind(step) {
      if (role == null || !Number.isInteger(step) || step < 0 || step >= routes[role].length) return false;
      routes[role].length = step;
      return true;
    },
  };
}

import { dist } from '../ripple.js';

const activities = new Set(['cafe_break', 'social_chat', 'park_leisure', 'lunch_local']);
export const opening = 8 * 60;
export const closing = 20 * 60;
export const tickets = 2;

// Only public breaks have appointments. A lunch at a workplace or a
// conversation attached to a home must not surface private coordinates.
export function calendar(routines) {
  return person => ['plans', 'plansRest'].map(day => {
    const windows = [];
    for (const row of routines[day]?.[person.uuid] ?? []) {
      if (!Array.isArray(row)) continue;
      const [from, until, activity, anchor] = row;
      if (!activities.has(activity) || !['leisure', 'shelter'].includes(anchor)) continue;
      const p = person.anchors?.[anchor];
      if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lon) ||
          !Number.isFinite(from) || !Number.isFinite(until) || from < 0 || until > 24) continue;
      const start = Math.max(opening, Math.ceil(from * 60));
      const end = Math.min(closing, Math.floor(until * 60));
      if (end - start < 5) continue;
      windows.push({ start, end, activity, place: { lat: p.lat, lon: p.lon } });
    }
    return windows.sort((a, b) => a.start - b.start || a.end - b.end);
  });
}

export const formatClock = minutes => String(Math.floor(minutes / 60)).padStart(2, '0') + ':' +
  String(minutes % 60).padStart(2, '0');

// Game estimates in minutes, not a transit timetable. A single ticket
// covers the access walk, a short wait and one cross-town ride.
export function travel(from, to, ride) {
  if (!from) return { minutes: 0, metres: 0 };
  const metres = Math.round(dist(from, to));
  return { metres, minutes: ride ? 9 + Math.ceil(metres / 360) : Math.ceil(metres / 70) };
}

export function startDay() {
  return { log: [], at: null, place: null, time: opening, left: tickets, walk: 0, wait: 0 };
}

export function appointments(graph, day, start, state) {
  const first = state.at === null;
  const edges = first ? [{ to: start, minutes: 0, kind: 'start' }] : graph.links[state.at];
  const choices = [];
  for (const edge of edges) {
    if (state.log.some(step => step.to === edge.to)) continue;
    const windows = graph.people[edge.to].windows[day];
    for (const [slot, window] of windows.entries()) {
      const duration = 5 + edge.minutes;
      const walk = travel(state.place, window.place, false);
      for (const ride of [false, true]) {
        if (ride && (!state.left || first)) continue;
        const trip = ride ? travel(state.place, window.place, true) : walk;
        if (ride && trip.minutes >= walk.minutes) continue;
        const arrive = state.time + trip.minutes;
        const begin = Math.max(arrive, window.start);
        const end = begin + duration;
        const wait = first ? 0 : begin - arrive;
        choices.push({
          key: [edge.to, slot, Number(ride)].join('.'),
          to: edge.to, kind: edge.kind, window, ride, trip, arrive, begin, end, wait,
          late: Math.max(0, end - window.end),
        });
      }
    }
  }
  return choices;
}

export function take(state, move) {
  return {
    log: [...state.log, move], at: move.to, place: move.window.place, time: move.end,
    left: state.left - Number(move.ride), walk: state.walk + (move.ride ? 0 : move.trip.metres),
    wait: state.wait + move.wait,
  };
}

// Parallel edges with the same destination and location can differ in
// finish time or tickets. Keep both unless one is no worse on both.
function reachable(moves) {
  const keep = [];
  for (const move of moves) {
    if (move.late) continue;
    const { lat, lon } = move.window.place;
    if (keep.some(other => other.to === move.to && other.window.place.lat === lat &&
      other.window.place.lon === lon && other.end <= move.end && (!other.ride || move.ride))) continue;
    keep.push(move);
  }
  return keep;
}

// Explore playable itineraries, not just the static network. A contact
// reachable in fewer than three introductions is not a stranger here.
export function* daySearch(graph, day) {
  const missions = [];
  for (const person of graph.people) {
    const targets = new Map();
    function visit(state) {
      const hops = state.log.length - 1;
      if (hops > 0) {
        const previous = targets.get(state.at);
        if (!previous || previous.length > hops || previous.length === hops && previous.finish > state.time) {
          targets.set(state.at, { day, start: person.id, target: state.at, length: hops, finish: state.time });
        }
      }
      if (hops === 6) return;
      const moves = appointments(graph, day, person.id, state);
      for (const move of reachable(moves)) visit(take(state, move));
    }
    visit(startDay());
    for (const mission of targets.values()) if (mission.length >= 3) missions.push(mission);
    if (person.id % 5 === 4) yield person.id + 1;
  }
  return missions.sort((a, b) => a.length - b.length || a.finish - b.finish || a.start - b.start || a.target - b.target);
}

export async function dayMissions(graph, day, { signal, pause } = {}) {
  const search = daySearch(graph, day);
  while (true) {
    signal?.throwIfAborted();
    const result = search.next();
    if (result.done) return result.value;
    if (pause) await pause(result.value);
  }
}

function next(graph, mission, state) {
  if (state.at === mission.target || state.log.length > mission.length) return [];
  return appointments(graph, mission.day, mission.start, state);
}

export function replayDay(graph, mission, keys) {
  if (!Array.isArray(keys) || keys.length > mission.length + 1) return null;
  let state = startDay();
  for (const key of keys) {
    const move = next(graph, mission, state).find(m => m.key === key && !m.late);
    if (!move) return null;
    state = take(state, move);
  }
  return state;
}

const score = {
  time: (a, b) => a.time - b.time || b.left - a.left || a.walk - b.walk,
  tickets: (a, b) => b.left - a.left || a.time - b.time || a.walk - b.walk,
  walk: (a, b) => a.walk - b.walk || a.time - b.time || b.left - a.left,
};

export function planDay(graph, mission, initial = startDay(), goal = 'time') {
  const compare = score[goal];
  let best;
  function visit(state) {
    if (state.at === mission.target) {
      if (!best || compare(state, best) < 0) best = state;
      return;
    }
    if (best && compare(state, best) > 0) return;
    for (const move of next(graph, mission, state)) {
      if (!move.late) visit(take(state, move));
    }
  }
  visit(initial);
  return best;
}

export function dayBook(graph, mission, saved) {
  const trail = [];
  const records = new Map();
  const byTickets = new Map();
  let cursor = 0;
  const read = () => replayDay(graph, mission, trail.slice(0, cursor));
  function move(key) {
    const state = read();
    const choice = next(graph, mission, state).find(m => m.key === key && !m.late);
    if (!choice) return false;
    trail.splice(cursor, trail.length, key);
    cursor++;
    const result = take(state, choice);
    if (result.at === mission.target) {
      const old = byTickets.get(result.left);
      if (!old || score.time(result, old) < 0) byTickets.set(result.left, result);
      for (const [goal, compare] of Object.entries(score)) {
        if (!records.has(goal) || compare(result, records.get(goal)) < 0) records.set(goal, result);
      }
    }
    return true;
  }
  function seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > trail.length) return false;
    cursor = n;
    return true;
  }
  function recall(goal) {
    const record = records.get(goal);
    if (!record) return false;
    trail.splice(0, trail.length, ...record.log.map(m => m.key));
    return seek(trail.length);
  }
  function hint(goal = 'time', limit = tickets) {
    if (!Number.isInteger(limit) || limit < 0 || limit > tickets) return null;
    for (let i = cursor; i >= 0; i--) {
      const prefix = replayDay(graph, mission, trail.slice(0, i));
      const reserve = tickets - limit;
      if (prefix.left < reserve) continue;
      const best = planDay(graph, mission, { ...prefix, left: prefix.left - reserve }, goal);
      if (best) return { rewind: cursor - i, leg: best.log[i], finish: best.time, left: best.left + reserve, walk: best.walk };
    }
    return null;
  }
  function snapshot() {
    const state = read();
    const choices = next(graph, mission, state);
    return {
      state, choices, redo: trail.length - cursor, done: state.at === mission.target,
      records: [...records].map(([goal, r]) => ({ goal, finish: r.time, left: r.left, walk: r.walk })),
    };
  }
  function weekRecords() {
    return [...byTickets.values()].map(state => ({
      used: tickets - state.left, time: state.time, walk: state.walk,
      state: structuredClone(state),
    }));
  }
  function recallBudget(used) {
    const record = byTickets.get(tickets - used);
    if (!record) return false;
    trail.splice(0, trail.length, ...record.log.map(m => m.key));
    return seek(trail.length);
  }
  function save() {
    if (!trail.length && !records.size) return null;
    const proofs = new Map();
    for (const state of [...records.values(), ...byTickets.values()]) {
      const keys = state.log.map(m => m.key);
      proofs.set(keys.join('/'), keys);
    }
    return [trail.slice(), cursor, [...proofs.values()]];
  }
  if (saved !== undefined) {
    if (!Array.isArray(saved) || saved.length !== 3) return null;
    const [keys, position, proofs] = saved;
    if (!Array.isArray(proofs) || proofs.length > Object.keys(score).length + tickets + 1 ||
        !replayDay(graph, mission, keys) || !proofs.length && !keys.length) return null;
    for (const proof of proofs) {
      if (replayDay(graph, mission, proof)?.at !== mission.target) return null;
      for (const key of proof) move(key);
      trail.length = cursor = 0;
    }
    for (const key of keys) move(key);
    if (!seek(position)) return null;
  }
  return { move, seek, recall, hint, snapshot, weekRecords, recallBudget, save };
}

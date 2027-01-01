import { network } from './neighbours.js';

export const talks = [
  { minutes: 1, label: ['인사하기', 'Say hello'] },
  { minutes: 3, label: ['이야기 듣기', 'Listen'] },
  { minutes: 6, label: ['일손 돕기', 'Help'] },
];

export function begin(request) {
  return { at: 0, time: 0, passes: request.passes, walk: 0, next: 0, path: [] };
}

const depth = id => id <= 15 ? Math.ceil(id / 3) : 6;

export function status(request, state) {
  if (state.time > request.deadline) return 'late';
  const pending = request.errands[state.next];
  // The introductions run in increasing order. Once we have passed an
  // errand there is no way back to it without revising an earlier choice.
  if (pending != null && state.at !== pending && depth(state.at) >= depth(pending)) return 'missed';
  if (request.target === state.at) return pending == null ? 'done' : 'missed';
  if (depth(state.at) >= depth(request.target) || !network[state.at].length) return 'lost';
  return 'open';
}

export function appointment(request, state, talk) {
  const duration = talks[talk].minutes;
  const pause = request.breaks?.[state.at];
  const wait = pause && state.time < pause[1] && state.time + duration > pause[0]
    ? pause[1] - state.time : 0;
  return { wait, leave: state.time + wait + duration };
}

export function options(request, state) {
  if (status(request, state) !== 'open') return [];
  const result = [];
  for (const edge of network[state.at]) {
    for (let talk = edge.trust; talk < talks.length; talk++) {
      const { wait, leave } = appointment(request, state, talk);
      for (const ride of [false, true]) {
        if (ride && (!state.passes || request.noBike?.includes(edge.id))) continue;
        const travel = ride ? 3 + Math.ceil(edge.metres / 280) : Math.ceil(edge.metres / 68);
        const time = leave + travel;
        const key = [edge.id, talk, Number(ride)].join('.');
        const errand = talk === 2 && state.at === request.errands[state.next];
        const leg = { key, from: state.at, to: edge.id, wait, leave, time, talk, ride,
          metres: edge.metres, errand };
        const after = {
          at: edge.id, time,
          passes: state.passes - Number(ride),
          walk: state.walk + (ride ? 0 : edge.metres),
          next: state.next + Number(errand),
          path: [...state.path, leg],
        };
        result.push({ leg, after, status: status(request, after) });
      }
    }
  }
  return result;
}

export function replay(request, keys) {
  if (!Array.isArray(keys) || keys.length > 6) return null;
  let state = begin(request);
  for (const key of keys) {
    const move = options(request, state).find(o => o.leg.key === key);
    if (!move) return null;
    state = move.after;
  }
  return state;
}

// At the same neighbour with the same completed errands, an earlier
// visitor can always finish the same conversation no later, including
// across a shop break. Retain the time / walking / bike trade-offs.
const dominates = (a, b) => a.time <= b.time && a.passes >= b.passes && a.walk <= b.walk;
function keep(bucket, state) {
  if (bucket.some(old => dominates(old, state))) return;
  for (let i = bucket.length - 1; i >= 0; i--) {
    if (dominates(state, bucket[i])) bucket.splice(i, 1);
  }
  bucket.push(state);
}

export function routes(request, initial = begin(request)) {
  const end = [];
  let layer = [initial];
  while (layer.length) {
    const buckets = new Map();
    for (const state of layer) {
      if (status(request, state) === 'done') keep(end, state);
      for (const move of options(request, state)) {
        if (move.status === 'done') keep(end, move.after);
        if (move.status !== 'open') continue;
        const key = move.after.at * 10 + move.after.next;
        if (!buckets.has(key)) buckets.set(key, []);
        keep(buckets.get(key), move.after);
      }
    }
    layer = [...buckets.values()].flat();
  }
  return end.sort((a, b) => a.time - b.time || b.passes - a.passes || a.walk - b.walk);
}

export function advice(request, state, priority = 'time') {
  const keys = state.path.map(l => l.key);
  for (let count = keys.length; count >= 0; count--) {
    const prefix = replay(request, keys.slice(0, count));
    const choices = routes(request, prefix);
    if (priority === 'walk') choices.sort((a, b) => a.walk - b.walk);
    if (priority === 'passes') choices.sort((a, b) => b.passes - a.passes);
    const best = choices[0];
    if (best) return { back: keys.length - count, leg: best.path[count], best };
  }
  return null;
}

export function notebook(request) {
  const keys = [];
  let cursor = 0;
  const best = [];
  const read = () => replay(request, keys.slice(0, cursor));
  function move(key) {
    const state = read();
    const choice = options(request, state).find(o => o.leg.key === key);
    if (!choice) return false;
    keys.splice(cursor, keys.length - cursor, key);
    cursor++;
    if (choice.status === 'done') keep(best, choice.after);
    return true;
  }
  function seek(position) {
    if (!Number.isInteger(position) || position < 0 || position > keys.length) return false;
    cursor = position;
    return true;
  }
  function reset() {
    keys.length = 0;
    cursor = 0;
  }
  function snapshot() {
    return { state: read(), redo: keys.length - cursor, records: best.map(s =>
      replay(request, s.path.map(l => l.key))) };
  }
  const save = () => [keys.slice(), cursor, best.map(s => s.path.map(l => l.key))];
  return { snapshot, move, seek, reset, save };
}

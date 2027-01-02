// A negative number is an upside-down leaf. A half-turn of one joined
// span reverses both its order and the orientation of every leaf in it.
export const straight = [1, 2, 3, 4, 5];
export const rules = [
  ['자유 경첩', 'Free hinges'],
  ['한 폭 또는 두 폭', 'One or two leaves'],
  ['왼쪽부터 묶기', 'Left-bound spans'],
];

const tables = new Map();
const key = row => row.join(',');
const actions = [];
for (let a = 0; a < 5; a++) for (let b = a; b < 5; b++) actions.push([a, b]);

export function reverse(row, [a, b]) {
  const next = row.slice();
  for (let i = a; i <= b; i++) next[i] = -row[b - i + a];
  return next;
}

function build(mode) {
  const spans = actions.filter(([a, b]) => mode === 0 || (mode === 1 ? b - a < 2 : !a));
  const start = { row: straight, distance: 0, hint: null };
  const found = new Map([[key(straight), start]]);
  const queue = [start];
  for (const current of queue) {
    for (const [id, span] of spans.entries()) {
      const row = reverse(current.row, span);
      const code = key(row);
      if (found.has(code)) continue;
      const record = { row, distance: current.distance + 1, hint: id };
      found.set(code, record);
      queue.push(record);
    }
  }
  // Avoid trivial starts without changing the legal positions or scores.
  const starts = queue.filter(state => state.distance >= 4 + mode);
  return { spans, starts, find: row => found.get(key(row)) };
}

export function puzzle(trip, mode) {
  if (!Number.isInteger(mode) || !rules[mode]) return null;
  if (!tables.has(mode)) tables.set(mode, build(mode));
  const { spans, starts, find } = tables.get(mode);
  let seed = 97 * trip.index + mode;
  for (const c of trip.stamp) seed = (Math.imul(seed, 131) + c.charCodeAt(0)) >>> 0;
  const opening = starts[seed % starts.length];
  function play(line) {
    if (!Array.isArray(line) || line.length > 64) return null;
    let state = opening;
    for (const id of line) {
      if (!state.distance || !Number.isInteger(id) || !spans[id]) return null;
      state = find(reverse(state.row, spans[id]));
    }
    return state;
  }
  return { spans, opening, find, play };
}

// A parade has fixed routes but a live caller. Each beat sends a
// subset forward one square. Neighbours can follow each
// other through a crossing but cannot trade places through a pole.
const moves = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const banners = ['A', 'B', 'C', 'D'];
export const bannerColours = ['#ff9971', '#65e6da', '#e7c2ff', '#ffe081'];

export function lineOfMarch(width, height, path) {
  if (!Array.isArray(path) || path.length !== 3) return null;
  let [x, y, route] = path;
  if (!Number.isInteger(x) || !Number.isInteger(y) || typeof route !== 'string' ||
    !/^[NESW]{1,16}$/.test(route)) return null;
  const trail = [];
  for (const step of route + '.') {
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    trail.push(y * width + x);
    if (step !== '.') {
      x += moves[step][0];
      y += moves[step][1];
    }
  }
  return trail;
}

export function paradeMap(width, height, paths, rules = {}) {
  if (![width, height].every(n => Number.isInteger(n) && n >= 2 && n <= 8) ||
      !Array.isArray(paths) || paths.length < 2 || paths.length > 4) return null;
  const trails = paths.map(path => lineOfMarch(width, height, path));
  if (trails.some(row => !row)) return null;
  for (const end of [0, -1]) {
    if (new Set(trails.map(row => row.at(end))).size !== paths.length) return null;
  }
  const { gates = [], pairs = [], capacity = paths.length, pauses = [] } = rules;
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > paths.length) return null;
  const mark = (i, at) => Number.isInteger(i) && Number.isInteger(at) && at > 0 && at < trails[i]?.length;
  if (!Array.isArray(gates) || !Array.isArray(pairs) || !Array.isArray(pauses)) return null;
  // Gate marks list the beat residues on which entry is permitted.
  for (const gate of gates) {
    if (!Array.isArray(gate) || gate.length !== 3 || !mark(...gate) ||
      typeof gate[2] !== 'string' || !/^[01]{2,4}$/.test(gate[2]) || !gate[2].includes('1')) return null;
  }
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 4 || !mark(...pair) ||
        !mark(pair[2], pair[3]) || pair[0] === pair[2]) return null;
  }
  for (const pause of pauses) {
    if (!Array.isArray(pause) || pause.length !== 2 || !mark(...pause) ||
        pause[1] + 1 >= trails[pause[0]].length) return null;
  }
  const period = [1, 2, 3, 4, 6, 12].find(n => gates.every(([, , bits]) => n % bits.length === 0));
  const routes = trails.map(trail => trail.length - 1);
  return { width, height, trails, gates, pairs, capacity, pauses, period, routes, count: paths.length };
}

export function assemble(map) {
  return {
    code: '', beat: 0, at: map.trails.map(row => row[0]), steps: map.trails.map(() => 0),
    rest: 0, complete: false,
  };
}

export function signal(map, state, mask) {
  if (state.complete) return { error: 'done' };
  if (!Number.isInteger(mask) || mask < 0 || mask >= 1 << map.count) return { error: 'unknown' };
  const moving = state.steps.map((_, i) => Boolean(mask & 1 << i));
  if (moving.filter(Boolean).length > map.capacity) return { error: 'capacity' };
  const steps = state.steps.map((value, i) => value + Number(moving[i]));
  const at = map.trails.map((row, i) => row[steps[i]]);
  const beat = state.beat + 1;
  if (state.rest & mask) return { error: 'rest' };
  if (at.includes(undefined)) return { error: 'finish' };
  for (let i = 0; i < at.length; i++) {
    for (let j = i + 1; j < at.length; j++) {
      if (at[i] === at[j]) return { error: 'meet', i, j, tile: at[i] };
      if (at[i] === state.at[j] && at[j] === state.at[i]) return { error: 'pass', i, j };
    }
  }
  for (const [i, step, bits] of map.gates) {
    if (moving[i] && step === steps[i] && bits[state.beat % bits.length] === '0') return { error: 'gate', i };
  }
  for (const [i, a, j, b] of map.pairs) {
    const first = moving[i] && steps[i] === a;
    const second = moving[j] && steps[j] === b;
    if (first !== second) return { error: 'pair', i, j };
  }
  let rest = 0;
  for (const [i, step] of map.pauses) if (moving[i] && steps[i] === step) rest |= 1 << i;
  const complete = steps.every((n, i) => n === map.routes[i]);
  return { code: state.code + mask.toString(16), beat, at, steps, rest, complete };
}

export function replayParade(map, code, limit = 48) {
  if (!map || typeof code !== 'string' || code.length > limit || /[^a-f0-9]/.test(code)) return null;
  let state = assemble(map);
  for (const digit of code) {
    state = signal(map, state, parseInt(digit, 16));
    if (state.error) return null;
  }
  return state;
}

export function calls(map, state) {
  const children = [];
  for (let mask = (1 << map.count) - 1; mask >= 0; mask--) {
    const child = signal(map, state, mask);
    if (!child.error) children.push(child);
  }
  return children;
}

export function signature(map, state) {
  return state.steps.join('.') + '/' + state.rest + '/' + state.beat % map.period;
}

// Breadth first on positions, current gate phase and mandatory rests.
// Idling one beat is useful for waiting at a gate. A later copy of an
// identical configuration cannot improve on the earlier arrival.
export function shortMarch(map, state, limit = 48, budget = 5500) {
  const seen = new Set([signature(map, state)]);
  const queue = [state];
  let examined = 0;
  while (examined < queue.length && examined < budget) {
    const here = queue[examined++];
    if (here.complete && here.beat <= limit) return { best: here, examined };
    if (here.beat >= limit) continue;
    for (const next of calls(map, here)) {
      const id = signature(map, next);
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push(next);
    }
  }
  return { best: null, examined, limited: examined < queue.length };
}

export function callerAdvice(map, state, limit) {
  if (state.complete) return null;
  const result = shortMarch(map, state, limit);
  if (result.best) {
    return { type: 'send', mask: parseInt(result.best.code[state.beat], 16), finish: result.best.beat };
  }
  if (result.limited) return { type: 'limit' };
  for (let n = state.beat - 1; n > 0 && n >= state.beat - 5; n--) {
    const code = state.code.slice(0, n);
    if (shortMarch(map, replayParade(map, code), limit, 400).best) return { type: 'back', code };
  }
  return { type: 'back', code: '' };
}

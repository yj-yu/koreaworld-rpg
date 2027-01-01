import { LAST, FULL, SHIFT, LEFT, RIGHT, WAIT, gate, pairing } from './ladder.js';

// Seven stops, four phases and ten delivered bits. The earliest arrival at
// an identical (stop, phase, mask) dominates every subsequent arrival. A
// shortest path therefore fits in a bounded breadth-first traversal.
const PERIOD = 4;
const N = LAST + 1;
const COUNT = N * PERIOD * (FULL + 1);
const encode = (mask, spot, tick) => (mask * PERIOD + tick % PERIOD) * N + spot;

function options(site, spot, phase) {
  const position = { mask: 0, spot, tick: phase };
  const open = site.windows.filter(win => !gate(site, position, win));
  const pairs = [];
  for (const [i, a] of open.entries()) {
    for (const b of open.slice(i + 1)) {
      if (!pairing(site, [a, b])) pairs.push(a.bit | b.bit);
    }
  }
  const choices = pairs.concat(open.map(b => b.bit));
  if (spot > 0) choices.push(LEFT);
  if (spot < LAST) choices.push(RIGHT);
  choices.push(WAIT);
  return choices;
}

function unwind(last, from, action) {
  const path = [];
  while (from[last] !== last) {
    path.push(action[last]);
    last = from[last];
  }
  return path.reverse();
}

export function ladderPlan(site, pos) {
  if (pos.mask === FULL) return [];
  const choices = Array.from({ length: PERIOD * N }, (_, i) =>
    options(site, i % N, Math.floor(i / N)));
  const from = new Int32Array(COUNT).fill(-1);
  const action = new Int16Array(COUNT);
  const queue = new Uint16Array(COUNT);
  const start = encode(pos.mask, pos.spot, pos.tick);
  queue[0] = from[start] = start;
  let head = 0, tail = 1;
  for (let tick = pos.tick; head < tail && tick < SHIFT; tick++) {
    const stop = tail;
    while (head < stop) {
      const key = queue[head++];
      const mask = Math.floor(key / (PERIOD * N));
      const spot = key % N;
      for (const choice of choices[key % (PERIOD * N)]) {
        if (choice > 0 && (mask & choice)) continue;
        const nextMask = choice > 0 ? mask | choice : mask;
        const nextSpot = spot + Number(choice === RIGHT) - Number(choice === LEFT);
        const next = encode(nextMask, nextSpot, tick + 1);
        if (from[next] !== -1) continue;
        from[next] = key;
        action[next] = choice;
        if (nextMask === FULL) return unwind(next, from, action);
        queue[tail++] = next;
      }
    }
  }
  return null;
}

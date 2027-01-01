// Fictional lantern canals. Each bell advances both boats simultaneously.
// The two tides alternate even when the player waits at the bank.
export const winds = [
  ['위쪽', 'North'], ['오른쪽', 'East'], ['아래쪽', 'South'], ['왼쪽', 'West'], ['한 박자 쉬기', 'Wait'],
];
const offsets = [[0,-1],[1,0],[0,1],[-1,0],[0,0]];
export const canals = [
  {
    title: ['버들 개울', 'Willow brook'],
    text: ['바위로 한 등을 잠시 멈추고 다른 등을 옮기세요. 제 부두에 닿으면 그 자리에 머뭅니다.',
      'Use the rocks to stop one boat while the other moves. A boat stays put when it reaches its own dock.'],
    map: ['..#..', '.#...', '...#.', '..#..', '.....'],
    docks: [0, 24], depth: 6, sky: ['#b46757', '#274358'],
  },
  {
    title: ['두 물문', 'Tide gates'],
    text: ['첫 종에는 해 문만, 둘째 종에는 달 문만 열립니다. 기다리기로 다음 물때를 맞춰 보세요.',
      'The sun gate opens on the first beat, the moon gate on the second. Wait to switch the tide.'],
    map: ['..#..', '.#s#.', '.....', '.#m#.', '..#..'],
    docks: [3, 21], depth: 9, sky: ['#66528a', '#1c384c'],
  },
  {
    title: ['은하 굽이', 'Milky bend'],
    text: ['화살표 칸에서는 바람보다 물살이 셉니다. 기다려도 물살은 계속 흐릅니다.',
      'An arrow overrides the wind for that boat. Water keeps moving even when you wait.'],
    map: ['..>..', '.#s#.', '.^.v.', '.#m#.', '..<..'],
    docks: [20, 4], depth: 12, sky: ['#282d60', '#112b40'],
  },
];

export const keyOf = ({ a, b, phase }) => 2 * (25 * a + b) + phase;
export function finished(canal, { a, b }) {
  return a === canal.docks[0] && b === canal.docks[1];
}

export function tile(canal, id) {
  return canal.map[Math.floor(id / 5)][id % 5];
}

function flow(canal, position, dock, phase, gust) {
  if (position === dock) return position;
  const arrow = '^>v<'.indexOf(tile(canal, position));
  const [dx, dy] = offsets[arrow < 0 ? gust : arrow];
  const x = position % 5 + dx, y = Math.floor(position / 5) + dy;
  if (x < 0 || y < 0 || x > 4 || y > 4) return position;
  const id = x + y * 5;
  const bank = tile(canal, id);
  // A gate blocks entry only. A boat already inside can leave at either tide.
  if (bank === '#' || bank === 's' && phase || bank === 'm' && !phase) return position;
  return id;
}

export function sail(canal, state, gust) {
  if (!Number.isInteger(gust) || !winds[gust] || finished(canal, state)) return null;
  const { a, b, phase } = state;
  const nextA = flow(canal, a, canal.docks[0], phase, gust);
  const nextB = flow(canal, b, canal.docks[1], phase, gust);
  // No overtaking through the same cell or in opposite directions.
  if (nextA === nextB || nextA === b && nextB === a) return { a, b, phase: 1 - phase };
  return { a: nextA, b: nextB, phase: 1 - phase };
}

// Currents, dock locks and gates make the graph directed. Reverse search
// from both finish phases covers every opening and every off-course move.
const charts = new WeakMap();
export function chart(canal) {
  if (charts.has(canal)) return charts.get(canal);
  const incoming = Array.from({ length: 1250 }, () => []);
  const queue = [], openings = [];
  const distance = new Int16Array(incoming.length).fill(-1);
  for (let a = 0; a < 25; a++) for (let b = 0; b < 25; b++) {
    if (a === b || tile(canal, a) === '#' || tile(canal, b) === '#') continue;
    for (const phase of [0, 1]) {
      const state = { a, b, phase };
      const id = keyOf(state);
      if (finished(canal, state)) {
        distance[id] = 0;
        queue.push(id);
      } else {
        for (const gust of winds.keys()) incoming[keyOf(sail(canal, state, gust))].push(id);
        if (!phase && !canal.docks.includes(a) && !canal.docks.includes(b) &&
          tile(canal, a) === '.' && tile(canal, b) === '.') openings.push(state);
      }
    }
  }
  for (const id of queue) for (const prev of incoming[id]) {
    if (distance[prev] < 0) {
      distance[prev] = distance[id] + 1;
      queue.push(prev);
    }
  }
  const cost = state => distance[keyOf(state)];
  const starts = openings.filter(state => cost(state) >= canal.depth && cost(state) <= canal.depth + 3);
  const result = { cost, starts };
  charts.set(canal, result);
  return result;
}

export function regatta(book, index) {
  const canal = canals[index];
  const { starts, cost } = chart(canal);
  const initial = starts[book.orders[index].seed % starts.length];
  function forecast(state) {
    const left = cost(state);
    if (!left) return [];
    return winds.map((name, id) => {
      const next = sail(canal, state, id);
      const remaining = cost(next);
      return { name, id, next, remaining, ideal: remaining >= 0 && remaining === left - 1 };
    });
  }
  return { canal, initial, cost, forecast, par: cost(initial) };
}

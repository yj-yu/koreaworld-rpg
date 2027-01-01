const bits = {K:1, P:2, A:4, T:8, C:16};
const vectors = { '>':[1,0], '<':[-1,0], v:[0,1], '^':[0,-1], wait:[0,0] };
export const directions = Object.keys(vectors);
export const collected = (state, sign) => Boolean(state.items & bits[sign]);

export function board(spec) {
  const cells = spec.map.join('');
  const width = spec.map[0].length;
  const required = [...'KPAT'].filter(s => cells.includes(s));
  return {
    ...spec, cells, width, required,
    start: cells.indexOf('S'),
    goal: cells.indexOf('H')
  };
}

export function initial(b) {
  return { at:b.start, items:0, pads:b.padding, minute:0 };
}

export function complete(b, state) {
  return state.at === b.goal && b.required.every(sign => collected(state, sign));
}

export function opensIn(b, minute) {
  return (b.period + b.opening - (minute % b.period)) % b.period;
}

export function step(b, state, command) {
  if (!directions.includes(command)) return {error:'invalid'};
  if (complete(b, state)) return {error:'done'};
  const from = b.cells[state.at];
  if (directions.includes(from) && command !== 'wait' && command !== from) {
    return {error:'oneway'};
  }
  const [dx,dy] = vectors[command];
  const x = state.at % b.width + dx;
  const y = Math.floor(state.at / b.width) + dy;
  const target = b.map[y]?.[x];
  if (!target || target === '#') return {error:'wall'};
  const minute = state.minute + 1;
  if (b.deadline && minute > b.deadline && !collected(state,'T')) return {error:'late'};
  if (command === 'wait') return {state:{...state,minute}};
  if (target === 'G' && opensIn(b, minute)) return {error:'closed'};
  if (target === 'B' && !state.pads) return {error:'fragile'};
  const items = state.items | (bits[target] ?? 0);
  const gain = target === 'C' && !collected(state,'C') ? 2 : 0;
  const pads = state.pads + gain - Number(target === 'B');
  const at = y * b.width + x;
  return {state:{at, items, pads, minute}};
}

// Earlier arrivals dominate later arrivals at the same gate phase. Picking
// up the padding is a one-time action and therefore part of the visited key.
export function solve(b, start = initial(b)) {
  const queue = [{state:start, prev:null, command:null}];
  const seen = new Set();
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    const {state} = current;
    const key = [state.at, state.items, state.pads, state.minute % b.period].join('/');
    if (seen.has(key)) continue;
    seen.add(key);
    if (complete(b,state)) {
      const route = [];
      for (let q = current; q.prev; q = q.prev) route.push(q.command);
      return route.reverse();
    }
    for (const command of directions) {
      const next = step(b,state,command);
      if (next.state) queue.push({state:next.state,prev:current,command});
    }
  }
  return null;
}

export const limit = 150;
export function restore(b, draft) {
  const log = [];
  const states = [initial(b)];
  if (Array.isArray(draft?.log)) {
    for (const command of draft.log.slice(0,limit)) {
      const next = step(b,states.at(-1),command);
      if (!next.state) break;
      log.push(command);
      states.push(next.state);
    }
  }
  return {log,states};
}

export function grade(minutes, optimal) {
  return Math.max(10, 100 - 4 * Math.max(0,minutes - optimal));
}

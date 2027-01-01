// Four knobs on a model kiln. Heat is expressed in game marks.
// Banking retains one mark of residual heat for the next closed turn.
export const actions = ['bank', 'close', 'crack', 'open'];

export function fire(state, action) {
  const {heat, ember} = state;
  switch (action) {
    case 'bank': return {heat:heat + 2 + ember, ember:1};
    case 'close': return {heat:heat + ember, ember:0};
    case 'crack': return {heat:heat - 1, ember:0};
    case 'open': return {heat:heat - 2, ember:0};
    default: return null;
  }
}

export function kiln(level, shape, request) {
  const peak = 6 + ((shape.type + request.goal[0]) % 3);
  const rise = peak === 6 ? ['bank','close'] :
    peak === 7 ? ['bank','bank','crack'] :
    ['bank','bank','close','crack'];
  // Extend the drying and holding phases for thicker pieces.
  const preheat = ['bank','close','close'];
  const hold = Array(level).fill('close');
  const cool = Array(Math.floor(peak / 2)).fill('open');
  if (peak % 2 === 1) cool.unshift('crack');
  const cycle = [...preheat, ...rise, ...hold, ...cool];
  const riseEnd = preheat.length + rise.length;
  const soakEnd = riseEnd + hold.length;
  const goals = new Map();
  let state = {heat:0, ember:0};
  for (const [index, move] of cycle.entries()) {
    const turn = index + 1;
    state = fire(state, move);
    if (turn === 2 || turn === preheat.length || turn === riseEnd ||
        turn === soakEnd || turn === cycle.length ||
        (level === 1 && turn % 2 === 0)) goals.set(turn, state.heat);
  }
  return {peak, goals, turns:cycle.length, riseEnd, soakEnd, limit:9};
}

export function initial() {
  return {heat:0, ember:0, turn:0};
}

export function move(kiln, state, action) {
  if (state.turn >= kiln.turns) return null;
  const next = fire(state, action);
  if (!next || next.heat < 0 || next.heat > kiln.limit) return null;
  return {...next, turn:state.turn + 1};
}

export function onTrack(kiln, state) {
  const goal = kiln.goals.get(state.turn);
  if (goal != null && state.heat !== goal) return false;
  // Hold the glaze at peak in every turn of the soak, not just the last.
  return state.turn <= kiln.riseEnd || state.turn > kiln.soakEnd || state.heat === kiln.peak;
}

// Each turn has at most 20 possible states. Backtrack if a player enters
// a valid temperature from which the next checkpoint is unreachable.
export function schedule(kiln, state) {
  const cache = new Map();
  function search(here) {
    if (!onTrack(kiln, here)) return null;
    if (here.turn === kiln.turns) return [];
    const index = here.turn * 20 + here.heat * 2 + here.ember;
    if (cache.has(index)) return cache.get(index);
    for (const action of actions) {
      const next = move(kiln, here, action);
      if (!next) continue;
      const tail = search(next);
      if (tail) {
        const solution = [action, ...tail];
        cache.set(index, solution);
        return solution;
      }
    }
    cache.set(index, null);
    return null;
  }
  return search(state);
}

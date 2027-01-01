import { command, counterweights, readyToDrive, drop, exposed, packKey, room, skyline, waiting } from './engine.js';

// Reference truck cross sections, roof to floor. These are also a cheap
// fallback path on slow devices. '#' indicates the raised wheel boxes.
const plans = [
  ['HIJKK','DEFGG','AABCC'],
  ['JJKKL','FGHII','CCDDE','AABBE'],
  ['IJJKK','FFGHH','CDDEE','#AAB#'],
  ['JJKKL','GHHII','DDEEF','AABCC'],
  ['LLMMN','IIJKK','FFGHH','CCDEE','AA#BB'],
  ['KLMMN','KIIJJ','FFGHH','CDDEE','AA#BB'],
  ['LLMMN','IIJKK','FGGHH','CCDDE','#AAB#'],
  ['LLMMN','IJJKK','FFGHH','CDDEE','AAB##']
];

export function reference(move) {
  const seen = new Set('#');
  const keys = [];
  for (const row of [...(move.rows || plans[move.level])].reverse()) {
    for (const [x, id] of [...row].entries()) {
      if (seen.has(id)) continue;
      seen.add(id);
      const piece = move.pieces.find(p => p.id === id);
      const turned = piece.width !== row.lastIndexOf(id) - x + 1;
      keys.push(packKey({ id, x, turned }));
    }
  }
  return keys;
}

// Delivering an accessible item to its room never makes a future
// delivery harder. Only the choice of a parcel to stage needs branching.
function unpack(state, budget) {
  if (state.phase === 'done') return [];
  if (--budget.left < 0) return null;
  if (readyToDrive(state)) {
    const best = counterweights(state).filter(w => w.good)
      .sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset))[0];
    if (!best) return null;
    const key = 'd' + best.lane;
    const rest = unpack(command(state, key).state, budget);
    return rest ? [key, ...rest] : null;
  }
  const ready = exposed(state);
  const target = room(state);
  const direct = [...state.staged, ...ready].find(b => b.room === target);
  if (!direct && state.staged.length >= state.move.bays) return null;
  for (const box of direct ? [direct] : ready) {
    const key = 'u' + box.id;
    const rest = unpack(command(state, key).state, budget);
    if (rest) return [key, ...rest];
  }
  return null;
}

// Search from the current deck. Because every grid cell must be filled,
// a lowest open lane must receive a piece before any higher neighbour can
// bridge it. Use the leftmost such lane to avoid duplicate drop orders.
export function solve(state, limit = 700) {
  const budget = { left: limit };
  if (state.phase !== 'load') return unpack(state, budget);
  const preferred = reference(state.move);
  const visited = new Set();
  function search(current) {
    if (--budget.left < 0) return null;
    const pending = waiting(current);
    if (!pending.length) {
      if (current.move.backhaul) return unpack(current, budget);
      const next = command(current, 'go').state;
      const rest = next && unpack(next, budget);
      return rest ? ['go', ...rest] : null;
    }
    const key = current.deck.map(b => packKey(b) + b.y).sort().join();
    if (visited.has(key)) return null;
    visited.add(key);
    const heights = skyline(current);
    const x = heights.indexOf(Math.min(...heights));
    const choices = [];
    for (const p of pending) {
      for (const turn of p.turns ? [false, true] : [false]) {
        const result = drop(current, p.id, x, turn);
        if (!result.state) continue;
        const action = packKey(result.box);
        const priority = preferred.includes(action) ? 1000 : p.room * 100 + p.limit;
        choices.push({ action, priority, state: result.state });
      }
    }
    for (const choice of choices.sort((a, b) => b.priority - a.priority)) {
      const rest = search(choice.state);
      if (rest) return [choice.action, ...rest];
      if (budget.left < 0) break;
    }
    return null;
  }
  return search(state);
}

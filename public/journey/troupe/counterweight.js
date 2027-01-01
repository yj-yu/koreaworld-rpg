import { assemble, measure, rehang, validRig } from './balance.js';

// A hanging child's complete mass always acts at its anchor. Moving
// ornaments below that anchor cannot change the parent's balance. Solve
// each slat separately instead of taking a Cartesian product of rigs.
function key(ranks) {
  let k = 0;
  for (const r of ranks) k = 9 * k + r + 4;
  return k;
}

function unwind(nodes, index) {
  const steps = [];
  while (index > 0) {
    const node = nodes[index];
    steps.push({ id: node.id, to: node.to });
    index = node.previous;
  }
  return steps.reverse();
}

export function solveBar(rig, state, which) {
  const bar = rig.bars[which];
  if (!bar || !Number.isInteger(which) || !validRig(rig, state)) return null;
  const slots = bar.ids.map(id => rig.slots[id]);
  const initial = bar.ids.map(id => state[id]);
  const moment = ranks => ranks.reduce((sum, r, i) => sum + r * slots[i].mass, 0);
  // If two shortest routes exist, leave the widest gaps between
  // suspended bars. The solver still accepts every balanced arrangement.
  const separation = ranks => {
    const pins = ranks.filter((_, i) => slots[i].child !== null);
    return pins.length < 2 ? 0 : Math.max(...pins) - Math.min(...pins);
  };
  const nodes = [{ ranks: initial, previous: -1, depth: 0 }];
  let best = -1;
  const visited = new Set([key(initial)]);
  for (let i = 0; i < nodes.length; i++) {
    const { ranks, depth } = nodes[i];
    if (best !== -1 && depth > nodes[best].depth) break;
    if (moment(ranks) === 0) {
      if (best === -1 || separation(ranks) > separation(nodes[best].ranks)) best = i;
      continue;
    }
    if (best !== -1) continue;
    for (const [j, slot] of slots.entries()) {
      for (const to of slot.rail) {
        const other = ranks.indexOf(to);
        if (other === j || (other >= 0 && !slots[other].rail.includes(ranks[j]))) continue;
        const next = ranks.slice();
        if (other >= 0) next[other] = ranks[j];
        next[j] = to;
        const id = key(next);
        if (visited.has(id)) continue;
        visited.add(id);
        nodes.push({ previous: i, ranks: next, id: slot.id, to, depth: depth + 1 });
      }
    }
  }
  return best < 0 ? null : unwind(nodes, best);
}

export function rigRoute(rig, state) {
  if (!validRig(rig, state)) return null;
  const steps = [];
  for (let i = rig.bars.length - 1; i >= 0; i--) {
    const path = solveBar(rig, state, i);
    if (!path) return null;
    steps.push(...path);
  }
  return steps;
}

export function balanceBoard(rows) {
  const rig = assemble(rows);
  if (!rig) return null;
  const solution = rigRoute(rig, rig.initial);
  return solution?.length ? { rig, par: solution.length } : null;
}

export const limit = 96;
export function rigging(board) {
  const { rig, par } = board;
  const frames = [rig.initial.slice()];
  const actions = [];
  let cursor = 0;
  const here = () => frames[cursor];
  function change(id, to) {
    if (cursor === limit || measure(rig, here()).complete) return false;
    const state = rehang(rig, here(), id, to);
    if (!state) return false;
    actions.splice(cursor, Infinity, { id, to });
    frames.splice(cursor + 1, Infinity, state);
    cursor++;
    return true;
  }
  function seek(i) {
    if (!Number.isInteger(i) || i < 0 || i >= frames.length) return false;
    cursor = i;
    return true;
  }
  function report() {
    const result = measure(rig, here());
    const stars = !result.complete ? 0 : cursor === par ? 3 : cursor <= par + 2 ? 2 : 1;
    return { ...result, stars, cursor };
  }
  function hint() {
    const path = rigRoute(rig, here());
    if (!path || cursor + path.length > limit) return null;
    return path[0] || null;
  }
  return {
    rig, par, change, seek, hint,
    get state() { return here().slice(); },
    get report() { return report(); },
    get history() { return actions.map(action => ({ ...action })); },
    get moves() {
      return actions.slice(0, cursor).map(({ id, to }) => id.toString(36) + (to + 4)).join('');
    },
  };
}

export function restoreRig(board, moves) {
  if (!board || typeof moves !== 'string' || moves.length > 2 * limit || !/^(?:[0-9a-n][0-8])*$/.test(moves)) return null;
  const run = rigging(board);
  for (let i = 0; i < moves.length; i += 2) {
    if (!run.change(parseInt(moves[i], 36), Number(moves[i + 1]) - 4)) return null;
  }
  return run;
}

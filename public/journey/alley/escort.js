// The kitten waits for a call. It can only land where the adult stands.
// Check the light at arrival, the weather at take-off, just as for a
// pedestrian and an adult jump. The arrival turn is zero-based.
export function lit(pad, turn) {
  if (!pad.lamp) return true;
  const { period, phase, duration } = pad.lamp;
  return (turn + phase) % period < duration;
}

export function smallStep(block, from, to, wet) {
  if (from === to) return { error: 'together' };
  const path = block.edges[Number(wet)].get(from).get(to)?.path;
  if (!path || path.gap > (wet ? .92 : 1.42) ||
      path.b.y - path.a.y > .62 || path.a.y - path.b.y > .86) {
    return { error: 'tooSmall' };
  }
  return { path };
}

export function beckon(block, state, next, wet, busy) {
  const pad = block.byId.get(state.at);
  const step = smallStep(block, state.kitten, state.at, wet);
  if (step.error) return step;
  if (!lit(pad, next.turn)) return { error: 'unlit' };
  if (busy) return { error: 'busy' };
  next.kitten = state.at;
  if (next.kitten === block.guest.at) next.result = 'home';
  return { event: next.result ? 'nest' : 'follows', path: { ...step.path, kitten: true } };
}

// Relaxing weather, energy, lighting and visitors gives a minimum remaining
// turn count on the two-cat graph. Work backwards from the basket. A call
// has a predecessor only when both cats are now together. Descents are
// directional, so reversing the endpoints of a jump is not equivalent.
const memo = new WeakMap();
export function remaining(block) {
  if (memo.has(block)) return memo.get(block);
  const basket = block.guest.at;
  const pads = [...block.byId.keys()];
  const table = new Map(pads.map(id => [id, new Map()]));
  const queue = [];
  function add(adult, kitten, steps) {
    const row = table.get(adult);
    if (row.has(kitten)) return;
    row.set(kitten, steps);
    queue.push({ adult, kitten, steps });
  }
  add(basket, basket, 0);
  for (const { adult, kitten, steps } of queue) {
    for (const from of pads) {
      if (block.edges[0].get(from).get(adult).path) add(from, kitten, steps + 1);
      if (adult === kitten && smallStep(block, from, kitten, false).path) {
        add(adult, from, steps + 1);
      }
    }
  }
  const bound = state => table.get(state.at).get(state.kitten) ?? Infinity;
  memo.set(block, bound);
  return bound;
}

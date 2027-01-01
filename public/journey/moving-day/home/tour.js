// The line of service varies with the household. Each ordered errand must
// happen after its predecessor. Other stops can be made at any time.
export const errands = [
  { order: [1, 0], story: ['오븐에서 꺼낸 빵을 식탁으로 날라요.', 'Carry the bread from the oven to the table.'] },
  { order: [4, 1, 0], story: ['필름을 찾아 인화한 뒤 작업대에 펴 놓아요.', 'Find the film, print it and lay it on the desk.'] },
  { order: [3, 0, 1], story: ['흙을 가져다가 모종을 심고 허브를 돌봐요.', 'Fetch soil, plant the seedlings, then tend the herbs.'] },
  { order: [1, 0, 2], story: ['흙으로 그릇을 빚어 건조대에 올려요.', 'Get some clay, throw a bowl and leave it to dry.'] },
  { order: [3, 0, 1, 4], story: ['보물 상자에서 쪽지를 꺼내 두 책상을 거쳐 식탁까지 전해요.', 'Take a note from the treasure box past both desks to the snack table.'] },
  { order: [2, 1, 0, 3], story: ['천을 자르고 실을 골라 옷을 지은 뒤 걸어 두세요.', 'Cut the cloth, choose thread, sew the coat and hang it up.'] },
  { order: [5, 1, 2, 6], story: ['반납된 책을 검색하고 큰 책부터 작은 책까지 꽂아요.', 'Look up the returned books and shelve the large books before the little ones.'] },
  { order: [6, 0, 1, 3, 4], story: ['신발을 벗고 할머니와 식사한 뒤 차를 들고 소파로 가요.', 'Take off your shoes, meet Grandma, have dinner and take tea to the sofa.'] }
];

export const maxSteps = 384;

export function walkingPlan(stage, level, view) {
  if (!view.complete) throw new RangeError('Unfinished room');
  const { order, story } = errands[level];
  const { plan, items } = stage;
  const { cells, entry } = plan;
  const size = cells.length;
  const full = (1 << items.length) - 1;
  const needs = items.map(() => 0);
  for (let i = 1; i < order.length; i++) needs[order[i]] = 1 << order[i - 1];
  const stops = Array.from(cells, () => []);
  // Visit in dependency order, so a shared front can satisfy two errands
  // on a single step. Marking a stop early never removes a later option.
  for (const i of [...order, ...items.map((_, i) => i).filter(i => !order.includes(i))]) {
    for (const tile of view.parts[i].front) {
      if (view.previous[tile] >= 0) stops[tile].push(i);
    }
  }
  const edges = plan.neighbors.map(row => row.filter(tile => tile >= 0 && view.previous[tile] >= 0));
  function visit(tile, mask) {
    for (const i of stops[tile]) {
      if (needs[i] === 0 || (mask & needs[i])) mask |= 1 << i;
    }
    return mask;
  }
  const start = { tile: entry, mask: visit(entry, 0) };
  function arrived(state) {
    return state.mask === full && state.tile === entry;
  }
  function advance(state, tile) {
    if (!edges[state.tile].includes(tile) || arrived(state)) return null;
    return { tile, mask: visit(tile, state.mask) };
  }
  function replay(path) {
    if (!Array.isArray(path) || path.length > maxSteps) return null;
    let state = start;
    for (const tile of path) {
      state = advance(state, tile);
      if (!state) return null;
    }
    return state;
  }
  // A shortest walk can revisit the same tile with different completed
  // errands. The graph has at most cells * 2^items states (6272 at most).
  function route(state) {
    const source = state.mask * size + state.tile;
    const goal = full * size + entry;
    const parent = new Int32Array((full + 1) * size).fill(-1);
    const queue = [source];
    parent[source] = source;
    for (let head = 0; head < queue.length && parent[goal] === -1; head++) {
      const id = queue[head];
      const tile = id % size;
      const mask = Math.floor(id / size);
      for (const next of edges[tile]) {
        const key = visit(next, mask) * size + next;
        if (parent[key] !== -1) continue;
        parent[key] = id;
        queue.push(key);
      }
    }
    if (parent[goal] < 0) throw new Error('Unreachable stop in completed room');
    const path = [];
    for (let id = goal; id !== source; id = parent[id]) path.push(id % size);
    return path.reverse();
  }
  const minimum = route(start).length;
  return { minimum, edges, order, story, entry, stops, replay, arrived, advance, route };
}

export function visitSession(plan, raw, onChange) {
  let path = plan.replay(raw?.path) ? raw.path.slice() : [];
  let state = plan.replay(path);
  const replayed = plan.replay(raw?.best);
  let best = replayed && plan.arrived(replayed) ? raw.best.slice() : null;
  let active = raw?.active === true;
  function update() {
    if (plan.arrived(state) && (!best || path.length < best.length)) best = path.slice();
    onChange({ active, path: path.slice(), best });
  }
  return {
    get state() { return state; },
    get path() { return path; },
    get complete() { return plan.arrived(state); },
    get active() { return active; },
    get bonus() { return best ? Math.max(2, 10 - (best.length - plan.minimum)) : 0; },
    get record() { return best?.length ?? null; },
    show(visible) {
      active = visible;
      update();
    },
    walk(tile) {
      const next = plan.advance(state, tile);
      if (!next || path.length >= maxSteps) return false;
      path = [...path, tile];
      state = next;
      update();
      return true;
    },
    rewind(index) {
      if (!Number.isInteger(index) || index < 0 || index >= path.length) return;
      path = path.slice(0, index);
      state = plan.replay(path);
      update();
    }
  };
}

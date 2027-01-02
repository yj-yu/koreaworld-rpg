// Each pair of measured radii bounds a conical frustum. All bands have
// the same height. Keep the factor pi / 3 out of both sides of the ratio.
function slice(a, b, t) {
  const r = a + (b - a) * t;
  return t * (a * a + a * r + r * r);
}

export function volume(shape, level = 1) {
  let sum = 0;
  for (let i = 1; i < shape.length; i++) {
    const t = Math.max(0, Math.min(1, level * (shape.length - 1) - i + 1));
    sum += slice(shape[i - 1], shape[i], t);
  }
  return sum;
}

export function line(shape, fraction) {
  if (fraction <= 0) return 0;
  if (fraction >= 1) return 1;
  const target = fraction * volume(shape);
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (volume(shape, mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const services = [
  {
    name: ['아침 보리차', 'Barley tea'],
    rule: ['아침 산책을 마친 세 손님에게 보리차를 나눠 주세요. 어느 그릇으로든 옮길 수 있어요.',
      'Share breakfast tea among three walkers. Pour between any two vessels.'],
    end: ['산책길에 주운 은행잎 세 장을 찻상 위에 남겨 두셨네요.', 'The walkers left three golden ginkgo leaves on the tray.'],
    color: '#ffbd54', depth: 4,
  },
  {
    name: ['창가의 매실차', 'Plum tea'],
    rule: ['좁은 창가에 찻상이 길게 놓여 있어요. 바로 옆 그릇끼리만 옮기세요.',
      'The windowsill is narrow. Pour only between neighbours in the row.'],
    end: ['비가 그쳐 창을 열었더니 매실 향이 골목으로 번집니다.', 'Rain lifts. The scent of plums drifts through the window.'],
    color: '#c6de78', depth: 7,
  },
  {
    name: ['달맞이 오미자차', 'Berry tea'],
    rule: ['돌림상은 한쪽으로만 돌아갑니다. A → B → C → D → A 순서로 이웃에게만 따르세요.',
      'The round tray turns one way. Pour only to the next vessel in A → B → C → D → A.'],
    end: ['네 그릇에 비친 달이 한 바퀴 돌아 제자리로 돌아왔어요.', 'Four reflections of the moon have made a full turn.'],
    color: '#ff818a', depth: 10,
  },
];

export function pour(game, state, from, to) {
  if (![from, to].every(i => Number.isInteger(i) && i >= 0 && i < 4) || from === to) return null;
  if (game.mode === 1 && Math.abs(from - to) !== 1) return null;
  if (game.mode === 2 && (from + 1) % 4 !== to) return null;
  const amount = Math.min(state[from], game.cap[to] - state[to]);
  if (amount <= 0) return null;
  const next = state.slice();
  next[from] -= amount;
  next[to] += amount;
  return next;
}

export function moves(game, state) {
  const list = [];
  for (let from = 0; from < 4; from++) {
    for (let to = 0; to < 4; to++) {
      const next = pour(game, state, from, to);
      if (next) list.push({ from, to, next, amount: state[from] - next[from] });
    }
  }
  return list;
}

const key = state => state.join('/');
export const ready = (game, state) => key(state) === key(game.goal);

// Filling to the brim is not reversible. Construct goals by forward
// traversal and find recovery paths by traversing the actual incoming edges.
function pourGraph(cap, mode) {
  const start = [cap[0], 0, 0, 0];
  const game = { cap, mode, start };
  const nodes = [{ state: start, distance: 0, incoming: [] }];
  const index = new Map([[key(start), nodes[0]]]);
  for (const node of nodes) {
    for (const move of moves(game, node.state)) {
      let target = index.get(key(move.next));
      if (!target) {
        target = { state: move.next, distance: node.distance + 1, incoming: [] };
        nodes.push(target);
        index.set(key(move.next), target);
      }
      target.incoming.push({ node, move });
    }
  }
  return { game, nodes, index };
}

const cache = new Map();
export function service(orders, mode) {
  const recipe = services[mode];
  const sizes = orders.map(({ form }) => Math.round(volume(form.shape) * form.height / 18000));
  // A is a house pitcher. B, C and D are small, medium and large
  // editions of the venue's three commissions, measured in ladles.
  const cap = [11 + orders[0].seed % 5, 3 + sizes[0] % 2, 5 + sizes[1] % 2, 7 + sizes[2] % 3];
  const id = key(cap) + '/' + mode;
  if (!cache.has(id)) {
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    cache.set(id, pourGraph(cap, mode));
  }
  const { game, nodes, index } = cache.get(id);
  const candidates = nodes.filter(n => n.state.slice(1).every(Boolean));
  const pool = candidates.length ? candidates : nodes.slice(1);
  const best = Math.min(...pool.map(n => Math.abs(n.distance - recipe.depth)));
  const choices = pool.filter(n => Math.abs(n.distance - recipe.depth) === best);
  const goal = choices[orders[0].seed % choices.length];
  const hints = new Map([[goal, { left: 0 }]]);
  const queue = [goal];
  for (const node of queue) {
    for (const { node: prev, move } of node.incoming) {
      if (hints.has(prev)) continue;
      hints.set(prev, { left: hints.get(node).left + 1, move });
      queue.push(prev);
    }
  }
  return {
    ...game, recipe, goal: goal.state, par: goal.distance,
    hint: state => hints.get(index.get(key(state))),
  };
}

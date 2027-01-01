// A sign either targets one exit or points everyone the same way.
// A shared sign occupies its whole fork. An individual sign consumes
// one slot and can coexist with one for a different exit.
export function signKey(node, goal, to) {
  return node + '.' + goal + '.' + to;
}

export function signsAt(signs, node) {
  return signs.filter(s => s.node === node);
}

export function readSign(key) {
  if (typeof key !== 'string' || !/^(0|[1-9]\d?)\.(all|0|[1-9]\d?)\.(0|[1-9]\d?)$/.test(key)) return null;
  const [node, goal, to] = key.split('.');
  return { node: Number(node), goal: goal === 'all' ? goal : Number(goal), to: Number(to) };
}

export function edit(board, signs, key) {
  if (typeof key === 'string' && /^clear\.(0|[1-9]\d?)$/.test(key)) {
    const node = Number(key.slice(6));
    const next = signs.filter(s => s.node !== node);
    return next.length === signs.length ? { error: 'empty' } : { signs: next };
  }
  const sign = readSign(key);
  if (!sign || !board.forks.includes(sign.node) ||
      !board.outgoing[sign.node].some(e => e.to === sign.to) ||
      (sign.goal !== 'all' && !board.goals.includes(sign.goal))) return { error: 'invalid' };
  const group = signsAt(signs, sign.node);
  const previous = group.find(s => s.goal === sign.goal);
  if (previous?.to === sign.to) return { error: 'same' };
  if (previous) return { signs: signs.map(s => s === previous ? sign : s) };
  if (group.length && (sign.goal === 'all' || group.some(s => s.goal === 'all'))) return { error: 'mixed' };
  if (group.length >= board.capacity[sign.node]) return { error: 'slots' };
  if (signs.length >= board.budget) return { error: 'budget' };
  return { signs: [...signs, sign] };
}

export function trace(board, signs, hold, index) {
  const rider = board.riders[index];
  const start = rider.offset + (hold && index === 0 ? 30 : 0);
  let node = rider.start;
  let time = start;
  const seen = new Set();
  const steps = [];
  function stop(reason, blocked = null) {
    return { rider, index, steps, start, node, time, reason, blocked };
  }
  for (;;) {
    if (time > rider.due) return stop('late');
    if (node === rider.goal) return stop('arrived');
    if (seen.has(node)) return stop('loop');
    seen.add(node);
    const choices = board.outgoing[node];
    if (!choices.length) return stop('wrong');
    let edge = choices[0];
    if (choices.length > 1) {
      const sign = signs.find(s => s.node === node && (s.goal === 'all' || s.goal === rider.goal));
      if (!sign) return stop('unsigned');
      edge = choices.find(e => e.to === sign.to);
    }
    if (rider.stepFree && edge.stairs) return stop('stairs', edge);
    if (edge.closes != null && time > edge.closes) return stop('closed', edge);
    steps.push({ edge, depart: time, arrive: time + edge.duration });
    time += edge.duration;
    node = edge.to;
  }
}

export function simulate(board, signs, hold) {
  const paths = board.riders.map((_, i) => trace(board, signs, hold, i));
  const reached = paths.filter(p => p.reason === 'arrived').length;
  return {
    paths, reached, done: reached === paths.length,
    seconds: Math.max(...paths.map(p => p.time))
  };
}

// Extending the current layout cannot change a decision already made.
// Only an unsigned fork can advance a stranded rider. Branch on that
// rider's exit and a shared arrow, without trying arbitrary sign orders.
function search(board, signs, hold, limit, measure) {
  let best = null;
  let minimum = Infinity;
  function visit(current, keys) {
    const report = simulate(board, current, hold);
    if (report.done) {
      minimum = Math.min(minimum, current.length);
      if (current.length <= limit && (!best || report.seconds < best.seconds ||
        (report.seconds === best.seconds && keys.length < best.keys.length))) {
        best = { seconds: report.seconds, keys };
      }
      return;
    }
    const canImproveTime = current.length < limit && (!best || report.seconds < best.seconds ||
      (report.seconds === best.seconds && keys.length + 1 < best.keys.length));
    const canReduceStock = measure && current.length + 1 < minimum;
    if (current.length === board.budget || (!canImproveTime && !canReduceStock)) return;
    if (report.paths.some(p => p.reason !== 'arrived' && p.reason !== 'unsigned')) return;
    const waiting = report.paths.find(p => p.reason === 'unsigned');
    const scopes = board.goals.length > 1 ? ['all', waiting.rider.goal] : ['all'];
    for (const goal of scopes) {
      for (const edge of board.outgoing[waiting.node]) {
        const key = signKey(waiting.node, goal, edge.to);
        const next = edit(board, current, key);
        if (next.signs) visit(next.signs, [...keys, key]);
      }
    }
  }
  visit(signs, []);
  return { best, minimum };
}

export function solve(board, signs, hold) {
  return search(board, signs, hold, board.budget, false).best;
}

export function survey(board, hold) {
  const stock = board.forks.reduce((sum, node) => sum + board.capacity[node], 0);
  return search({ ...board, budget: stock }, [], hold, board.budget, true);
}

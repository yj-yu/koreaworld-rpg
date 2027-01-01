import { choice } from './day.js';
import { checkpoint } from './lessons.js';

// This solver looks for the current skill, not the end of the street.
// Candidate moves are exactly the controls available in the drill.
// The earliest success is optimal because every action costs one turn.
function candidates(lesson, state) {
  const actions = [...lesson.actions];
  for (const [id, move] of lesson.block.edges[0].get(state.at)) {
    if (move.path || lesson.block.edges[1].get(state.at).get(id).path) actions.push(id);
  }
  return actions;
}

function signature(s) {
  return [s.at, s.turn, s.energy, s.trust, s.kitten, s.found, s.used, s.pump].join('/');
}

const answers = new WeakMap();
function remember(lesson, state, result) {
  const cache = answers.get(lesson);
  if (cache.size >= 128) cache.clear();
  cache.set(signature(state), result);
  return result;
}

export function drillRoute(lesson, start) {
  const { block, prefix, budget, reach } = lesson;
  if (reach({ block, state: start })) return [];
  const limit = prefix.length + budget;
  if (start.result || start.turn >= limit) return null;
  if (!answers.has(lesson)) answers.set(lesson, new Map());
  const cached = answers.get(lesson).get(signature(start));
  if (cached !== undefined) return cached?.slice() ?? null;
  const queue = [{ state: start, path: [] }];
  const added = new Set();
  for (const { state, path } of queue) {
    for (const key of candidates(lesson, state)) {
      const { next } = choice(block, state, key);
      if (!next) continue;
      if (reach({ state: next, block })) {
        const route = [...path, key];
        remember(lesson, start, route.slice());
        return route;
      }
      if (next.result || next.turn >= limit) continue;
      const id = signature(next);
      if (added.has(id)) continue;
      added.add(id);
      queue.push({ state: next, path: [...path, key] });
    }
  }
  return remember(lesson, start, null);
}

export function practice(lesson, onFinish = () => {}) {
  const { block, budget, reach } = lesson;
  const origin = checkpoint(lesson);
  let events = [], index = 0, guided = false, tip = null;
  const current = () => index ? events[index - 1].next : origin;
  const met = () => reach({ block, state: current() });
  const over = () => met() || index >= budget || !!current().result;
  function evaluate() {
    tip = null;
    if (met()) onFinish({ id: lesson.id, turns: index, guided });
  }
  function play(key) {
    if (over()) return { error: 'schoolOver' };
    if (!lesson.actions.includes(key) && !block.byId.has(key)) return { error: 'missing' };
    const prev = current();
    const attempt = choice(block, prev, key);
    if (attempt.error) return attempt;
    events.splice(index, events.length - index, { key, ...attempt, prev });
    index++;
    evaluate();
    return attempt;
  }
  function move(delta) {
    if (index + delta < 0 || index + delta > events.length) return false;
    index += delta;
    evaluate();
    return true;
  }
  function restart() {
    index = 0;
    events = [];
    guided = false;
    tip = null;
  }
  function hint() {
    if (over()) return null;
    const path = drillRoute(lesson, current());
    if (!path) {
      tip = { back: true };
      return tip;
    }
    guided = true;
    tip = { key: path[0], turns: path.length };
    return tip;
  }
  return {
    lesson, block, play, restart, hint,
    back: () => move(-1),
    forward: () => move(1),
    get tip() { return tip; },
    get guided() { return guided; },
    get state() { return current(); },
    get last() { return events[index - 1]; },
    get used() { return index; },
    get canForward() { return index < events.length; },
    get complete() { return met(); },
    get over() { return over(); },
    get steps() { return events.slice(0, index); },
  };
}

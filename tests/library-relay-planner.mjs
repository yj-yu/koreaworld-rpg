// Independent route oracle. Model books as a list of statuses, enumerate
// subsets as arrays and relax a graph backwards from the home branch.
import assert from 'node:assert/strict';
import { dispatch, shifts } from '../public/journey/library-relay/dispatch.js';
import { handoff, packRun, planner, resumeRun, startRun } from '../public/journey/library-relay/run.js';

function graph(route) {
  const nodes = new Map();
  function insert(at, books, previous, selection) {
    const id = at + ':' + books.join('');
    if (nodes.has(id)) return nodes.get(id);
    const done = books.every(stage => stage === 2);
    // One rank per pickup and delivery, plus the return if required.
    const rank = books.reduce((a, b) => a + b, 0) + Number(done && at === 0);
    const example = previous ? [...previous.example, [at, selection]] : [];
    const node = { at, books, rank, done, example, edges: [] };
    nodes.set(id, node);
    return node;
  }

  insert(0, route.orders.map(() => 0));
  for (const node of nodes.values()) {
    if (node.done && node.at === 0) continue;
    for (const [at, stop] of route.stops.entries()) {
      const books = node.books.slice();
      let unloads = 0;
      const subsets = [[]];
      for (const [id, order] of route.orders.entries()) {
        if (order.to === at && books[id] === 1) {
          books[id] = 2;
          unloads++;
        }
        if (order.from === at && books[id] === 0)
          subsets.push(...subsets.map(ids => [...ids, id]));
      }
      const remaining = books.filter(stage => stage === 1).length;
      const prev = route.stops[node.at];
      const length = Math.sqrt((stop.x - prev.x) ** 2 + (stop.z - prev.z) ** 2);
      for (const ids of subsets) {
        if (ids.length + remaining > route.capacity) continue;
        if (!ids.length && !unloads && !(node.done && at === 0)) continue;
        const selection = ids.reduce((n, id) => n + 2 ** id, 0);
        const target = insert(at, books.map((stage, id) => ids.includes(id) ? 1 : stage), node, selection);
        assert.ok(node.rank < target.rank);
        node.edges.push({ target, selection, length });
      }
    }
  }
  return [...nodes.values()].sort((a, b) => b.rank - a.rank);
}

function verify(route) {
  const hint = planner(route);
  const quick = planner(route,"visits");
  const nodes = graph(route);
  for (const node of nodes) {
    const state = resumeRun(route, { v: 1, key: route.key, log: node.example });
    assert.ok(state);
    assert.equal(state.at, node.at);
    const expected = stage => node.books.reduce((mask, value, id) => value === stage ? mask + 2 ** id : mask, 0);
    assert.equal(state.bag, expected(1));
    assert.equal(state.delivered, expected(2));
    const plan = hint(state);
    if (node.done && node.at === 0) {
      node.cost = node.visits = node.fast = node.fastDistance = 0;
      assert.deepEqual(plan, { metres: 0, visits: 0, move: null });
      continue;
    }
    node.fast = 1 + Math.min(...node.edges.map(edge=>edge.target.fast));
    const quickest = node.edges.filter(edge=>edge.target.fast+1 === node.fast);
    node.fastDistance = Math.min(...quickest.map(edge=>edge.target.fastDistance+edge.length));
    const speedy = quick(state);
    assert.equal(speedy.visits,node.fast);
    assert.ok(Math.abs(speedy.metres-node.fastDistance)<1e-6);
    node.cost = Math.min(...node.edges.map(edge => edge.length + edge.target.cost));
    const shortest = node.edges.filter(edge => edge.length + edge.target.cost <= node.cost + 1e-6);
    node.visits = 1 + Math.min(...shortest.map(edge => edge.target.visits));
    assert.ok(Math.abs(plan.metres - node.cost) <= 1e-6);
    assert.equal(plan.visits, node.visits);
    assert.ok(shortest.some(edge => edge.target.at === plan.move.at &&
      edge.selection === plan.move.take && edge.target.visits + 1 === node.visits));
    const { at, take } = plan.move;
    const next = handoff(route, state, route.stops[at], at, take);
    assert.equal(next.error, undefined);
    assert.equal(hint(next).visits, plan.visits - 1);
  }
  return nodes.length;
}

const layout = pairs => pairs.map(([x, z], i) => ({ name: 'Branch ' + i, x, z }));
const square = layout([[0, 0], [-100, 0], [100, 0], [0, 100], [0, -100]]);
const scattered = layout([[-500, 900], [800, 900], [240, -172], [-300, 120], [-170, -710]]);
let checks = 0;
for (const rows of [square, scattered]) {
  for (const mode of Object.keys(shifts)) checks += verify(dispatch(rows, rows[0], mode));
}

// Malformed saves cannot choose a mode by array-to-string coercion or
// inject indexes which wrap around to a valid bit in JavaScript.
assert.equal(dispatch(square, square[0], ['festival']), null);
const route = dispatch(square, square[0], 'exchange');
const start = startRun();
const picked = handoff(route, start, square[0], 0, 1);
const save = packRun(route, picked);
for (const bad of [null, false, 1.5, -1, 2 ** 32 + 1, '1', {}, [], NaN, Infinity]) {
  assert.equal(resumeRun(route, { ...save, log: [[0, bad]] }), null);
  assert.equal(resumeRun(route, { ...save, log: [[0, 1], [bad, 2]] }), null);
}
for (const log of [[[0, 1], [1, 2], [0, 0], [1, 2]], [[0, 1], [1, 2], [0, 1]]])
  assert.equal(resumeRun(route, { ...save, log }), null);
for (const field of [{ key: 'exchange' }, { v: 2 }, { log: [[0, 1], null] }])
  assert.equal(resumeRun(route, { ...save, ...field }), null);

const copy = resumeRun(route, { ...save, metres: -5, delivered: route.full, bag: 0 });
save.log[0][1] = 0;
assert.deepEqual(copy, picked);
copy.log[0][1] = 2;
assert.deepEqual(picked.log, [[0, 1]]);
assert.deepEqual(start, startRun());
console.log('Library relay optimal states verified', checks);

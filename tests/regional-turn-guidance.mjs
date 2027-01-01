import assert from 'node:assert/strict';
import test from 'node:test';
import { guideTurn, createTurnGuide } from '../public/traffic-ext/turn-rules/guidance.js';
import { PAIR } from '../public/traffic-ext/turn-rules/resolve.js';

const edge = (id, u, v, dx1, dz1, dx0 = dx1, dz0 = dz1) => ({ id, u, v, dx1, dz1, dx0, dz0, L: 100 });
const incoming = edge(1, 0, 2, 0, -1);
const straight = edge(2, 2, 3, 0, -1);
const right = edge(3, 2, 4, 1, 0);
const left = edge(4, 2, 5, -1, 0);
const back = edge(5, 2, 0, 0, 1);

function keys(xs) { return xs.map(e => e.id); }

test('regional guidance keeps legal exits deterministic and does not mutate candidates', () => {
  const exits = [left, right, straight];
  const before = exits.slice();
  const result = guideTurn(incoming, exits, new Set());
  assert.equal(result.status, 'ok');
  assert.deepEqual(keys(result.exits), [2, 3, 4]);
  assert.deepEqual(exits, before);
  assert.deepEqual(result.blocked, []);
  assert.equal(result.exits[0], straight);
  assert.equal(result.exits[1], right);
});

test('surveyed restrictions and temporary works closures are both obeyed', () => {
  const restrictions = new Set([incoming.id * PAIR + straight.id]);
  const temporary = new Set([incoming.id * PAIR + right.id]);
  const result = guideTurn(incoming, [straight, right, left], restrictions, { temporary });
  assert.equal(result.status, 'ok');
  assert.deepEqual(keys(result.exits), [4]);
  assert.deepEqual(keys(result.blocked), [2, 3]);
});

test('a prohibited U-turn is never offered, even when it is the only candidate', () => {
  const result = guideTurn(incoming, [back], new Set());
  assert.equal(result.status, 'closed');
  assert.deepEqual(result.exits, []);
  assert.deepEqual(keys(result.blocked), [5]);
  assert.equal(result.fallback, false);
  assert.deepEqual(keys(guideTurn(incoming, [back], new Set(), { allowUTurn: true }).exits), [5]);
});

test('a stale or detached arrival returns a safe empty result', () => {
  assert.deepEqual(guideTurn({ ...incoming, dead: true }, [straight], new Set()), { status: 'no-arrival', exits: [], blocked: [], fallback: false });
  assert.deepEqual(guideTurn(incoming, [{ ...straight, u: 99 }], new Set()).exits, []);
});

test('loader guide reads live restrictions without taking ownership of them', () => {
  const graph = { tb: new Set([incoming.id * PAIR + right.id]) };
  const guide = createTurnGuide(graph);
  assert.deepEqual(keys(guide(incoming, [straight, right]).exits), [2]);
  graph.tb.clear();
  assert.deepEqual(keys(guide(incoming, [straight, right]).exits), [2, 3]);
});

console.log('[PASS] regional turn guidance: restrictions, temporary works closures and safe detours');

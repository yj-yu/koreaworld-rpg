// node tests/alley-pursuit.mjs
// A patrol following the player into an alley uses the cost to the player's road.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPursuit } from '../public/traffic-ext/pursuit.js';
import { segProj } from '../src/streamer.js';

function road(u, v) {
  const [x, z] = u, [xx, zz] = v;
  return { id: [u, v].join('>'), u, v, w: 4, L: Math.hypot(xx - x, zz - z), ly: { k: 0 }, pts: [x, z, xx, zz] };
}

function next(from, roads) {
  const alleys = { ver: 1, joins: (a, b) => a.v === b.u };
  const nearRoads = (x, z, visit) => roads.forEach(visit);
  const ctx = [];
  ctx[2] = () => 0; // heightAt
  ctx[5] = {}; // wanted settings
  ctx[10] = segProj;
  ctx[22] = []; // patrols
  ctx[26] = () => 0; // clock
  ctx[30] = nearRoads;
  ctx[31] = () => alleys;
  const pursuit = createPursuit(ctx);
  pursuit.frame(1 / 30, 60, 0, 0, 1, { speed: 8, yaw: 0 });
  const turn = pursuit.next(from);
  pursuit.dispose();
  return turn;
}

const start = [0, 0], end = [40, 0], other = [80, 0];
const entry = road([-40, 0], start), goal = road(end, other);

function detour(height) {
  const a = [0, height], b = [40, height];
  return [road(start, a), road(a, b), road(b, end)];
}

test('the 40 m alley beats the 240 m detour in either road order', () => {
  const direct = road(start, end), around = detour(100);
  assert.equal(next(entry, [entry, direct, ...around, goal]), direct);
  assert.equal(next(entry, [entry, ...around, direct, goal]), direct);
  assert.equal(next(entry, [entry, ...around, goal]), around[0]);
});

test('the 1200 m search limit includes every approach road', () => {
  const exact = detour(580);
  assert.equal(next(entry, [entry, ...exact, goal]), exact[0]);
  assert.equal(next(entry, [entry, ...detour(581), goal]), null);
});

test('the reverse target is also a destination, without charging its full length', () => {
  const reverse = road(other, end), endward = road(end, other);
  reverse.ly.rev = endward;
  endward.ly.rev = reverse;
  const corner = [80, 1200], from = road([120, 1200], corner), approach = road(corner, other);
  assert.equal(next(from, [from, approach, endward, reverse]), approach);
});

test('the 60 m cost of reversing also counts toward the limit', () => {
  for (const distance of [1140, 1141]) {
    const corner = [40, -distance], from = road(end, corner), back = road(corner, end);
    from.ly.rev = back;
    back.ly.rev = from;
    assert.equal(next(from, [from, back, goal]), distance === 1140 ? back : null);
  }
});

test('a malformed length cannot undercut a valid route', () => {
  const around = detour(100);
  for (const length of [-100, NaN, Infinity]) {
    const broken = { ...road(start, end), L: length };
    assert.equal(next(entry, [entry, ...around, broken, goal]), around[0]);
  }
});

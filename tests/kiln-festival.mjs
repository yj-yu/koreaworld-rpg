import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { guild } from '../public/journey/kiln/ledger.js';
import { shelves, archive } from '../public/journey/kiln/journal/archive.js';
import { canals, chart, regatta, sail } from '../public/journey/kiln/festival/canal.js';
import { replay, fleet, steer, maximum } from '../public/journey/kiln/festival/voyage.js';
import { lights } from '../public/journey/kiln/festival/lights.js';

// Forward breadth first search with an independent transition function.
function move(map, docks, pair, tide, direction) {
  const result = pair.map((at, side) => {
    if (at === docks[side]) return at;
    const current = '^>v<'.indexOf(map[at]);
    const change = [-5, 1, 5, -1, 0][current === -1 ? direction : current];
    const there = at + change;
    if (there < 0 || there >= 25 || map[there] === '#' || map[there] === 'ms'[tide]) return at;
    if (Math.abs(there % 5 - at % 5) > 1) return at;
    return there;
  });
  if (result[0] === result[1] || result[0] === pair[1] && result[1] === pair[0]) return pair;
  return result;
}

function shortest(canal, start) {
  const map = canal.map.join('');
  const queue = [[[start.a, start.b], 0]];
  const seen = new Set();
  for (const [pair, depth] of queue) {
    const phase = depth % 2;
    if (pair.every((n, i) => n === canal.docks[i])) return depth;
    const id = pair.join('/') + '-' + phase;
    if (seen.has(id)) continue;
    seen.add(id);
    for (let direction = 0; direction < 5; direction++) {
      queue.push([move(map, canal.docks, pair, phase, direction), depth + 1]);
    }
  }
  return Infinity;
}

let starts = 0, transitions = 0, venues = 0, restored = 0;
for (const canal of canals) {
  const map = canal.map.join('');
  const planner = chart(canal);
  assert.ok(planner.starts.length > 10);
  for (const start of planner.starts) {
    assert.equal(shortest(canal, start), planner.cost(start));
    starts++;
  }
  for (let a = 0; a < 25; a++) for (let b = 0; b < 25; b++) {
    if (a === b || map[a] === '#' || map[b] === '#') continue;
    for (const phase of [0, 1]) for (let wind = 0; wind < 5; wind++) {
      const next = sail(canal, { a, b, phase }, wind);
      if (a === canal.docks[0] && b === canal.docks[1]) {
        assert.equal(next, null);
        continue;
      }
      assert.deepEqual([next.a, next.b], move(map, canal.docks, [a, b], phase, wind));
      assert.equal(next.phase, 1 - phase);
      assert.notEqual(next.a, next.b);
      transitions++;
    }
  }
}

for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  const records = new Map();
  const storage = { getItem: key => records.get(key) ?? null, setItem: (k, v) => records.set(k, v) };
  const registry = guild(rows, storage);
  for (const origin of rows.keys()) {
    const book = registry.visit(origin);
    const visit = () => archive(storage, book, 'festival', fleet);
    const session = visit();
    for (const [index, run] of session.data.runs.entries()) {
      const race = regatta(book, index);
      let now = run;
      for (let i = 0; i < race.par; i++) {
        const live = replay(race, now.line);
        const action = race.forecast(live.state).find(q => q.ideal);
        assert.ok(action);
        now = steer(race, now, action.id);
      }
      assert.ok(replay(race, now.line).done);
      assert.equal(now.best.length, race.par);
      assert.equal(steer(race, now, 4), null);
      const prev = steer(race, now, 'undo');
      assert.deepEqual(steer(race, prev, 'redo'), now);
      assert.equal(steer(race, prev, 4).redo, '');
      session.data.runs[index] = prev;
      assert.equal(session.commit(), 'saved');
      const restoredRun = visit().data.runs[index];
      assert.deepEqual(restoredRun, prev);
      assert.deepEqual(steer(race, restoredRun, 'redo'), now);
      restored++;
      assert.equal(steer(race, now, 'reset').best, now.best);
      assert.equal(replay(race, '4'.repeat(maximum + 1)), null);
      assert.equal(replay(race, 'X'), null);
      const bad = fleet.fresh();
      bad.runs[index] = { ...prev, best: '' };
      assert.throws(() => fleet.decode(book, bad));
    }
    venues++;
  }
}

const row = { x: 0, z: 0, name: 'Lanterns' };
const book = guild([row], null).visit(0);
const shelf = shelves(null);
const initial = lights(book, shelf);
assert.equal(initial.earned.length, 0);
assert.ok(initial.temporary);
assert.equal(new Set(initial.collected.map(item => item.group)).size, 7);
console.log('[PASS] Festival', venues, 'venues,', starts, 'starts,', transitions, 'moves,', restored, 'restored races');

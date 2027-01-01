import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { achievements } from '../public/journey/library-relay/achievements.js';
import { dispatch, shifts } from '../public/journey/library-relay/dispatch.js';
import { createJournal, RECORD_LIMIT } from '../public/journey/library-relay/journal.js';
import { handoff, planner, startRun, terminal } from '../public/journey/library-relay/run.js';

const progress = records => Object.fromEntries(achievements(records).map(b => [b.id, b.progress]));
const empty = achievements([]);
assert.equal(new Set(empty.map(b => b.id)).size, 8);
for (const badge of empty) {
  assert.equal(badge.progress, 0);
  for (const pair of [badge.title, badge.description]) {
    assert.equal(pair.length, 2);
    assert.match(pair[0], /[가-힣]/);
    assert.doesNotMatch(pair[1], /[가-힣]/);
    assert.ok(pair[1].trim());
  }
}

let slot = null;
const open = () => createJournal(() => slot, data => { slot = data; });
const journal = open();
function finish(region, route, moves) {
  let state = startRun();
  const hint = planner(route);
  assert.ok(journal.save(region, route, state));
  while (!terminal(route, state)) {
    const move = moves ? moves.shift() : hint(state).move;
    state = handoff(route, state, route.stops[move.at], move.at, move.take);
    assert.ok(journal.save(region, route, state));
  }
}

const rows = [0, 100, 300].map(x => ({ name: String(x), x, z: 0 }));
const route = dispatch(rows, rows[0], 'collection');
finish('대전', route, [
  { at: 0, take: 1 }, { at: 1, take: 4 }, { at: 0, take: 2 },
  { at: 2, take: 8 }, { at: 0, take: 0 }
]);
const slow = journal.records();
assert.deepEqual(progress(slow), {
  first: 1, types: 1, stops: 3, direct: 0, home: 1, regions: 1, festival: 0, books: 4
});
finish('대전', route);
assert.equal(progress(journal.records()).direct, 1);
assert.equal(progress(journal.records()).books, 4);
assert.deepEqual(achievements([...slow, ...slow]), achievements(slow));
assert.deepEqual(achievements([null, {}, ...[
  { mode: 'exchange' }, { visits: 0 }, { region: '' }, { visits: 50 },
  { metres: Infinity }, { key: 'collection/0,0/300,0/100,0' }
].map(change => ({ ...slow[0], ...change }))]), empty);

// Prove all badges can coexist within the retained journal, using real pins
// from five areas and one home with all four dispatch types.
for (const [index, [region,,url]] of libraryAreas.slice(0, 5).entries()) {
  const page = JSON.parse(readFileSync(url, 'utf8'));
  const local = libraryRows(page, region, { x: 0, z: 0 }, s => s);
  const modes = index === 0 ? Object.keys(shifts) : ['circuit', 'festival'];
  for (const mode of modes) finish(region, dispatch(local, local[0], mode));
  const stats = progress(journal.records());
  assert.equal(stats.home, 4);
  assert.equal(stats.regions, Math.min(index + 2, 5));
  assert.equal(stats.festival, Math.min(index + 1, 3));
}
const complete = achievements(open().records());
assert.ok(journal.records().length < RECORD_LIMIT);
for (const badge of complete) assert.equal(badge.progress, badge.target, badge.id);
assert.deepEqual(achievements(journal.records().reverse()), complete);
assert.deepEqual(achievements([]), empty);
console.log('Library relay journal challenges passed');

import assert from 'node:assert/strict';
import { VISIT_SITES as sites } from '../public/grounds/orchards/visit-sites.js';
import { album, begin, shoot, summary, RANGE, WALK } from '../public/grounds/orchards/visit.js';

const copy = data => JSON.parse(JSON.stringify(data));
const stop = i => ({ x: sites[i].x, z: sites[i].z });
const here = (rows, target, day, en = false) => shoot(rows, target, stop(target.index), day, en);

// Loading and unloading the game between every pair of stops must produce
// the same record as uninterrupted play. English switches never reset it.
function walk(input, day, en) {
  let rows = input;
  let target = begin(rows, day, en);
  let xp = 0;
  for (let index = 0; index < sites.length; index++) {
    assert.equal(target.id, WALK);
    assert.equal(target.index, index);
    const other = stop((index + 1) % sites.length);
    assert.equal(shoot(rows, target, other, day, en).rows, undefined);
    const prior = JSON.stringify(rows);
    const shot = here(rows, target, day, en);
    assert.equal(JSON.stringify(rows), prior);
    if (en) assert.doesNotMatch(shot.message, /[가-힣]/u);
    if (index < sites.length - 1) assert.equal(shot.xp, 0);
    rows = copy(shot.rows);
    xp += shot.xp;
    target = shot.next;
    if (target && !summary(rows, day, en).got) {
      assert.deepEqual(target, begin(rows, day, en));
      target = begin(rows, day, !en);
    }
  }
  assert.equal(target, null);
  assert.ok(summary(rows, day, en).got);
  return { rows, xp };
}

let rows = [];
let total = 0;
for (const day of [0, 58, 59, 150, 151, 242, 243, 333, 334, 365]) {
  const en = day % 2 === 0;
  const first = walk(rows, day, en);
  const replay = walk(first.rows, day, !en);
  total += first.xp;
  assert.equal(replay.xp, 0);
  assert.deepEqual(replay.rows, first.rows);
  rows = replay.rows;
}
assert.equal(total, 1000);
assert.equal(rows.length, 12);
assert.ok(JSON.stringify(rows).length < 160);
for (let day = 0; day < 366; day++) {
  assert.ok(summary(rows, day, false).got);
  assert.doesNotMatch(summary(rows, day, true).tip, /[가-힣]/u);
  assert.equal(walk(rows, day, true).xp, 0);
}

// Crossing a season during the walk redirects to the matching page. The
// unfinished earlier series is still there when the player revisits.
const start = begin([], 150, true);
const a = here([], start, 150);
const summer = here(a.rows, a.next, 151);
assert.equal(summer.rows, undefined);
assert.equal(summer.resume.index, 0);
const b = here(a.rows, summer.resume, 151);
assert.equal(begin(b.rows, 150, true).index, 1);
assert.equal(begin(b.rows, 151, true).index, 1);
assert.equal(here(a.rows, start, 150).resume.index, 1);
assert.equal(here(a.rows, { ...start, index: 2 }, 150).rows, undefined);
assert.equal(begin(b.rows, 250, true).index, 0);

const edge = { x: start.x + RANGE, z: start.z };
assert.ok(shoot([], start, edge, 150, true).rows);
for (const x of [edge.x + .01, NaN, Infinity]) {
  assert.equal(shoot([], start, { x, z: edge.z }, 150, true).rows, undefined);
}
for (const bad of [null, 'photos', {}, [[sites[2].id, 90]], [[sites[0].id, -1]],
  [[sites[0].id, 366]], [[sites[0].id, 2.5]], [['<img>', 7]], Array(1000).fill(null)]) {
  assert.deepEqual(album(bad), [[], [], [], []]);
}
console.log('Seogwipo series: 366 dates, 4 stamps, no duplicate XP');

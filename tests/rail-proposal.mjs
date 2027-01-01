// Protect existing unclassified tracks and measured masts when skipping
// the two proposed high speed ways in both Seoul and regional tiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { proposedRail, proposedPiece, mastMarks, plannedMast } from '../scripts/lib/rail-proposal.mjs';

const proposed = { cls: 'unknown', name: '수색-광명 고속철도' };
for (const osm of [1572476944, 'way/1572476945', 'w1572476944@1', undefined]) {
  assert.ok(proposedRail({ ...proposed, osm }));
  assert.equal(proposedRail({ ...proposed, osm, cls: 'standard_gauge' }), false);
}
assert.equal(proposedRail({ ...proposed, osm: 'w1572476946@1' }), false);
assert.equal(proposedRail({ cls: 'unknown' }), false);

// Two short runs from the old coordinate-only packs, at opposite ends.
// The first post is at 25 m and points to the proposed line.
const south = [-77233,155048,0, 36,-92,0, 37,-92,0, 36,-92,0, 37,-92,0];
const north = [-9856,-116,1720, -70,-31,-16, -70,-31,4, -70,-31,12, -70,-31,24];
assert.equal(proposedPiece([3, south]), 1572476944);
assert.equal(proposedPiece([3, north]), 1572476945);
assert.equal(proposedPiece([0, north]), false);
assert.equal(proposedPiece([3, [...north, 0, -12, 0]]), false);
const marks = mastMarks([3, south]);
assert.equal(marks.length, 1);
assert.ok(plannedMast(marks, [-7711.7,15482.5,-1.947,1,0], true));
assert.ok(plannedMast(marks, [-7711.7,15482.5,7,-1.947,1], false));
assert.ok(!plannedMast(marks, [-7711.7,15482.5,-1.947,0,0], true));
assert.ok(!plannedMast(marks, [-7711.7,15482.5,7,-1.947,0], false));
assert.ok(!plannedMast(marks, [-7711.7,15482.5,7,-.9,1], false));
assert.ok(!plannedMast(marks, [-7711.7,15483.5,7,-1.947,1], false));

const read = path => JSON.parse(fs.readFileSync('public/' + path + '.json'));
const { s } = read('data/railways');
let tracks = 0, unknown = 0;
function check(rows) {
  for (const row of rows) {
    assert.ok(!proposedPiece(row));
    if (row[0] === 3) unknown++;
    tracks++;
  }
}
for (let i = 0; i < s.length; i += 2) {
  if (s[i] < -2 || s[i] > -1 || s[i + 1] < -1 || s[i + 1] > 3) continue;
  for (const rows of Object.values(read('rail/s_' + s[i] + '_' + s[i + 1]).t)) check(rows);
}
for (const z of [-1, 0]) check(read('korea/rw_-1_' + z).t);
assert.ok(unknown > 0, 'keep the other unclassified lines');
console.log('[PASS] proposed railway absent', { tracks, unknown });

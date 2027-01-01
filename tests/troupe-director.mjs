import assert from 'node:assert/strict';
import { director } from '../public/journey/troupe/edit.js';
import { controls, limits } from '../public/journey/troupe/rig.js';
import { encode, decode, curves, opening, track, maxCues, beatMs } from '../public/journey/troupe/score.js';

const doc = director();
assert.equal(doc.remove(), false);
assert.equal(doc.shift(1), false);
assert.equal(doc.split(), false);
assert.equal(doc.paste(), false);
assert.equal(doc.recast(0, 'tiger'), false);
assert.equal(doc.patch({ left: null }), false);
assert.equal(doc.patch({ beats: 17 }), false);
assert.equal(doc.patch({ visible: -1 }), false);
assert.equal(doc.patch({ anchor: 7 }), false);
assert.equal(doc.move('left', 'speed', 1), false);
assert.equal(doc.canUndo, false);
assert.equal(doc.code, encode(opening()));
const start = doc.code;
assert.ok(doc.duplicate());
assert.equal(doc.index, 1);
assert.ok(doc.recast(1, 'fox'));
assert.ok(doc.move('left', 'x', 2));
assert.ok(doc.move('right', 'x', -2));
assert.ok(doc.patch({ prop: 'flower', anchor: -6, beats: 6 }));
assert.ok(doc.seek(0));
const duration = doc.timeline.length;
assert.ok(doc.split());
assert.equal(doc.index, 1);
assert.equal(doc.timeline.length, duration);
assert.equal(doc.cue.left.x, -1);
assert.equal(doc.cue.right.x, 1);
assert.equal(doc.cue.anchor, -3);
assert.ok(doc.copy(2));
assert.ok(doc.seek(2));
assert.ok(doc.paste(true));
assert.equal(doc.score.cues.length, 5);
assert.equal(doc.index, 3);
assert.equal(doc.cue.anchor, -6);
assert.ok(doc.shift(1));
assert.equal(doc.index, 4);
assert.equal(doc.cue.anchor, -6);
assert.ok(doc.remove());
assert.equal(doc.index, 3);
const final = doc.code;
while (doc.canUndo) assert.ok(doc.undo());
assert.equal(doc.code, start);
while (doc.canRedo) assert.ok(doc.redo());
assert.equal(doc.code, final);
assert.ok(doc.undo());
assert.ok(doc.patch({ visible: 1 }));
assert.equal(doc.canRedo, false);
assert.ok(doc.load(final));
const exported = doc.score;
exported.cues[0].left.x = 100;
assert.equal(doc.code, final);

for (const [curve] of curves) {
  const run = director();
  run.patch({ curve, beats: 10 });
  run.duplicate();
  run.patch({ set: 'moon', anchor: 6, visible: 0 });
  for (const key of controls) {
    run.move('left', key, limits[key][1]);
    run.move('right', key, limits[key][0]);
  }
  const line = run.timeline;
  const replay = track(decode(run.code));
  const end = 10 * beatMs;
  assert.equal(line.sample(-100).index, 0);
  assert.equal(line.sample(end - 1).index, 0);
  assert.equal(line.sample(end).index, 1);
  assert.equal(line.sample(end).visible, 0);
  assert.equal(line.sample(line.length + 1).anchor, 6);
  assert.equal(line.sample(line.length, true).anchor, 0);
  assert.equal(line.sample(line.length, true).visible, 3);
  for (let ms = 0; ms < line.length; ms += 13) {
    const frame = line.sample(ms, true);
    assert.deepEqual(replay.sample(ms, true), frame);
    for (const side of ['left', 'right']) for (const key of controls) {
      const [min, max] = limits[key];
      assert.ok(frame[side][key] >= min - 1e-10 && frame[side][key] <= max + 1e-10);
    }
  }
  const expected = { cut: 0, rush: 6, wait: 0, ease: 3, glide: 3 };
  assert.equal(line.sample(end / 2).anchor, expected[curve]);
}
const long = director();
for (let i = 1; i < maxCues; i++) assert.ok(long.duplicate());
assert.equal(long.duplicate(), false);
assert.ok(decode(long.code));
for (const bad of [null, '', 'STD1', start + '/', start.toUpperCase(), start.replace('hare', 'dragon'),
  start.slice(0, -1) + 'z', start + ' ', long.code + '/' + start.split('/').at(-1)]) {
  assert.equal(decode(bad), null);
  assert.equal(doc.load(bad), false);
  assert.equal(doc.code, final);
}
console.log('Director, two puppets, five curves, timeline, clipboard, history and replay passed');

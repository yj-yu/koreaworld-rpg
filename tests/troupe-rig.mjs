import assert from 'node:assert/strict';
import { acts, practice, readScript, script } from '../public/journey/troupe/rehearsal.js';
import { players } from '../public/journey/troupe/players.js';
import {
  adjust, compare, controls, distance, drag, hitTest, inBetween, landmarks,
  neutral, projection, skeleton, validPose,
} from '../public/journey/troupe/rig.js';

for (const act of acts) {
  const game = practice(act);
  assert.ok(!game.canUndo && !game.canRedo);
  assert.equal(game.score.stars, 0);
  assert.equal(game.move('z', 2), false);
  assert.equal(game.place({ ...neutral, x: Infinity }), false);
  const forbidden = controls.find(key => !act.enabled.includes(key));
  if (forbidden) assert.equal(game.move(forbidden, 1), false);
  for (const key of act.enabled) assert.ok(game.move(key, act.desired[key]));
  assert.equal(game.score.stars, 3);
  assert.equal(game.score.worst, 0);
  assert.equal(game.cue(), null);
  assert.deepEqual(game.sample(0), act.start);
  assert.deepEqual(game.sample(900), act.desired);
  assert.ok(game.undo());
  const short = script(game);
  assert.ok(game.redo());
  assert.deepEqual(readScript(short).frames, game.frames.slice(0, -1));
  assert.deepEqual(readScript(script(game)).frames, game.frames);
  const replay = practice(act);
  for (let i = 0; !replay.score.aligned && i < 10; i++) {
    const cue = replay.cue();
    assert.ok(replay.move(cue.key, cue.value));
  }
  assert.equal(replay.score.stars, 1);
  const edit = practice(act);
  assert.ok(edit.place(act.desired));
  assert.ok(edit.undo());
  assert.ok(edit.move(act.enabled[0], 1));
  assert.ok(!edit.canRedo);
}

for (const value of [null, {}, [], { ...neutral, tip: -8 }, { ...neutral, y: 1.5 }, { ...neutral, z: 9 }]) {
  assert.ok(!validPose(value));
}
for (const code of [null, 'STP1/8', 'STP1/01', 'STP1/0/06', 'STP1/0/00ff', 'STP1/0/09/09',
  'STP1/0/07/0d', 'STP1/0/07/', 'STP1/0/1307', 'STP1/0/37', 'STP1/0/0708', 'STP1/0' + '/07/08'.repeat(65)]) {
  assert.equal(readScript(code), null);
}
assert.equal(adjust(neutral, 'x', 100).x, 6);
assert.equal(adjust(neutral, 'y', -4).y, -3);
assert.equal(adjust(neutral, 'toString', 0), null);
assert.equal(adjust(neutral, 'depth', NaN), null);
for (const model of players) {
  const a = { ...neutral, wing: -4, lean: -2, tip: 3, neck: 1, depth: 1, light: -2 };
  const b = { ...neutral, wing: 4, lean: 3, tip: -4, neck: -3, depth: 4, light: 2 };
  for (let i = 0; i <= 100; i++) {
    const pose = inBetween(a, b, i / 100);
    const { shoulder, elbow, wrist, throat, head, legs } = skeleton(pose, model);
    assert.ok(Math.abs(distance(shoulder, elbow) - model.arm) < 1e-8);
    assert.ok(Math.abs(distance(elbow, wrist) - model.hand) < 1e-8);
    assert.ok(Math.abs(distance(throat, head) - model.reach) < 1e-8);
    for (const { joint, heel } of legs) assert.ok(Math.abs(distance(joint, heel) - model.leg) < 1e-8);
    const { screen, plane } = projection(pose);
    assert.ok(distance(plane(screen(head)), head) < 1e-8);
  }
  const marks = landmarks(neutral, model);
  assert.equal(hitTest(neutral, model, marks.body).key, 'body');
  assert.equal(hitTest(neutral, model, { x: 1, y: 1 }), null);
  const target = { ...neutral, wing: 2, tip: -2, x: 2, y: 1 };
  const end = landmarks(target, model);
  const moved = drag(neutral, model, controls, 'body', end.body);
  assert.equal(moved.x, 2);
  assert.equal(moved.y, 1);
  const bent = drag(moved, model, controls, 'wrist', end.wrist);
  assert.ok(compare(bent, target, model).aligned);
  assert.deepEqual(drag(neutral, model, [], 'wrist', end.wrist), neutral);
  const clipped = { ...neutral, x: 6, light: -4, depth: 4 };
  assert.ok(compare(clipped, clipped, model).clipped);
}
console.log('Eight rehearsals, four articulated rigs and 404 interpolated poses passed');

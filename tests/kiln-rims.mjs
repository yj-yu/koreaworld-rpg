import assert from 'node:assert/strict';
import { grounds, site } from '../public/journey/kiln/excavation/sites.js';
import { blank, edges, fragments, inspect, legal, propose, solutions, diagnose } from '../public/journey/kiln/excavation/joins.js';
import { collection, resume, session } from '../public/journey/kiln/excavation/rim.js';
import { socketAt } from '../public/journey/kiln/excavation/porcelain.js';

const memory = new Map();
const storage = { getItem: key => memory.get(key), setItem: (key, value) => memory.set(key, value) };
const saved = collection(storage);
let tested = 0;
for (const index of grounds.keys()) {
  for (const variant of [0, 1, 39, 501, 9999]) {
    const place = site(index, variant);
    for (const { depth } of place.layers) {
      const puzzle = fragments(place, depth);
      const layout = blank(puzzle);
      const answers = solutions(puzzle);
      assert.ok(answers.length);
      tested++;
      assert.ok(legal(puzzle, layout));
      assert.ok(!legal(puzzle, layout.map(() => 1)));
      assert.equal(propose(puzzle, layout, 0, 2), null);
      assert.equal(propose(puzzle, layout, 1, -1), null);
      assert.equal(socketAt(puzzle, 0, 0), null);
      for (const shard of puzzle.shards) {
        const angle = shard.id * Math.PI * 2 / puzzle.size;
        assert.equal(socketAt(puzzle, 100 * Math.sin(angle), -100 * Math.cos(angle)), shard.id);
        const [left, right] = edges(shard, true);
        assert.deepEqual(edges({ left, right }, true), [shard.left, shard.right]);
      }
      for (const answer of answers) {
        assert.ok(inspect(puzzle, answer).complete);
        const game = session(puzzle);
        for (let i = 1; i < answer.length; i++) assert.ok(game.act(i, answer[i]));
        assert.equal(game.status.stars, 3);
        assert.ok(!game.act(1, 0));
        assert.ok(!game.hint());
        const code = game.code;
        assert.deepEqual(resume(code).layout, answer);
        assert.ok(game.undo());
        assert.ok(!game.status.complete);
        assert.ok(game.redo());
        assert.equal(game.code, code);
        for (const bad of [code + '1f0', code.replace('KER1', 'KER2'), code + 'x', code.replace('/0/', '/-1/') + '%']) {
          assert.equal(resume(bad), null);
        }
        if (!variant) saved.save(game);
      }
      const practice = session(puzzle);
      for (let i = 1; i < puzzle.size; i++) {
        if (practice.status.complete) break;
        practice.act(i, -(i + 1));
      }
      const plan = diagnose(puzzle, practice.layout);
      assert.ok(plan);
      for (let n = 0; !practice.status.complete && n < 2 * puzzle.size; n++) assert.ok(practice.hint());
      assert.ok(practice.status.complete);
      if (practice.status.assists) assert.equal(practice.status.stars, 1);
      assert.deepEqual(resume(practice.code).status, practice.status);
      saved.save(practice);
      if (!variant) assert.equal(saved.recall(puzzle).status.stars, 3);
      else assert.equal(saved.recall(puzzle), null);
    }
  }
}
assert.equal(collection(storage).size, 13);
assert.ok(collection(storage).best.every(game => game.status.stars === 3));
const first = fragments(site(0), 0);
console.log('First', solutions(first), 'checked', tested, 'rims');

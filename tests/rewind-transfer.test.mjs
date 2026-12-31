import assert from 'node:assert/strict';
import test from 'node:test';
import { openCase } from '../public/god/rewind/investigation.js';
import { files } from '../public/god/rewind/cases.js';
import { exportCard, importCard, maxLength } from '../public/god/rewind/transfer.js';
import { trace, shortest } from '../public/god/rewind/route.js';
import { streets } from '../public/god/rewind/streets.js';

function create(file = files[0], n = 5) {
  const day = Array(24).fill('walk');
  day[file.start + 1] = 'work';
  return openCase(file, {
    day: '2026-12-31', area: 'PrivateArea', cast: [{ name: 'PrivateName', day }],
  }, n, 3);
}

function discover(game) {
  for (const { person, slot } of game.state.sources) {
    game.seek(slot);
    game.inspect(person);
  }
  assert.equal(game.histories(), 1);
}

function complete(game) {
  discover(game);
  const [{ person, place }] = game.options();
  assert.equal(game.report(person, place).status, 'solved');
}

function modify(code, update) {
  const obj = JSON.parse(atob(code.slice(4)));
  update(obj);
  return code.slice(0, 4) + btoa(JSON.stringify(obj));
}

test('each puzzle can travel anonymously at every difficulty', () => {
  let routine = 0;
  for (const file of files) {
    for (const size of [3, 4, 5]) {
      const game = create(file, size);
      complete(game);
      const code = exportCard(game, true);
      const data = atob(code.slice(4));
      assert.doesNotMatch(data, /PrivateName|PrivateArea|2026-12-31/);
      const copy = importCard(code);
      assert.equal(copy.state.solved, false);
      assert.equal(copy.state.found.size, 0);
      assert.deepEqual(copy.state.clues, game.state.clues);
      assert.deepEqual(copy.state.sources, game.state.sources);
      assert.equal(copy.state.slot, game.state.slot);
      assert.equal(copy.state.scene.imported, true);
      for (const c of copy.state.clues) {
        if (c.op !== 'during') continue;
        routine++;
        for (const t of c.times) {
          assert.equal(copy.state.people[c.witness].day[file.start + t], c.activity);
        }
      }
      complete(copy);
      assert.deepEqual(copy.state.timeline, game.state.timeline);
      assert.equal(exportCard(copy, true), code);
    }
  }
  assert.ok(routine);
});

test('portable notes, interviews, pencil marks and pinned layouts survive replay', () => {
  const game = create();
  const lead = game.lead();
  game.seek(lead.slot);
  game.inspect(lead.person);
  game.board.assign(0, 0, 1);
  game.board.save();
  game.board.assign(1, 1, 1);
  game.toggleNote(2, 3);
  game.seek(1);
  const code = exportCard(game);
  const copy = importCard('  ' + code + '\n');
  assert.equal(exportCard(copy), code);
  assert.equal(copy.histories(), game.histories());
  assert.deepEqual(copy.state.found, game.state.found);
  assert.deepEqual(copy.state.notes, game.state.notes);
  assert.deepEqual(copy.state.hints, game.state.hints);
  assert.deepEqual(copy.board.read(), game.board.read());
  assert.deepEqual(copy.board.saved(), game.board.saved());
  assert.equal(copy.board.canUndo(), false);
  assert.equal(copy.undo(), false);
  copy.board.clear();
  assert.notDeepEqual(copy.board.read(), game.board.read());
  complete(copy);
  assert.equal(game.state.solved, false);
});

test('a completed proof and a walk restore by replaying their moves', () => {
  const game = create();
  const s = game.state;
  discover(game);
  for (let i = 0; i < s.n * 2; i++) {
    const { a, b } = game.explainBoard().point;
    game.board.assign(Math.floor(a / s.n), b, a % s.n);
  }
  assert.equal(game.checkBoard().status, 'verified');
  complete(game);
  const phase = (s.file.start + s.slot) % 4;
  const path = s.trace = trace(streets[s.file.id], phase, true);
  path.hint();
  const { steps } = shortest(path.map, path.current(), path.options);
  for (const dir of steps) {
    path.step(dir);
    const copy = importCard(exportCard(game));
    assert.deepEqual(copy.state.trace.trail, path.trail);
    assert.equal(copy.state.trace.assists(), 1);
    assert.equal(copy.state.trace.complete(), path.complete());
    assert.deepEqual(copy.state.reason, s.reason);
    assert.equal(copy.state.reconstructed, true);
    assert.deepEqual(copy.state.assisted, s.assisted);
  }
  assert.ok(path.complete());
  const code = exportCard(game);
  assert.throws(() => importCard(modify(code, x => x.progress.walk[1].push(0))));
  assert.throws(() => importCard(modify(code, x => { x.progress.seen = []; })));
  assert.throws(() => importCard(modify(code, x => { x.progress.report = null; })));
});

test('malformed and ambiguous cards never change the active investigation', () => {
  const game = create();
  const code = exportCard(game);
  for (const bad of [null, 9, 'RW1.', 'RW2.abcd', 'RW1.**', 'a'.repeat(maxLength + 1)]) {
    assert.throws(() => importCard(bad));
  }
  for (const edit of [
    x => { x.id = 'missing'; },
    x => { x.slot = 5; },
    x => { x.sites[0] = x.sites[1]; },
    x => { x.facts = []; },
    x => { x.facts[0][2] = 100; },
    x => { x.facts[0] = [0, 0, 7, 1, 0, 2, [0, 0]]; },
    x => { x.facts[0] = [0, 0, 5, 0, 0]; },
    x => { x.progress.report = [1, 2]; },
    x => { x.progress.board.fill(0); },
    x => { x.progress.notes = [1, 1]; },
    x => { x.progress.proof = true; },
    x => { x.progress.walk = [false, [0], 0]; },
    x => { x.progress.errors = -1; },
  ]) assert.throws(() => importCard(modify(code, edit)));
  assert.equal(exportCard(game), code);
});

test('changing a verified layout cannot produce a broken backup', () => {
  const game = create(files[2], 3);
  discover(game);
  for (let i = 0; i < 6; i++) {
    const { a, b } = game.explainBoard().point;
    game.board.assign(Math.floor(a / 3), b, a % 3);
  }
  game.checkBoard();
  game.board.clear();
  const copy = importCard(exportCard(game));
  assert.equal(copy.state.reconstructed, undefined);
  assert.deepEqual(copy.board.read(), Array(6).fill(null));
});

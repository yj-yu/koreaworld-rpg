import test from 'node:test';
import assert from 'node:assert/strict';
import { relays } from '../public/god/introductions/relay-stages.js';
import { searchRelay, replayRelay } from '../public/god/introductions/relay.js';
import { buildStage, editor, evaluateDesign, template } from '../public/god/introductions/relay-design.js';
import { boardKey, invite, readInvite, shelfSize, teamShelf } from '../public/god/introductions/relay-invite.js';

const solution = [[4, 0], [0, 4]];
const solve = data => {
  const it = searchRelay(buildStage(data));
  let step = it.next();
  while (!step.done) step = it.next();
  return step.value;
};
const examples = relays.map((_, index) => index).filter(i => template(i));

test('each sample reproduces the same movement restrictions and parcel schedule', async () => {
  assert.deepEqual(examples, [0, 1, 2, 3, 4, 6]);
  for (const i of examples) {
    const draft = template(i);
    const stage = buildStage(draft);
    const original = relays[i];
    assert.deepEqual(stage.starts, original.starts);
    assert.deepEqual(stage.stairs, original.stairs ?? []);
    assert.deepEqual(stage.stops, original.stops);
    assert.deepEqual(stage.bikes, original.bikes);
    assert.deepEqual(stage.cargo, original.cargo.map(p => ({ ready: 0, ...p })));
    const proof = solve(draft);
    const delivered = replayRelay(original, proof);
    assert.equal(delivered.status, 'done');
    assert.deepEqual(await evaluateDesign(draft), { finish: proof.length, arrivals: delivered.state.delivered });
    const code = invite(draft, proof);
    assert.ok(code.length <= 64);
    const guest = readInvite(' ' + code.toLowerCase() + '\n');
    assert.equal(guest.finish, proof.length);
    assert.equal(guest.key, boardKey(draft));
    assert.deepEqual(buildStage(guest.data), stage);
  }
});

test('reject out-of-range settings before constructing a team or starting search', async () => {
  for (const mutation of [
    d => d.push([]), d => d[0].push(12, 13), d => { d[0][0] = 18; },
    d => { d[0][1] = d[0][0]; }, d => { d[1][0] = -1; }, d => { d[1][1] = 4; },
    d => { d[2][0] = 3; }, d => d[2].push(1, 2), d => { d[3][0][0] = 99; },
    d => { d[3][0][1] = 2; }, d => { d[3][0][2] = 1.5; }, d => { d[3][0][3] = 2; },
    d => { d[3][0][4] = 8; }, d => { d[3][0][1] = '0'; }, d => d[3].push(d[3][0]),
    d => { delete d[0][2]; }, d => { d[3] = []; }, d => { d[2] = null; },
  ]) {
    const draft = template();
    mutation(draft);
    assert.equal(buildStage(draft), null);
    assert.equal(invite(draft, solution), null);
    assert.deepEqual(await evaluateDesign(draft), { error: 'format' });
  }
});

test('the draft keeps a bounded undo trail, including changes to endpoints after a resize', () => {
  const book = editor();
  const initial = book.read();
  assert.equal(book.replace(initial), false);
  assert.equal(book.resize(), true);
  book.edit(([, , bikes, goods]) => {
    bikes.push(3);
    goods.push([1, 3, 2, 0, 5]);
    goods[0] = [0, 2, 3, 0, 5];
  });
  const large = book.read();
  assert.ok(book.resize());
  const small = book.read();
  assert.deepEqual(small[2], [0, 2]);
  assert.deepEqual(small[3], [[0, 2, 1, 0, 5], [1, 1, 2, 0, 5]]);
  assert.ok(book.undo());
  assert.deepEqual(book.read(), large);
  large[0][0] = -1;
  assert.ok(buildStage(book.read()));
  assert.equal(book.replace(large), false);
  assert.ok(book.redo());
  assert.deepEqual(book.read(), small);
  assert.ok(book.undo());
  assert.ok(book.replace(initial));
  assert.equal(book.redo(), false);
  for (let i = 0; i < 50; i++) book.edit(([, paths]) => { paths[1] ^= 1; });
  for (let i = 0; i < 40; i++) assert.ok(book.undo());
  assert.equal(book.undo(), false);
});

test('distinguish fixed deadline problems from competition for the same team', async () => {
  const stairs = template();
  stairs[1][0] = 2;
  assert.deepEqual(await evaluateDesign(stairs), { error: 'deadline', parcel: 0, earliest: 3 });
  const same = template();
  same[3].push([1, 0, 2, 0, 2]);
  assert.deepEqual(await evaluateDesign(same), { error: 'coordination' });
  const controller = new AbortController();
  await assert.rejects(evaluateDesign(template(4), {
    signal: controller.signal, pause: () => controller.abort(),
  }), { name: 'AbortError' });
});

test('a creator must finish and every single symbol change invalidates the invitation', () => {
  const data = template();
  const code = invite(data, solution);
  assert.equal(code, 'TEAM1-4326922222424-6226-UK');
  for (let i = 0; i < code.length; i++) {
    for (const c of '23456789ABCDEFGHJKLMNPQRSTUVWXYZ') {
      if (c !== code[i]) assert.equal(readInvite(code.slice(0, i) + c + code.slice(i + 1)), null);
    }
  }
  for (const value of [null, {}, [], code.repeat(4), code + '-', 'TEAM1---', code.slice(1)]) {
    assert.equal(readInvite(value), null);
  }
  for (const rows of [[], [[4, 0]], [[0, 0], [0, 0]], [[4, 2], [0, 4]], [...solution, [0, 0]]]) {
    assert.equal(invite(data, rows), null);
  }
});

test('duplicate boards keep local work even if a second invitation has a different winning proof', () => {
  const shelf = teamShelf();
  const board = template(3);
  const a = invite(board, [[4, 0], [0, 3], [0, 0], [2, 1], [6, 0], [0, 6]]);
  const b = invite(board, [[4, 0], [1, 3], [0, 0], [5, 1], [0, 0], [0, 6]]);
  assert.notEqual(a, b);
  assert.deepEqual(shelf.receive(a), { index: 0, duplicate: false });
  const local = shelf.list()[0].board;
  assert.equal(local.save(), null);
  assert.ok(local.pick(0, 4));
  assert.ok(local.advance());
  assert.deepEqual(shelf.receive(b), { index: 0, duplicate: true });
  assert.equal(shelf.list()[0].board.snapshot().state.round, 1);
  assert.equal(shelf.list()[0].board.snapshot().best, null);
  assert.equal(shelf.list()[0].solved, false);
  for (const i of [0, 1, 2]) shelf.receive(invite(template(i), solve(template(i))));
  assert.equal(shelf.list().length, shelfSize);
  const fifth = invite(template(4), solve(template(4)));
  assert.deepEqual(shelf.receive(fifth), { error: 'full' });
  assert.equal(shelf.remove('unknown'), false);
  assert.equal(shelf.remove(boardKey(template(1))), true);
  assert.equal(shelf.receive(fifth).index, shelfSize - 1);
  assert.equal(shelf.list()[0].board, local);
});

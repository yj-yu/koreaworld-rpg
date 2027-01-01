import test from 'node:test';
import assert from 'node:assert/strict';
import { pattern, edit, rotate, stamp, lightMask, pack, unpack, full } from '../../public/journey/light/shadow/craft.js';
import { journal } from '../../public/journey/light/shadow/journal.js';

test('lantern codec round trips every combination including the highest bit on all sheets', () => {
  for (let enabled = 0; enabled < 8; enabled++) for (let form = 0; form < 3; form++) {
    for (let tint = 0; tint < 5; tint++) for (let light = 0; light < 4; light++) {
      const work = { enabled, tint, form, light, masks: [full, 1n << 48n, full ^ 1n] };
      assert.deepEqual(unpack(pack(work).toLowerCase()), work);
    }
  }
  const valid = pack(pattern(0));
  for (const raw of [null, '<script>', valid.slice(1), valid.replace('L1', 'L2'), valid.repeat(2),
    valid.slice(0, -1) + (valid.endsWith('B') ? 'C' : 'B')]) assert.equal(unpack(raw), null);
});

test('symmetric tools handle repeated centerline cells and pre-existing asymmetry', () => {
  const top = stamp(0n, 0, 1);
  assert.equal(top, 65n);
  assert.equal(stamp(1n, 6, 2), top | (top << 42n));
  assert.equal(stamp(0n, 24, 2), 1n << 24n);
  assert.equal(stamp(top, 6, 1), 0n);
  const kite = pattern(2).masks[0];
  assert.equal(rotate(rotate(kite, true), true), kite);
  assert.equal(rotate(rotate(rotate(rotate(kite)))), kite);
  assert.equal(rotate(1n), 64n);
});

test('layer removal bypasses only that mask, including with three removed', () => {
  const base = pattern(0);
  const next = edit(base, 1, 0n);
  assert.equal(lightMask(next), 0n);
  assert.equal(lightMask({ ...next, enabled: 5 }), lightMask(base));
  assert.equal(lightMask({ ...next, enabled: 0 }), full);
  assert.equal(base.masks[1], full);
});

test('studio history preserves redo on resume, branches, and closes without stale writes', () => {
  let restore = null;
  const start = () => journal({ pack, unpack, initial: pattern(0), restore, save: s => { restore = s; } });
  const first = start();
  for (let i = 0; i < 105; i++) first.add(pattern(i % 3));
  assert.equal(restore.history.length, 64);
  assert.ok(JSON.stringify(restore).length < 16384);
  first.undo();
  first.close();
  assert.ok(!first.redo());
  const book = start();
  assert.deepEqual(book.state, pattern(1));
  assert.ok(book.redoable && book.add(pattern(0)));
  assert.ok(!book.redoable);
  restore.history[0] = 'garbage';
  const protectedBook = start();
  assert.ok(protectedBook.readOnly);
  protectedBook.add(pattern(2));
  assert.equal(restore.history[0], 'garbage');
});

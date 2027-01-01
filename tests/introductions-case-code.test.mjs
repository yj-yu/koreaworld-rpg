import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/introductions/casebook.js';
import { requests } from '../public/god/introductions/neighbours.js';
import { routes } from '../public/god/introductions/encounter.js';
import { postcard } from '../public/god/introductions/postcards.js';
import { audit, contradictions } from '../public/god/introductions/evidence.js';
import { workspace, readFileCode, publish, validateDraft } from '../public/god/introductions/case-code.js';
import { propose, startPress } from '../public/god/introductions/case-press.js';
import { caseIndex } from '../public/god/introductions/deduction.js';
import { caseShelf, slots } from '../public/god/introductions/case-shelf.js';

const sample = 'SI1-22222222';
const first = 'FILE1-08F0007900J7O0058C0006T';

test('the case wire format carries only public clues and the original request number', () => {
  const editor = startPress(sample);
  const snap = editor.snapshot();
  assert.equal(snap.code, first);
  const file = readFileCode('  ' + first.toLowerCase() + '\n');
  assert.equal(file.request, 0);
  assert.deepEqual(file.claims, snap.claims);
  assert.deepEqual(Object.keys(file).sort(), ['claims', 'code', 'request', 'source', 'title']);
  assert.ok(!file.code.includes(sample));
  assert.ok(!file.code.includes('SI1-'));
});

test('every substitution in a case code is rejected before play', () => {
  for (let i = 0; i < first.length; i++) {
    for (const c of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-') {
      if (c === first[i]) continue;
      const changed = first.slice(0, i) + c + first.slice(i + 1);
      assert.equal(readFileCode(changed), null, changed);
    }
  }
  for (const invalid of ['', sample, 'FILE1-', first + 'a', first + ' '.repeat(73),
    first.replace('I', 'ı'), first.slice(0, -1), first + '\0', null, {}, 12, []]) {
    assert.equal(readFileCode(invalid), null);
  }
});

test('valid check digits do not authorise unknown or meaningless measurements', () => {
  function wrap(body) {
    const digits = [...body].map(c => parseInt(c, 36));
    const a = digits.reduce((v, x) => v + x, 0);
    const b = digits.reduce((v, x, i) => v + x * (digits.length - i), 0);
    return 'FILE1-' + body + (a % 36).toString(36) + (b % 36).toString(36);
  }
  const body = first.slice(6, -2);
  assert.ok(readFileCode(wrap(body)));
  for (const prefix of ['ZZZZZ', '03000', '8FZZZ', '8G000', '7900J', '89000']) {
    assert.equal(readFileCode(wrap('0' + prefix + body.slice(6))), null, prefix);
  }
  assert.equal(readFileCode(wrap('Z' + body.slice(1))), null);
  assert.equal(readFileCode(wrap(body.slice(0, 11))), null);
  assert.equal(readFileCode(wrap(body + '00000'.repeat(5))), null);
});

test('each built-in file survives a round trip and can be solved without source data', () => {
  for (const file of files) {
    const work = workspace(file.request);
    const check = validateDraft(work, file.claims);
    assert.equal(check.issue, null);
    const original = check.candidates[0].index;
    const code = publish(work, file.claims, original);
    assert.ok(code.length <= 49);
    const incoming = readFileCode(code);
    assert.deepEqual(incoming.claims, file.claims);
    const index = caseIndex(incoming);
    const board = index.empty();
    board.marks.fill(1);
    board.marks[check.candidates[0].suspect] = -1;
    assert.equal(index.judge(board), 'solved');
    assert.deepEqual(index.select(board).candidates, [original]);
    assert.equal(publish(work, file.claims, (original + 1) % work.rows.length), null);
  }
});

test('all Pareto trips in all missions can author a case with their own path as the unique answer', () => {
  for (const [i, request] of requests.entries()) {
    const work = workspace(i);
    for (const trip of routes(request)) {
      const path = trip.path.map(l => l.key);
      const card = postcard('solo', i, path, 'walk');
      const press = startPress(card.code);
      const draft = press.snapshot();
      assert.equal(draft.result.valid, true, card.code);
      assert.equal(draft.wrong.length, 1);
      const file = readFileCode(draft.code);
      const verification = audit(work.rows, file.claims);
      assert.equal(verification.valid, true);
      const [{ index, suspect }] = verification.candidates;
      assert.deepEqual(work.rows[index].path.map(l => l.key), path);
      assert.equal(suspect, draft.wrong[0]);
      assert.deepEqual(contradictions(trip, file.claims), [suspect]);
    }
  }
});

test('invalid, unfinished and non-solo trips cannot produce a draft', () => {
  assert.equal(startPress('SI1-22222223'), null);
  assert.equal(startPress('SI1-322666A6G9M'), null);
  assert.equal(startPress(first), null);
  assert.equal(workspace(999), null);
  assert.equal(workspace('0'), null);
  assert.equal(propose(workspace(0), 999), null);
  assert.equal(propose({ rows: [{}], cols: [] }, 0), null);
});

test('editing reports invalidates sharing until exactly one original discrepancy remains', () => {
  const editor = startPress(sample);
  const start = editor.snapshot();
  const i = start.wrong[0];
  const { field, step } = start.claims[i];
  const col = editor.columns.find(c => c.field === field && c.step === step);
  assert.equal(editor.put(i, { field, step, op: '=', value: col.actual }), true);
  assert.equal(editor.snapshot().result.issue, 'source');
  assert.equal(editor.snapshot().code, null);
  assert.ok(editor.undo());
  assert.equal(editor.snapshot().code, first);
  assert.ok(editor.redo());
  assert.equal(editor.snapshot().code, null);
  assert.ok(editor.undo());
  assert.ok(editor.put(start.claims.length, start.claims[0]));
  assert.equal(editor.snapshot().result.issue, 'duplicate');
  assert.equal(editor.redo(), false);
  assert.ok(editor.remove(start.claims.length));
  assert.equal(editor.snapshot().code, first);
  assert.ok(editor.swap(0, i));
  assert.deepEqual(editor.snapshot().wrong, [0]);
  assert.notEqual(editor.snapshot().code, first);
  assert.ok(editor.suggest());
  assert.ok(editor.snapshot().code);
  assert.ok(editor.undo());
  assert.deepEqual(editor.snapshot().wrong, [0]);
});

test('discarding large route tables and reattaching preserves only the intended draft', () => {
  const editor = startPress(sample);
  assert.ok(editor.remove(0));
  assert.ok(editor.undo());
  const saved = editor.save();
  assert.deepEqual(Object.keys(saved).sort(), ['code', 'cursor', 'history', 'variant']);
  const restored = startPress(sample, saved);
  saved.history[0][0].value = 999;
  assert.equal(restored.snapshot().code, first);
  assert.ok(restored.redo());
  assert.equal(restored.snapshot().claims.length, 3);
  assert.equal(startPress(sample, saved).snapshot().code, first);
  assert.equal(startPress('SI1-232G2K22', saved).request, 1);
  assert.equal(editor.snapshot().code, first);
});

test('bad inputs and external mutations do not insert unrecognised reports or unbounded history', () => {
  const editor = startPress(sample);
  const claim = editor.snapshot().claims[0];
  const other = { ...claim, field: '__proto__' };
  assert.equal(editor.put(0, other), false);
  assert.equal(editor.put(0, null), false);
  assert.equal(editor.put(0, { ...claim, op: '>' }), false);
  assert.equal(editor.put(0, { ...claim, value: -1 }), false);
  assert.equal(editor.put(8, claim), false);
  for (const bad of [-1, 99, null, '1', 0.25]) {
    assert.equal(editor.remove(bad), false);
    assert.equal(editor.put(bad, claim), false);
    assert.equal(editor.swap(0, bad), false);
  }
  assert.equal(editor.undo(), false);
  const view = editor.snapshot();
  view.claims[0].value = 500;
  assert.equal(editor.snapshot().code, first);
  for (let i = 0; i < 70; i++) assert.ok(editor.swap(0, 1));
  let actions = 0;
  while (editor.undo()) actions++;
  assert.equal(actions, 50);
});

test('the shelf rejects duplicate or stale offers, never evicts, and verifies identity on removal', () => {
  const shelf = caseShelf();
  assert.equal(shelf.preview('invalid'), null);
  const preview = shelf.preview(first);
  assert.equal(preview.existing, -1);
  assert.equal(preview.available, 0);
  assert.equal(shelf.read(0), null);
  const stale = shelf.preview(first);
  preview.file.claims[0].value = 999;
  assert.equal(preview.insert(-1), false);
  assert.ok(preview.insert(0));
  assert.equal(stale.insert(1), false);
  assert.equal(shelf.read(0).claims[0].value, 0);
  assert.equal(shelf.preview(first.toLowerCase()).existing, 0);
  for (let i = 1; i < slots; i++) {
    const file = files[i];
    const work = workspace(file.request);
    const code = publish(work, file.claims, audit(work.rows, file.claims).candidates[0].index);
    const incoming = shelf.preview(code);
    assert.equal(incoming.insert(0), false);
    assert.equal(incoming.available, i);
    assert.ok(incoming.insert(i));
  }
  assert.equal(shelf.preview(first).available, -1);
  assert.equal(shelf.remove(1, first), false);
  assert.equal(shelf.remove(0, 'other'), false);
  const copy = shelf.list();
  copy[0].claims.pop();
  assert.equal(shelf.read(0).claims.length, 4);
  assert.ok(shelf.remove(0, first));
  assert.equal(shelf.preview(first).available, 0);
});

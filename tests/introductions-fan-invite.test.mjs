import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { fanMap } from '../public/god/introductions/fan-route.js';
import { invitations, pairOptions } from '../public/god/introductions/fan-pair.js';
import { pairTrip, readDuet } from '../public/god/introductions/fan-duet.js';
import { customJob, draft, invitationBook, invitationError, inviteCode, inviteSearch, readInvite } from '../public/god/introductions/fan-invite.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const map = fanMap(db);
const make = patch => ({ ...draft(), ...patch });

test('every standard outing can seed a valid independent custom invitation', () => {
  for (const invitation of invitations) {
    const job = draft(invitation);
    const code = inviteCode(db, job);
    const result = readInvite(db, map, code);
    assert.ok(result.options.length);
    assert.deepEqual(result.job, job);
    job.homes.reverse();
    assert.notDeepEqual(invitation.homes, job.homes);
    const again = readInvite(db, map, inviteCode(db, job));
    assert.equal(again.options.length, result.options.length);
  }
});

test('a locked pair of shows survives the trip and exchange without accepting another song', () => {
  const job = make({ first: 26, second: 32, parts: 17, end: 1260 });
  const index = inviteCode(db, job);
  const preview = readInvite(db, map, index);
  assert.equal(preview.options.length, 1);
  const a = pairTrip(db, index, preview.options[0].best.cost);
  const b = readDuet(db, map, a.code);
  assert.ok(a.code.startsWith('DUO2'));
  assert.equal(b.index, index);
  assert.ok(a.record(0, [[1000], null]));
  assert.ok(b.record(0, [null, [3000]]));
  assert.ok(a.combine(readDuet(db, map, b.code)));
  assert.equal(a.result(0).points, 5);
  const wrong = pairOptions(map, make()).find(option => option.second !== 32);
  assert.ok(wrong);
  const changed = pairTrip(db, index, wrong.best.cost);
  assert.equal(readDuet(db, map, changed.code), null);
  assert.equal(a.combine(changed), false);
  assert.equal(readDuet(db, map, a.code.replace('DUO2', 'DUO1')), null);
  const regular = pairTrip(db, 0, preview.options[0].best.cost);
  assert.equal(readDuet(db, map, regular.code).index, 0);
  assert.equal(readDuet(db, map, regular.code.replace('DUO1', 'DUO2')), null);
});

test('require canonical bounded fields, a matching timetable and a feasible solution', () => {
  for (const [patch, error] of [
    [{ homes: ['mokpo', 'mokpo'] }, 'homes'], [{ homes: ['unknown', 'east'] }, 'homes'],
    [{ start: 800, end: 790 }, 'clock'], [{ end: 1440 }, 'clock'], [{ start: 1.5 }, 'clock'],
    [{ wait: -1 }, 'limits'], [{ delay: 181 }, 'limits'], [{ budget: NaN }, 'budget'],
    [{ budget: 500001 }, 'budget'], [{ parts: 64 }, 'instruments'], [{ parts: 2 }, 'instruments'],
    [{ first: '0' }, 'show'], [{ second: 36 }, 'show'], [{ first: 0, second: 1 }, 'order'],
    [{ first: 32, second: 26 }, 'order'],
  ]) {
    const job = make(patch);
    assert.equal(invitationError(job), error);
    assert.equal(inviteCode(db, job), null);
    assert.equal(inviteSearch(map, job).error, error);
  }
  const code = inviteCode(db, draft());
  assert.equal(customJob({ ...db, hash: 'other' }, code), null);
  for (const bad of [null, 'MEET1[', 'MEET1' + ' '.repeat(480), code.replace('[', '[ '), code.slice(0, -1) + ',1]']) {
    assert.equal(readInvite(db, map, bad), null);
  }
  assert.equal(readInvite(db, map, inviteCode(db, make({ budget: 0 }))), null);
});

test('single-condition corrections stop at the first feasible minute or won', () => {
  for (const [key, value, expected] of [['budget', 0, 21600], ['end', 850, 1078], ['start', 980, 790]]) {
    const job = make({ [key]: value });
    const response = inviteSearch(map, job);
    assert.equal(response.error, 'unreachable');
    const correction = response.alternatives.find(item => item.key === key);
    assert.deepEqual(correction.job, make({ [key]: expected }));
    const tighter = { ...job, [key]: expected + Math.sign(value - expected) };
    assert.equal(pairOptions(map, tighter).length, 0);
    assert.ok(pairOptions(map, correction.job).length);
    assert.equal(job[key], value);
  }
});

test('a relaxed wait and delay are checked independently for two travelling friends', () => {
  // Jindo and Wando have a simultaneous arrival at zero delay.
  const exact = inviteSearch(map, { ...draft(invitations[15]), wait: 0 });
  assert.equal(exact.best.gap, 0);
  for (const [index, key, value] of [[15, 'delay', 10], [13, 'wait', 0]]) {
    const job = { ...draft(invitations[index]), [key]: value };
    assert.equal(pairOptions(map, job).length, 0);
    const suggestion = inviteSearch(map, job).alternatives.find(x => x.key === key);
    assert.ok(suggestion);
    const next = suggestion.job[key];
    assert.ok(pairOptions(map, suggestion.job).length);
    assert.equal(pairOptions(map, { ...job, [key]: next + Math.sign(value - next) }).length, 0);
  }
});

test('show and instrument changes require explicit selection and leave the draft untouched', () => {
  for (const [key, value] of [['first', 0], ['second', 0], ['parts', 63]]) {
    const job = make({ [key]: value });
    const plan = inviteSearch(map, job);
    const choice = plan.alternatives.find(a => a.key === key);
    assert.ok(choice);
    assert.deepEqual(choice.job, draft());
    assert.equal(job[key], value);
    assert.ok(readInvite(db, map, inviteCode(db, choice.job)));
  }
});

test('recent invitations keep their own identity and evict the least recently used only', () => {
  const recent = invitationBook(2);
  const codes = [40000, 50000, 60000].map(budget => inviteCode(db, make({ budget })));
  recent.keep(codes[0]);
  recent.keep(codes[1]);
  recent.keep(codes[0]);
  assert.equal(recent.keep(codes[2]), codes[1]);
  const list = recent.list();
  list.pop();
  assert.deepEqual(recent.list(), [codes[2], codes[0]]);
});

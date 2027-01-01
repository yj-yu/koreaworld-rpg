import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { cases } from '../public/god/introductions/dispatch-jobs.js';
import { dispatchSession, emptyLog } from '../public/god/introductions/dispatch-session.js';
import { alternatives, reroute } from '../public/god/introductions/dispatch-route.js';
import { manifests } from '../public/god/introductions/dispatch-manifests.js';
import { search } from '../public/god/introductions/dispatch-search.js';
import { courier, newShelf } from '../public/god/introductions/dispatch-shelf.js';
import { challenge, loadRace, receive } from '../public/god/introductions/dispatch-race.js';
import { blueprint } from '../public/god/introductions/dispatch-design.js';
import { changes, combine } from '../public/god/introductions/dispatch-merge.js';
import { deskData, exportDesk, importDesk, restoreDesk } from '../public/god/introductions/dispatch-backup.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const signal = new AbortController().signal;
function solve(job) {
  const iterator = search(db, job);
  let result;
  do { result = iterator.next(); } while (!result.done);
  return result.value.map(route => route.track.map(e => e.id));
}
function rescue() {
  const log = emptyLog();
  const game = dispatchSession(db, log);
  const job = cases[0];
  const plan = alternatives(db, job)[0];
  for (const l of plan.legs) assert.ok(game.take(l.id));
  assert.ok(game.drill(0));
  const rescue = reroute(db, job, plan, 0).choices[0];
  for (const l of rescue.legs) assert.ok(game.take(l.id));
  assert.ok(game.undo());
  assert.ok(game.awards(0).includes('rescue'));
  return log;
}
function sample() {
  const log = rescue();
  log.multi = newShelf();
  const batch = courier(db, log.multi);
  const route = solve(manifests[0])[0];
  assert.ok(batch.pin(route, 0));
  for (const id of route) assert.ok(batch.take(id));
  assert.ok(batch.seek(2));
  const code = challenge(db, blueprint(manifests[0]), route, 'all').code;
  assert.equal(loadRace(db, log, code), 'ready');
  const rival = courier(db, log.rival.memory, [receive(db, code).job]);
  for (const id of route) assert.ok(rival.take(id));
  assert.ok(rival.seek(1));
  log.bag = true;
  log.design = { job: structuredClone(manifests[2]), past: [manifests[3]], future: [] };
  return log;
}

test('portable desk code restores rescue and normal branches, race, draft and pinned personal bests', async () => {
  const log = sample();
  const code = await exportDesk(db, log, signal);
  assert.match(code, /^DESK1-[\w-]+$/);
  const restored = await importDesk(db, ' ' + code + '\n', signal);
  assert.deepEqual(deskData(db, restored), deskData(db, log));
  assert.equal(restored.design.past.length, 0);
  const single = dispatchSession(db, restored);
  assert.equal(single.snapshot().missed, 0);
  assert.ok(single.redo());
  assert.ok(single.snapshot().result);
  single.leaveDrill();
  assert.ok(single.snapshot().result);
  const game = courier(db, restored.multi);
  assert.ok(game.snapshot().canRedo);
  assert.ok(game.snapshot().plan);
  assert.equal(game.snapshot().best.length, 3);
  assert.ok(game.seek(0));
  assert.equal(log.multi.slots.get(0).cursor, 2);
  const duel = courier(db, restored.rival.memory, [receive(db, restored.rival.code).job]);
  assert.equal(duel.snapshot().cursor, 1);
  assert.equal(duel.winners().size, 1);
});

test('all 32 jobs can be moved together and their earned stamps replay against the sampled board', async () => {
  const log = emptyLog();
  const game = dispatchSession(db, log);
  log.multi = newShelf();
  const multi = courier(db, log.multi);
  for (const [i, job] of cases.entries()) {
    assert.ok(game.open(i));
    for (const route of alternatives(db, job)) {
      game.restart();
      for (const leg of route.legs) assert.ok(game.take(leg.id));
    }
  }
  for (const [i, job] of manifests.entries()) {
    assert.ok(multi.open(i));
    const routes = solve(job);
    for (const route of [routes[0], routes.at(-1)]) {
      multi.seek(0);
      for (const id of route) assert.ok(multi.take(id));
    }
  }
  const code = await exportDesk(db, log, signal);
  const copy = await importDesk(db, code, signal);
  assert.deepEqual(deskData(db, copy), deskData(db, log));
  assert.equal(courier(db, copy.multi).winners().size, manifests.length);
  const restored = dispatchSession(db, copy);
  for (const [i] of cases.entries()) {
    restored.open(i);
    assert.ok(restored.completed(i));
    for (const key of restored.awards(i)) assert.ok(restored.resumeProof(key));
  }
});

test('reject bad timetable, cursor, redo tail, award proof, challenge or design before touching local data', async () => {
  const log = sample();
  const before = structuredClone(log);
  const data = deskData(db, log);
  for (const mutate of [
    r => { r[0][2] = 'different'; },
    r => { r[0][3] = 3; },
    r => { r[0][4] = 1; },
    r => { r[1].push(r[1][0]); },
    r => { r[1][0][2] = 99; },
    r => { r[1][0][3][0] = 55; },
    r => { r[1][0][3][1].push('extra'); },
    r => { r[1][0][4][0][1].pop(); },
    r => { r[1][0][4].find(x => x[0] === 'rescue')[3] = []; },
    r => { r[2][1][0][2] = -1; },
    r => { r[2][1][0][1].push(3); },
    r => { r[2][1][0][3] = [1]; },
    r => { r[2][1][0][4][0][1] = []; },
    r => { r[2][1][0][4][0][0] = 'bonus'; },
    r => { r[3][0] += 'extra'; },
    r => { r[3][1][1][0][1][0] = 'not a coach'; },
    r => { r[4][3] = 0; },
    r => { r[3] = null; },
  ]) {
    const copy = structuredClone(data);
    mutate(copy);
    await assert.rejects(restoreDesk(db, copy, signal, async () => {}), RangeError);
  }
  const code = await exportDesk(db, log, signal);
  for (const bad of [null, 'BOOK1-' + code.slice(6), code.slice(0, -5), code + '#']) {
    await assert.rejects(importDesk(db, bad, signal));
  }
  const control = new AbortController();
  await assert.rejects(restoreDesk(db, data, control.signal, async () => control.abort()), { name: 'AbortError' });
  await assert.rejects(exportDesk(db, log, control.signal), { name: 'AbortError' });
  assert.deepEqual(log, before);
});

test('keeping a conflicting path merges earned stamps and verified bests without changing redo', async () => {
  const incoming = sample();
  const local = emptyLog();
  const game = dispatchSession(db, local);
  assert.ok(game.take(alternatives(db, cases[0])[0].legs[0].id));
  local.multi = newShelf();
  const shelf = courier(db, local.multi);
  assert.ok(shelf.take(1));
  assert.ok(shelf.seek(0));
  const old = structuredClone(local);
  const items = changes(local, incoming);
  assert.ok(items.find(i => i.key === 'case0').conflict);
  assert.ok(items.find(i => i.key === 'bag0').conflict);
  const keep = new Map([['case0', 'keep'], ['bag0', 'keep']]);
  const merged = combine(db, local, incoming, keep, true);
  assert.deepEqual(local, old);
  assert.ok(dispatchSession(db, merged).completed(0));
  assert.deepEqual(merged.cases.get(0).primary, old.cases.get(0).primary);
  assert.ok(!merged.cases.get(0).drill);
  const batch = courier(db, merged.multi);
  assert.equal(batch.snapshot().best.length, 3);
  assert.ok(batch.snapshot().canRedo);
  assert.ok(batch.seek(1));
  assert.equal(batch.snapshot().state.load, 2);
  assert.equal(merged.rival, undefined);
  const use = new Map(items.map(i => [i.key, 'use']));
  const replaced = combine(db, local, incoming, use, true);
  assert.ok(replaced.racing && replaced.bag);
  assert.equal(replaced.multi.slots.get(0).cursor, 2);
  assert.equal(replaced.cases.get(0).drill.at, 0);
  assert.ok(replaced.design);
  const restored = await importDesk(db, await exportDesk(db, replaced, signal), signal);
  assert.deepEqual(deskData(db, restored), deskData(db, replaced));
});

test('unrelated jobs, draft history and different races survive selective restore', () => {
  const incoming = sample();
  const local = sample();
  dispatchSession(db, local).open(15);
  courier(db, local.multi).open(7);
  local.design.job = structuredClone(manifests[4]);
  const code = challenge(db, 0, solve(manifests[0])[0]).code;
  loadRace(db, local, code, true);
  const items = changes(local, incoming);
  assert.ok(items.find(i => i.key === 'rival').different);
  assert.ok(items.find(i => i.key === 'draft').conflict);
  const next = combine(db, local, incoming, new Map([['case0', 'use'], ['bag0', 'use']]), false);
  assert.deepEqual(next, local);
  assert.equal(next.current, 15);
  assert.equal(next.multi.index, 7);
  assert.equal(next.design.past.length, 1);
  assert.equal(next.rival.code, code);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { booking } from '../public/god/introductions/tour-booking.js';
import { planner, rehearsal } from '../public/god/introductions/tour-standby.js';
import { drill, report } from '../public/god/introductions/tour-incident.js';
import { audit } from '../public/god/introductions/tour-rescue.js';
import { encodeBook } from '../public/god/introductions/book-code.js';
import { previewSeason, readSeason, saveSeason, seasonData } from '../public/god/introductions/tour-season.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const fresh = (index = 0) => ({
  index, games: new Map([[index, booking(db, index)]]), rescues: [], drills: new Map(),
});
const picks = team => team.members.map(m => m.ids);
const pack = async data => (await encodeBook(data)).replace('BOOK1-', 'TOUR1-');

test('all venues retain the maximum edit history with independent redo and verified shows', async () => {
  const saved = fresh();
  for (const [i] of dates.entries()) {
    const game = booking(db, i);
    saved.games.set(i, game);
    const ids = picks(game.plans().within[0]);
    for (let n = 0; n < 24; n++) {
      game.install(ids);
      game.clear();
    }
    game.undo();
    assert.ok(game.finish([2000, 6000]));
    assert.ok(game.finish([]));
    game.prefer('margin');
    game.protect(5);
    assert.equal(game.snapshot().states.length, 41);
  }
  const restored = await readSeason(db, await saveSeason(db, saved));
  assert.deepEqual(seasonData(db, restored), seasonData(db, saved));
  for (const [i, game] of restored.games) {
    const old = saved.games.get(i);
    assert.ok(game.redo());
    assert.equal(game.current.members.length, 0);
    assert.ok(old.current.complete);
    for (let n = 0; n < 40; n++) assert.ok(game.undo());
    assert.equal(game.canUndo, false);
    assert.equal(game.best.code, old.best.code);
    assert.equal(game.last.code, old.last.code);
  }
});

test('standby proofs are replayed with rejected answers and cannot be shortened or extended', async () => {
  const saved = fresh();
  const game = saved.games.get(0);
  const team = planner(db, game).view().selected;
  const run = rehearsal(db, game.job, team, 0);
  const actions = [];
  let current = 0, best = 0;
  while (run.current()) {
    const choice = run.current().options.findIndex((_, i) => !run.current().rejected.has(i));
    assert.ok(choice >= 0);
    actions.push(choice);
    current = run.pick(choice) === 'ok' ? current + 1 : 0;
    best = Math.max(best, current);
  }
  assert.ok(actions.length);
  saved.drills.set(0, { streak: 999, proof: [
    0, team.members.map(m => m.pass.ids), team.members.map(m => m.mask), actions,
  ] });
  const restored = await readSeason(db, await saveSeason(db, saved));
  assert.equal(restored.drills.get(0).streak, best);
  assert.equal(restored.drills.get(0).first, run.firstTry);
  const row = saved.drills.get(0);
  for (const bad of [actions.slice(0, -1), [...actions, 0], [-1], [1.5]]) {
    row.proof[3] = bad;
    await assert.rejects(readSeason(db, await saveSeason(db, saved)));
  }
});

test('a rescue is checked against the cancellation and retained even without a regular show', async () => {
  const saved = fresh(2);
  const original = picks(saved.games.get(2).plans().within[0]);
  const id = audit(db, dates[2], original, 30).find(r => r.status === 'repair').leg.id;
  const run = drill(db, 2, original, id, 30);
  run.apply(0);
  const revised = picks(run.review().group);
  const good = report(db, 2, original, id, 30, revised, [2000, 6000]);
  const slow = report(db, 2, original, id, 30, revised, []);
  saved.rescues.push(good);
  const restored = await readSeason(db, await saveSeason(db, saved));
  const local = fresh();
  local.rescues.push(slow);
  previewSeason(db, local, restored).apply();
  assert.deepEqual(local.rescues.map(r => r.code), [good.code]);
  assert.equal(local.games.get(2).best, null);
  saved.rescues.push(slow);
  await assert.rejects(readSeason(db, await saveSeason(db, saved)));
});

test('conflicting bookings use explicit selection while better shows and unrelated cities survive', async () => {
  const local = fresh(1);
  const other = local.games.get(1);
  const incoming = fresh();
  const next = incoming.games.get(0);
  const old = booking(db, 0);
  local.games.set(0, old);
  const ids = picks(old.plans().within[0]);
  old.install(ids);
  const best = old.finish([2000, 6000]);
  old.clear();
  next.install(ids);
  next.finish([]);
  const plan = previewSeason(db, local, incoming);
  assert.deepEqual(plan.conflicts, [0]);
  plan.apply();
  assert.equal(local.games.get(0).current.members.length, 0);
  assert.equal(local.games.get(1), other);
  plan.undo();
  assert.equal(local.index, 1);
  plan.selected.add(0);
  plan.apply();
  assert.equal(local.games.get(0).best.code, best.code);
  assert.equal(local.games.get(0).last.code, next.last.code);
  assert.ok(local.games.get(0).current.complete);
  local.games.get(0).clear();
  assert.throws(plan.undo);
});

test('a stale preview never overwrites newer bookings', () => {
  const local = fresh();
  const plan = previewSeason(db, local, fresh(3));
  local.games.get(0).protect(30);
  assert.throws(plan.apply);
  assert.equal(local.games.has(3), false);
  assert.equal(local.games.get(0).delay, 30);
});

test('reject invalid services, cursors, duplicate dates, foreign envelopes and cancelled imports', async () => {
  const saved = fresh();
  const game = saved.games.get(0);
  game.install(picks(game.plans().within[0]));
  const original = seasonData(db, saved);
  for (const edit of [
    d => d[0][2]++, d => d[0][3] = 2, d => d[1].push(d[1][0]),
    d => d[1][0][3] = 2, d => d[1][0][4][1][0][1][0] = db.byId.size,
    d => d[1][0][4][1][0][2] = [], d => d[1][0][5] = 'GIG1[]',
    d => d[1][0].push(null), d => d[2].push('SOS1[]'),
  ]) {
    const bad = structuredClone(original);
    edit(bad);
    await assert.rejects(readSeason(db, await pack(bad)));
  }
  const code = await saveSeason(db, saved);
  await assert.rejects(readSeason(db, code.slice(0, -2)));
  await assert.rejects(readSeason(db, await encodeBook(original)));
  const controller = new AbortController();
  const reading = readSeason(db, code, controller.signal);
  controller.abort();
  await assert.rejects(reading);
  await assert.rejects(saveSeason(db, saved, controller.signal));
  assert.deepEqual(seasonData(db, saved), original);
});

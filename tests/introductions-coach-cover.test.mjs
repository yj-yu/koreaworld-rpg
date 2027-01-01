import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { assess } from '../public/god/introductions/tour-coach.js';
import { booking } from '../public/god/introductions/tour-booking.js';
import { inspectRescue, services } from '../public/god/introductions/tour-rescue.js';
import { backups, contracts, coverage, journeys, shortlist, simulate } from '../public/god/introductions/tour-cover.js';
import { challenges, checkSwap, choices, planner, rehearsal } from '../public/god/introductions/tour-standby.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const ids = team => team.members.map(c => c.pass.ids);

function board() {
  const outgoing = new Map(['a', 'b', 'c', 'hub', 'show'].map(s => [s, []]));
  const byId = new Map();
  function add(id, from, to, depart, arrive, fare) {
    const leg = { id, from, to, depart, arrive, fare };
    outgoing.get(from).push(leg);
    byId.set(id, leg);
  }
  for (const home of ['a', 'b', 'c']) {
    add(home + '1', home, 'hub', 400, 448, 6);
    add(home + '2', home, 'hub', 401, 449, 1);
    add(home + '3', home, 'show', 525, 570, 20);
    add(home + '4', 'show', home, 850, 935, 5);
    add(home + '5', 'show', home, 852, 937, 8);
  }
  add('e', 'hub', 'show', 460, 520, 5);
  add('parallel', 'hub', 'show', 460, 530, 7);
  add('later', 'hub', 'show', 490, 550, 8);
  add('miss', 'hub', 'show', 510, 651, 2);
  for (const list of outgoing.values()) list.sort((a, b) => a.depart - b.depart);
  return { outgoing, byId };
}
const mini = board();
const concert = {
  crew: ['a', 'b', 'c'].map(home => ({ home, open: 390, close: 950 })),
  venue: 'show', curtain: 650, duration: 90, budget: 100,
};

test('a first-leg cancellation can switch hubs, a connection cancellation must keep the exact paid ticket', () => {
  const options = journeys(mini, 'a', 'show', 390, 585);
  const list = backups(options);
  const saved = list.find(c => c.route.ids.join() === 'a1,e');
  assert.equal(saved.route.margin, 0);
  assert.deepEqual(saved.alternate.map(r => r.ids), [['a2', 'later'], ['a1', 'later']]);
  assert.equal(saved.extra, 3);
  assert.equal(list.find(c => c.route.ids[0] === 'a3').extra, Infinity);
  assert.equal(list.find(c => c.route.ids.join() === 'a2,later').extra, Infinity);
  assert.ok(!options.some(r => r.ids.join() === 'a2,e'));
  assert.ok(!options.some(r => r.ids.includes('miss')));
  assert.ok(!backups(options, 1).some(r => r.route.ids.join() === 'a1,e'));
  assert.ok(!list.find(c => c.route.ids.join() === 'a1,parallel').alternate[1].ids.includes('e'));
});

test('each service cancellation can consume every affected rider’s reserve without double spending', () => {
  const table = coverage(mini, concert);
  const { affordable } = shortlist(table, concert.budget);
  const best = affordable[0];
  assert.equal(best.full, 3);
  assert.equal(best.cost, 48);
  assert.equal(best.reserve, 18);
  const simulated = simulate(mini, concert, best, 'e');
  assert.deepEqual(simulated.affected, [0, 1, 2]);
  assert.equal(simulated.cost, 57);
  assert.deepEqual(simulated.missing, []);
  const receipt = inspectRescue(mini, concert, ids(best), 'e', 0, simulated.updates.map(m => m.ids));
  assert.equal(receipt.payment - receipt.refund, 9);
  assert.equal(simulate(mini, concert, best, 'missing'), null);
  const partial = affordable.find(t => t.out < 3);
  const missing = simulate(mini, concert, partial, 'e');
  if (missing?.missing.length) assert.equal(missing.cost, null);
});

test('combine independent rider offers exactly, including role, fare and individually required directions', () => {
  for (const required of [[], [3, 1, 0], [0, 0, 2]]) {
    const table = coverage(mini, concert, { required });
    const offers = concert.crew.map((_, i) => contracts(mini, concert, i));
    const totals = new Map();
    const key = group => [group.full, group.out, group.back].join('/');
    for (const a of offers[0]) for (const b of offers[1]) for (const c of offers[2]) {
      const crew = [a, b, c];
      if (new Set(crew.map(r => r.pass.role)).size !== 3) continue;
      if (crew.some((r, i) => ((required[i] || 0) & r.mask) !== (required[i] || 0))) continue;
      const k = key({
        full: crew.filter(r => r.mask === 3).length,
        out: crew.filter(r => r.mask & 1).length,
        back: crew.filter(r => r.mask & 2).length,
      });
      totals.set(k, Math.min(totals.get(k) ?? Infinity, a.need + b.need + c.need));
    }
    assert.equal(table.all.length, totals.size);
    for (const g of table.all) assert.equal(g.need, totals.get(key(g)));
  }
});

test('the reserve for each offered real ticket equals exhaustive later-ride search with the same cushion', () => {
  for (const j of dates) for (const c of j.crew) {
    for (const minutes of [0, 15]) {
      const routes = journeys(db, c.home, j.venue, c.open, j.curtain - 20);
      for (const { route, alternate, extra } of backups(routes, minutes)) {
        const expected = route.legs.map((leg, i) => {
          const all = routes.filter(s => s.margin >= minutes && s.legs[i]?.depart > leg.depart &&
            (i === 0 || s.ids[0] === route.ids[0]));
          return Math.min(...all.map(s => s.cost));
        });
        assert.deepEqual(alternate.map(a => a?.cost ?? Infinity), expected);
        assert.equal(extra, Math.max(0, ...expected.map(cost => cost - route.cost)));
      }
    }
  }
});

test('all twelve tours can be booked and all protected cancellations replay on the unmodified board', () => {
  const complete = [];
  let protectedCases = 0;
  for (const [i, job] of dates.entries()) {
    const table = coverage(db, job);
    for (const priority of ['out', 'back', 'full']) {
      const { affordable } = shortlist(table, job.budget, priority);
      const top = affordable[0];
      assert.ok(top && affordable.every(c => c[priority] <= top[priority]));
      assert.equal(top.need, top.cost + top.reserve);
      assert.ok(top.need <= job.budget);
      const primary = assess(db, job, ids(top));
      assert.ok(primary.complete);
      for (const { leg } of services(primary)) {
        const exercise = simulate(db, job, top, leg.id);
        if (exercise.missing.length) {
          assert.equal(exercise.cost, null);
          continue;
        }
        protectedCases++;
        const result = inspectRescue(db, job, ids(top), leg.id, 0, exercise.updates.map(p => p.ids));
        assert.ok(result?.group.complete);
        assert.equal(result.group.cost, exercise.cost);
        assert.ok(exercise.cost <= top.need);
      }
      if (priority === 'full' && top.full === job.crew.length) complete.push(i);
    }
  }
  assert.ok(protectedCases > 100);
  assert.deepEqual(complete, [0, 1]);
});

test('rehearsal offers a correct answer for every covered coach and never counts a second click twice', () => {
  for (const job of dates) {
    const team = shortlist(coverage(db, job), job.budget).affordable[0];
    const quiz = rehearsal(db, job, team, 0);
    const cards = challenges(team);
    let misses = 0;
    for (const card of cards) {
      assert.equal(quiz.current().card.leg.id, card.leg.id);
      assert.equal(quiz.pick(99), null);
      const options = choices(db, job, card, 0);
      const wrong = options.findIndex(o => o.reason !== 'ok');
      if (wrong >= 0) {
        misses++;
        assert.equal(quiz.pick(wrong), options[wrong].reason);
        assert.equal(quiz.pick(wrong), null);
        assert.ok(quiz.current().rejected.has(wrong));
      }
      const good = options.findIndex(o => o.reason === 'ok');
      assert.ok(good >= 0);
      assert.equal(checkSwap(db, job, card, 0, card.dir.route.ids), 'gone');
      assert.equal(quiz.pick(good), 'ok');
    }
    assert.equal(quiz.current(), null);
    assert.equal(quiz.results.length, cards.length);
    assert.equal(quiz.firstTry, cards.length - misses);
    assert.equal(quiz.pick(0), null);
  }
});

test('changing requirements is isolated until apply, preserves pins and supports undo on the ordinary desk', () => {
  const game = booking(db, 0);
  const first = game.plans().within[0].members[0];
  game.change(0, first);
  const initial = game.picks;
  const plan = planner(db, game);
  plan.holdAll(true);
  assert.deepEqual(plan.fixed, [true, false, false]);
  for (const team of plan.view().affordable) assert.deepEqual(team.members[0].pass.ids, first.ids);
  plan.protect(360);
  assert.equal(plan.commit(), false);
  assert.deepEqual(game.picks, initial);
  plan.clear();
  plan.prefer('back');
  plan.require(0, 3);
  assert.ok(plan.view().affordable.every(t => t.members[0].mask === 3));
  assert.ok(plan.commit());
  assert.ok(game.current.complete);
  assert.ok(game.undo());
  assert.deepEqual(game.picks, initial);
  const scarce = planner(db, booking(db, 5));
  scarce.require(0, 3);
  assert.equal(scarce.view().selected, null);
  assert.ok(scarce.view().impossible.includes(0));
});

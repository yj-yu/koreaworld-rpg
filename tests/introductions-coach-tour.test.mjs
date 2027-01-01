import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { booking, compareShow, encores, readGig, ticketLimit } from '../public/god/introductions/tour-booking.js';
import { assess, bounds, compare, duties, passes, priorities, solutions, ticket } from '../public/god/introductions/tour-coach.js';
import { risks } from '../public/god/introductions/tour-strip.js';

const read = async slug => JSON.parse(await readFile(new URL(
  '../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8'));
const db = await loadBoard(new AbortController().signal, read);
const ids = g => g.members.map(p => p.ids);
const metrics = g => [g.cost, g.minutes, g.margin, g.rides];

test('every show can be played within budget and every offered return trip replays against the real board', () => {
  for (const [index, job] of dates.entries()) {
    const game = booking(db, index);
    assert.equal(new Set(job.crew.map(p => p.part)).size, job.crew.length);
    assert.ok(job.crew.some(p => p.part === 0));
    for (const [i, list] of game.lists.entries()) {
      assert.ok(list.length > 0);
      for (const pass of list) {
        const actual = ticket(db, job, i, pass.ids);
        assert.deepEqual(metrics(actual), metrics(pass));
        assert.equal(Math.min(...risks(job, pass).map(r => r.margin)), pass.margin);
        assert.ok(pass.margin >= 0);
        assert.ok(pass.go.start >= job.crew[i].open && pass.ret.end <= job.crew[i].close);
      }
    }
    const { within, cheapest, safest } = game.plans();
    assert.ok(within.length, job.venue);
    assert.equal(within[0].cost, cheapest);
    for (const choice of within) {
      const actual = assess(db, job, ids(choice));
      assert.ok(actual.complete);
      assert.equal(actual.members.filter(p => p.role === 1).length, 1);
      assert.equal(actual.members.filter(p => p.role === 2).length, 1);
      assert.deepEqual(metrics(actual), metrics(choice));
    }
    game.protect(safest + 1);
    assert.deepEqual(game.plans().within, []);
    game.protect(safest);
    const best = game.plans().within[0];
    assert.ok(game.install(ids(best)));
    const record = game.finish([2000, 6000, 10000]);
    assert.equal(record.stats.points, 6);
    assert.equal(record.stage.practiced, safest >= 15);
    assert.deepEqual(readGig(db, record.code), record);
  }
});

function miniature() {
  const outgoing = new Map(['a', 'b', 'c', 'x', 'v'].map(k => [k, []]));
  const byId = new Map();
  function leg(from, to, depart, arrive, fare) {
    const id = from + to + byId.size;
    const item = { id, from, to, depart, arrive, fare };
    byId.set(id, item);
    outgoing.get(from).push(item);
  }
  const crew = ['a', 'b', 'c'].map((home, part) => ({ part, home, open: 360, close: 1000 }));
  for (const { home, part } of crew) {
    leg(home, 'v', 359, 400, 1);
    leg(home, 'v', 360, 520, 20 + part);
    leg(home, 'x', 390, 430, 2);
    leg(home, 'v', 421, 545, 7 + part);
    leg('v', home, 680, 820, 9);
    leg('v', home, 720, 999, 8 + part);
    leg('x', home, 769, 850, 1);
    leg('x', home, 770, 1000, 2);
  }
  leg('x', 'v', 441, 500, 1);
  leg('x', 'v', 442, 535, 2);
  leg('v', 'x', 710, 758, 3);
  for (const list of outgoing.values()) list.sort((a, b) => a.depart - b.depart);
  const job = { venue: 'v', crew, curtain: 600, duration: 60, budget: 70 };
  return { board: { outgoing, byId }, job };
}

function unpruned(board, job, i) {
  function paths(from, to) {
    const paths = [];
    for (const a of board.outgoing.get(from)) {
      if (a.to === to) paths.push([a.id]);
      else for (const b of board.outgoing.get(a.to)) if (b.to === to) paths.push([a.id, b.id]);
    }
    return paths;
  }
  const all = [];
  const home = job.crew[i].home;
  for (const role of duties) for (const a of paths(home, job.venue)) for (const b of paths(job.venue, home)) {
    const pass = ticket(board, job, i, [role, a, b]);
    if (pass) all.push(pass);
  }
  return all;
}

test('parallel fares and the exact twelve minute and curfew cutoffs survive independent pruning', () => {
  const { board, job } = miniature();
  assert.deepEqual(bounds(job, 0, 1), { open: 360, check: 535, leave: 675, close: 1000 });
  assert.deepEqual(bounds(job, 0, 2), { open: 360, check: 580, leave: 710, close: 1000 });
  for (const i of [0, 1, 2]) {
    const all = unpruned(board, job, i);
    const frontier = passes(board, job, i);
    assert.ok(frontier.length < all.length);
    assert.ok(all.some(p => p.margin === 0 && p.rides === 4));
    for (const p of all) {
      assert.ok(frontier.some(q => q.role === p.role && q.cost <= p.cost && q.rides <= p.rides &&
        q.margin >= p.margin && q.minutes <= p.minutes));
      for (const { leg } of risks(job, p)) assert.ok(![359, 441, 769].includes(leg.depart));
    }
  }
});

test('the recommended teams agree with every possible manual combination at four delay thresholds', () => {
  const { board, job } = miniature();
  const raw = job.crew.map((_, i) => unpruned(board, job, i));
  const lists = job.crew.map((_, i) => passes(board, job, i));
  const all = [];
  for (const a of raw[0]) for (const b of raw[1]) for (const c of raw[2]) {
    if (new Set([a.role, b.role, c.role]).size !== 3) continue;
    const team = assess(board, job, [a.ids, b.ids, c.ids]);
    if (team?.complete) all.push(team);
  }
  assert.ok(all.length > 100);
  for (const delay of [0, 1, 15, 55]) {
    const expected = all.filter(g => g.margin >= delay);
    const actual = solutions(lists, [], delay).filter(g => g.cost <= job.budget);
    for (const key of priorities) {
      const best = rows => rows.reduce((r, g) => !r || compare(g, r, key) < 0 ? g : r, null);
      if (!expected.length) assert.equal(actual.length, 0);
      else assert.deepEqual(metrics(best(actual)), metrics(best(expected)));
    }
  }
});

test('pinned trips cannot be moved by a recommendation and an undo restores the exact prior picks', () => {
  const game = booking(db, 0);
  const winner = game.plans().within[0];
  const rig = winner.members.find(p => p.role === 1);
  assert.ok(game.change(rig.i, rig));
  const before = game.picks;
  const other = (rig.i + 1) % 3;
  assert.equal(game.change(other, game.lists[other].find(p => p.role === 1)), false);
  assert.equal(game.finish([]), null);
  for (const key of priorities) {
    game.prefer(key);
    const { within } = game.plans();
    assert.ok(within.length);
    assert.ok(within.every(g => JSON.stringify(g.members[rig.i].ids) === JSON.stringify(rig.ids)));
  }
  assert.ok(game.install(ids(winner)));
  assert.ok(game.undo());
  assert.deepEqual(game.picks, before);
  assert.ok(game.redo());
  assert.deepEqual(game.picks, ids(winner));
  game.picks[0][1].pop();
  assert.ok(game.current.complete);
  const first = game.finish([2000, 6000]);
  const second = game.finish([]);
  assert.ok(compareShow(first, second) < 0);
  assert.equal(game.best, first);
  assert.equal(game.last, second);
  game.clear();
  assert.equal(game.redo(), false);
  assert.equal(game.current.members.length, 0);
  assert.equal(game.best, first);
});

test('gig replay requires matching services and recomputes all stats from stage input', () => {
  const game = booking(db, 7);
  const group = game.plans().within[0];
  const picks = ids(group);
  const record = encores(db, 7, picks, [2000]);
  assert.equal(readGig({ ...db, hash: 'changed' }, record.code), null);
  assert.equal(readGig(db, record.code.slice(0, -1)), null);
  assert.equal(readGig(db, record.code + ' '.repeat(ticketLimit)), null);
  assert.equal(readGig(db, record.code.replace('GIG1[', 'GIG1[ ')), null);
  assert.equal(encores(db, 7, picks, [2000, 2001]), null);
  assert.equal(encores(db, 7, picks.slice(1), []), null);
  const original = picks[0][1][0];
  assert.equal(readGig(db, record.code.replace(original, 'removed-service')), null);
  assert.equal(readGig(db, record.code.replace('[2000]', '[2000,3000]')), null);
});

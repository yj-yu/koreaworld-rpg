import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { risks } from '../public/god/introductions/tour-strip.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { booking } from '../public/god/introductions/tour-booking.js';
import { assess, ticket } from '../public/god/introductions/tour-coach.js';
import { audit, inspectRescue, rescue, services } from '../public/god/introductions/tour-rescue.js';
import { codeLimit, compareDrill, drill, readReport, report } from '../public/god/introductions/tour-incident.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const picks = team => team.members.map(m => m.ids);

function fixture() {
  const outgoing = new Map(['a', 'b', 'c', 'hub', 'v'].map(place => [place, []]));
  const byId = new Map();
  function add(id, from, to, depart, arrive, fare = 10) {
    const leg = { id, from, to, depart, arrive, fare };
    outgoing.get(from).push(leg);
    byId.set(id, leg);
  }
  add('a0', 'a', 'hub', 400, 473);
  add('a1', 'a', 'hub', 405, 474);
  add('b0', 'b', 'hub', 410, 488);
  add('c0', 'c', 'v', 402, 530);
  add('c1', 'c', 'v', 411, 548);
  add('old', 'hub', 'v', 499, 540, 1);
  add('show', 'hub', 'v', 500, 550, 15);
  add('same', 'hub', 'v', 500, 551, 2);
  add('next', 'hub', 'v', 510, 570, 20);
  add('late', 'hub', 'v', 520, 601, 3);
  add('ar', 'v', 'a', 780, 880);
  add('ar2', 'v', 'a', 800, 920);
  add('br', 'v', 'b', 800, 950);
  add('cr', 'v', 'c', 745, 820);
  const crew = ['a', 'b', 'c'].map((home, part) => ({ part, home, open: 390, close: 960 }));
  const job = { venue: 'v', curtain: 620, duration: 60, crew, budget: 100 };
  const ids = [[1, ['a0', 'show'], ['ar']], [2, ['b0', 'show'], ['br']], [0, ['c0'], ['cr']]];
  return { board: { outgoing, byId }, job, ids };
}

test('one cancellation affects both seats, protects paid legs and excludes parallel departures', () => {
  const { board, job, ids } = fixture();
  const base = assess(board, job, ids);
  assert.equal(base.cost, 90);
  assert.ok(base.complete);
  const rows = services(base);
  assert.equal(rows.length, 7);
  assert.equal(rows.find(r => r.leg.id === 'show').riders.length, 2);
  const run = rescue(board, job, ids, 'show', 0);
  assert.deepEqual(run.event.riders.map(r => r.i), [0, 1]);
  assert.equal(run.event.locked[1].ready, 501);
  assert.equal(run.event.maySwap, true);
  assert.equal(run.intact, false);
  for (const i of [0, 1]) {
    assert.ok(run.lists[i].length > 0);
    for (const pass of run.lists[i]) {
      assert.deepEqual(pass.ids[1], [ids[i][1][0], 'next']);
      assert.deepEqual(pass.ids[2], ids[i][2]);
      assert.notEqual(pass.role, 1);
    }
  }
  const team = run.options().affordable[0];
  assert.equal(team.members[2].role, 1);
  const receipt = inspectRescue(board, job, ids, 'show', 0, picks(team));
  assert.equal(receipt.refund, 30);
  assert.equal(receipt.payment, 40);
  assert.equal(receipt.group.cost, 100);
  assert.equal(receipt.base.cost - receipt.refund + receipt.payment, receipt.group.cost);
  assert.equal(receipt.ledger[0].roleChanged, true);
  assert.equal(receipt.ledger[2].roleChanged, true);
  assert.equal(receipt.ledger[2].bought.length, 0);
  assert.equal(board.byId.get('show').arrive, 550);
  assert.ok(assess(board, job, ids).complete);
});

test('the recovery verifier rejects alternate histories that still have valid ticket times', () => {
  const { board, job, ids } = fixture();
  const team = rescue(board, job, ids, 'show', 0).options().affordable[0];
  for (const [i, direction, leg, id] of [[0, 1, 0, 'a1'], [0, 1, 1, 'same'], [0, 2, 0, 'ar2'], [2, 1, 0, 'c1']]) {
    const copy = structuredClone(picks(team));
    copy[i][direction][leg] = id;
    assert.ok(ticket(board, job, i, copy[i]));
    assert.equal(inspectRescue(board, job, ids, 'show', 0, copy), null);
  }
  assert.equal(rescue(board, job, ids, 'same', 0), null);
  assert.equal(rescue(board, job, ids, 'show', -1), null);
  assert.equal(rescue(board, job, ids.slice(1), 'show', 0), null);
  assert.equal(rescue(board, job, ids, 'show', 10), null);
  assert.equal(inspectRescue(board, job, ids, 'show', 0, ids), null);
});

test('a late arrival can require only a duty switch, with no refund of a ridden fare', () => {
  const { board, job, ids } = fixture();
  const event = rescue(board, job, ids, 'show', 15);
  assert.equal(event.intact, false);
  const team = event.options().affordable[0];
  const proof = inspectRescue(board, job, ids, 'show', 15, picks(team));
  assert.equal(proof.group.members[0].go.end, 565);
  assert.equal(proof.group.members[2].role, 1);
  assert.equal(proof.payment + proof.refund, 0);
  assert.equal(proof.group.cost, proof.base.cost);
  assert.equal(board.byId.get('show').arrive, 550);
  const frozen = rescue(board, job, ids, 'ar', 0);
  assert.equal(frozen.event.maySwap, false);
  for (const [i, options] of frozen.lists.entries()) {
    assert.ok(options.every(p => p.role === ids[i][0]));
  }
});

test('one minute beyond the connection limit misses the coach and an extra service can rescue it', () => {
  const { board, job, ids } = fixture();
  const exact = rescue(board, job, ids, 'a0', 15);
  assert.ok(exact.intact);
  const late = rescue(board, job, ids, 'a1', 15);
  assert.equal(late, null);
  const next = structuredClone(ids);
  next[0][1][0] = 'a1';
  const event = rescue(board, job, next, 'a1', 15);
  assert.ok(!event.intact);
  assert.equal(event.event.locked[0].ready, 501);
  assert.ok(event.lists[0].length > 0);
  assert.ok(event.lists[0].every(p => p.ids[1][1] === 'next'));
  const group = event.options().affordable[0];
  const proof = inspectRescue(board, job, next, 'a1', 15, picks(group));
  assert.equal(proof.refund, 15);
  assert.equal(proof.payment, 20);
  assert.equal(proof.group.members[0].go.legs[0].arrive, 489);
});

test('audit separates insufficient budget from missed last rides and never consumes the booking', () => {
  const { board, job, ids } = fixture();
  const before = JSON.stringify(ids);
  const rows = audit(board, { ...job, budget: 99 }, ids, 0);
  assert.equal(rows.find(r => r.leg.id === 'show').status, 'money');
  assert.equal(rows.find(r => r.leg.id === 'br').status, 'stranded');
  assert.equal(rows.find(r => r.leg.id === 'ar').status, 'repair');
  assert.equal(JSON.stringify(ids), before);
  assert.equal(audit(board, job, ids, 42), null);
});

test('audit on the twelve actual tours agrees with per-leg slack and all proposed repairs replay', () => {
  const counts = { safe: 0, stranded: 0, repair: 0, money: 0 };
  for (const [i, job] of dates.entries()) {
    const game = booking(db, i);
    const original = picks(game.plans().within[0]);
    const cutoffs = assess(db, job, original).members.flatMap(p => risks(job, p));
    for (const delay of [0, 30, 90]) {
      const rows = audit(db, job, original, delay);
      assert.ok(rows.length);
      for (const row of rows) {
        counts[row.status]++;
        const margin = Math.min(...cutoffs.filter(c => c.leg.id === row.leg.id).map(c => c.margin));
        assert.equal(row.status === 'safe', delay !== 0 && delay <= margin);
        if (row.status !== 'repair') continue;
        const drillRun = drill(db, i, original, row.leg.id, delay);
        const possible = drillRun.proposal().teams;
        assert.equal(possible[0].cost, row.minimum);
        for (const team of possible) {
          const check = inspectRescue(db, job, original, row.leg.id, delay, picks(team));
          assert.ok(check?.group.complete);
          assert.equal(check.group.cost, team.cost);
          assert.equal(team.cost, check.base.cost - check.refund + check.payment);
        }
      }
    }
  }
  for (const n of Object.values(counts)) assert.ok(n > 0);
});

test('a drill holds manually selected replacement tickets and rebuilds imported results without ordinary tour progress', () => {
  const index = 2;
  const game = booking(db, index);
  const original = picks(game.plans().within[0]);
  const rows = audit(db, dates[index], original, 30);
  const id = rows.find(r => r.status === 'repair').leg.id;
  const d = drill(db, index, original, id, 30);
  const team = d.proposal().teams[0];
  const p = team.members[0];
  assert.ok(d.lock(0, p));
  assert.ok(d.proposal().teams.every(g => g.members[0] === p));
  assert.equal(d.lock(1, p), false);
  assert.equal(d.apply(50000), false);
  assert.equal(d.review(), null);
  assert.ok(d.apply(0));
  assert.equal(d.reason(), 'done');
  assert.ok(d.undo());
  assert.equal(d.reason(), 'open');
  assert.ok(d.redo());
  const revised = picks(d.review().group);
  const good = report(db, index, original, id, 30, revised, [2000, 6000]);
  const slow = report(db, index, original, id, 30, revised, []);
  assert.ok(compareDrill(good, slow) < 0);
  assert.equal(compareDrill(good, { ...slow, key: 'another' }), null);
  assert.equal(game.best, null);
  const copy = readReport(db, good.code);
  assert.equal(copy.stats.points, 4);
  assert.equal(copy.code, good.code);
  assert.equal(readReport(db, good.code + ' '.repeat(codeLimit)), null);
  assert.equal(readReport(db, good.code.replace('[2000,6000]', '[2000,2000]')), null);
  assert.equal(readReport({ ...db, hash: 'new' }, good.code), null);
  const safe = rows.find(r => r.status === 'safe');
  assert.equal(report(db, index, original, safe.leg.id, 30, original, []), null);
  assert.ok(d.clear());
  assert.equal(d.reason(), 'open');
});

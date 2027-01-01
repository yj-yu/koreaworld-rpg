import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions, closing, travel } from '../public/god/introductions/city-calendar.js';
import { meetMissions } from '../public/god/introductions/city-meet.js';
import { teamBook } from '../public/god/introductions/city-team-book.js';
import { invitationRound, invitationChoices, replayInvitations, invitationLoops, bestInvitation }
  from '../public/god/introductions/city-invitations.js';
import { invitationBook } from '../public/god/introductions/city-invitation-book.js';
import { cityCode, inspectCity } from '../public/god/introductions/city-archive.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens, routines.rel, [], calendar(routines));
const pairs = await meetMissions(graph, await dayMissions(graph, 0));

function finish(pair) {
  const parent = teamBook(graph, pair);
  for (let i = 0; i < pair.length + 2; i++) {
    const tip = parent.hint('time', i % 2);
    assert.ok(parent.move(tip.side, tip.move.key));
  }
  return parent;
}

function deliver(book) {
  for (let i = 0; i < 6 && !book.snapshot().score; i++) {
    const tip = book.hint(i % 2);
    assert.equal(tip.rewind, 0);
    assert.ok(book.move(tip.side, tip.step.key));
  }
  assert.deepEqual(book.snapshot().score, book.optimum());
}

test('carry both schedules, venue and unspent fares through the shared conversation', () => {
  const pair = pairs[2];
  const parent = finish(pair);
  const view = parent.snapshot();
  const round = invitationRound(graph, pair, view);
  assert.equal(round.start.time, view.score.end);
  assert.equal(round.budget, view.left + 2);
  assert.equal(round.known.size, pair.length + 1);
  for (const state of view.states) {
    assert.deepEqual(round.venue, state.place);
    assert.ok(state.time <= round.start.time);
  }
  for (const move of invitationChoices(round, round.start)) {
    assert.ok(round.known.has(move.source));
    assert.ok(!round.known.has(move.to));
    assert.ok(graph.links[move.source].some(edge => edge.to === move.to));
    assert.equal(move.arrive, round.start.time + travel(round.venue, move.window.place, move.ride).minutes);
    assert.ok(move.end <= move.window.end);
  }
  parent.seek(1);
  assert.equal(parent.openInvitations(), null);
  assert.equal(finish(pairs[0]).openInvitations(), null);
});

test('each guest belongs to only one team and a return ends that team’s moves', () => {
  const pair = pairs[2];
  const round = invitationRound(graph, pair, finish(pair).snapshot());
  const loops = invitationLoops(round);
  assert.ok(loops.length);
  for (const { path, state } of loops) {
    const events = path.map(key => [0, key]);
    const view = replayInvitations(round, events);
    assert.equal(view.choices[0].length, 0);
    assert.ok(state.returned && state.time <= closing);
    assert.equal(replayInvitations(round, [...events, [0, 'back']]), null);
    assert.equal(replayInvitations(round, [...events, [1, path[0]]]), null);
    if (state.log.length === 2) assert.equal(state.log[1].source, state.log[0].to);
    for (const option of view.choices[1]) assert.ok(!state.log.some(m => m.to === option.to));
  }
});

test('walking home at closing time is allowed but finishing a minute later is not', () => {
  const pair = pairs[2];
  const round = invitationRound(graph, pair, finish(pair).snapshot());
  const state = { ...round.start, log: [{ to: -1 }, { to: -2 }], time: closing, left: 0 };
  assert.deepEqual(invitationChoices(round, state).map(m => m.key), ['back']);
  assert.deepEqual(invitationChoices(round, { ...state, time: closing + 1 }), []);
  assert.equal(replayInvitations(round, [[0, 'back']]), null);
  assert.equal(replayInvitations(round, [[2, 'bus']]), null);
});

test('the joint optimizer agrees with replaying every pair of loops', () => {
  for (const index of [0, 2, 4]) {
    const pair = pairs[index];
    const round = invitationRound(graph, pair, finish(pair).snapshot());
    const loops = invitationLoops(round);
    const options = [];
    for (const a of loops) {
      for (const b of loops) {
        const result = replayInvitations(round, [...a.path.map(k => [0, k]), ...b.path.map(k => [1, k])]);
        if (result) options.push(result.score);
      }
    }
    options.sort((a, b) => b.guests - a.guests || a.end - b.end || a.used - b.used ||
      a.walk - b.walk || a.gap - b.gap);
    assert.deepEqual(bestInvitation(round, loops)?.score, options[0]);
  }
});

test('both teams draw from one fare balance, and legal dead ends can be repaired', () => {
  const pair = pairs[2];
  const initial = invitationRound(graph, pair, finish(pair).snapshot());
  const round = { ...initial, budget: 1, start: { ...initial.start, left: 1 } };
  const ride = invitationChoices(round, round.start).find(m => m.ride);
  assert.ok(ride);
  const result = replayInvitations(round, [[0, ride.key]]);
  assert.equal(result.left, 0);
  assert.ok(!result.choices.flat().some(m => m.ride));
  // Add a guest whose conversation ends at closing, one walk away.
  const altered = structuredClone(graph);
  const id = altered.people.length;
  const place = { lat: initial.venue.lat + 0.001, lon: initial.venue.lon };
  altered.people.push({ id, windows: [[{ start: closing - 6, end: closing, place }], []] });
  altered.links.push([]);
  altered.links[pair.target].push({ to: id, kind: 'f', minutes: 1 });
  const book = invitationBook({ ...initial, graph: altered });
  assert.ok(book.move(0, id + '.0.0'));
  assert.equal(book.snapshot().choices[0].length, 0);
  const tip = book.hint(1);
  assert.equal(tip.rewind, 1);
  book.seek(0);
  assert.ok(book.move(tip.side, tip.step.key));
  assert.equal(book.snapshot().redo, 0);
});

test('the delivery departure remains playable when editing the original rendezvous', async () => {
  const parent = finish(pairs[2]);
  const original = parent.snapshot();
  const book = parent.openInvitations();
  deliver(book);
  const score = book.snapshot().score;
  book.seek(1);
  parent.seek(2);
  assert.ok(!parent.sameDeparture());
  assert.equal(parent.openInvitations(true), null);
  assert.equal(parent.continuation(), book);
  const shelf = { rows: pairs, books: new Map(), done: new Set() };
  const code = await cityCode(graph, [[6, 2, parent.save()]]);
  const [row] = await inspectCity(graph, code, () => shelf);
  assert.ok(row.install());
  const restored = shelf.books.get(2);
  assert.equal(restored.snapshot().cursor, 2);
  assert.ok(restored.restoreDeparture());
  assert.deepEqual(restored.snapshot().score, original.score);
  const next = restored.continuation();
  assert.deepEqual(next.snapshot(), book.snapshot());
  assert.ok(next.recall());
  assert.deepEqual(next.snapshot().score, score);
  assert.equal(next.hint(0), null);
});

test('reject an altered departure, impossible guest, invalid cursor or incomplete proof', () => {
  const parent = finish(pairs[2]);
  deliver(parent.openInvitations());
  for (const damage of [
    row => row[0].pop(),
    row => { row[1][0][0][1] = 'unknown'; },
    row => { row[1][1] = 9; },
    row => row[1][2].pop(),
  ]) {
    const saved = parent.save();
    damage(saved[4]);
    assert.equal(teamBook(graph, pairs[2], saved), null);
  }
});

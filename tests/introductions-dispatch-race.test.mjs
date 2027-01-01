import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { begin, replay, used, complete } from '../public/god/introductions/dispatch-batch.js';
import { manifests } from '../public/god/introductions/dispatch-manifests.js';
import { newShelf, courier } from '../public/god/introductions/dispatch-shelf.js';
import { search } from '../public/god/introductions/dispatch-search.js';
import {
  instructions,
} from '../public/god/introductions/dispatch-timeline.js';

import { challenge, receive, loadRace, standings, rules, margins } from '../public/god/introductions/dispatch-race.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const solve = (job, s) => {
  const iterator = search(db, job, s);
  let next;
  do { next = iterator.next(); } while (!next.done);
  return next.value;
};
const first = manifests[0];

const [route] = solve(first);
const ids = instructions(route);

test('all shift variants remain playable from the issued proof with no changes to regular jobs', () => {
  const before = structuredClone(manifests);
  for (const [i, job] of manifests.entries()) {
    const results = solve(job);
    assert.ok(results.length);
    for (const winner of results) {
      const path = instructions(winner);
      for (const rule of rules) {
        for (const margin of ['clock', 'all'].includes(rule) ? margins : [0]) {
          const issued = challenge(db, i, path, rule, margin);
          assert.ok(issued, [i, rule, margin].join('/'));
          const race = receive(db, issued.code);
          assert.deepEqual(race, issued);
          assert.equal(race.opponent.time, winner.time);
          const states = replay(db, race.job, path);
          assert.ok(complete(race.job, states.at(-1)));
          assert.equal(standings(race, winner).outcome, 'tie');
          if (rule === 'all') {
            assert.equal(race.job.max, winner.rides);
            assert.equal(race.job.capacity, Math.max(...states.map(s => used(job, s))));
            assert.equal(race.job.budget, winner.spent);
            for (const r of winner.track.flatMap(e => e.deliveries || [])) {
              assert.equal(race.job.parcels[r.index].due, Math.min(job.parcels[r.index].due, r.time + margin));
            }
          }
        }
      }
    }
  }
  assert.deepEqual(manifests, before);
});

test('reject incompatible schedules, invalid controls, partial routes and trailing data', () => {
  const { code } = challenge(db, 0, ids);
  const encode = (...parts) => 'BAG1' + JSON.stringify([db.hash, ...parts]);
  for (const bad of [
    null, {}, '', 'BAG1[', code + '[]', code.repeat(100), code.replace(db.hash, 'other'),
    encode(0, ids.slice(1), 'open', 0), encode(0, ids.slice(0, -1), 'all', 0),
    encode(0, [...ids, 0], 'all', 0), encode(0, ids, 'open', 30), encode(0, ids, 'clock', -1),
    encode(0, ids, 'other', 0), encode(0, ids, 'all', 0, { time: 0 }), encode('0', ids, 'all', 0),
    encode(-1, ids, 'all', 0), encode(0, [{}], 'clock', 30), encode(0, null, 'compact', 0),
  ]) assert.equal(receive(db, bad), null);
  assert.equal(receive(db, ' ' + code + '\n').code, code);
});

test('a second challenge requires confirmation and invalid input cannot erase either run', () => {
  const log = { multi: newShelf() };
  const regular = courier(db, log.multi);
  regular.take(0);
  const before = regular.snapshot();
  const a = challenge(db, 0, ids);
  const b = challenge(db, 0, ids, 'all');
  assert.equal(loadRace(db, log, a.code), 'ready');
  const memory = log.rival.memory;
  const game = courier(db, memory, [a.job]);
  assert.equal(game.open(1), false);
  for (const id of ids) assert.ok(game.take(id));
  assert.equal(game.winners().size, 1);
  assert.equal(loadRace(db, log, a.code), 'ready');
  assert.equal(loadRace(db, log, b.code), 'confirm');
  assert.equal(loadRace(db, log, 'broken', true), 'invalid');
  assert.equal(log.rival.memory, memory);
  assert.equal(loadRace(db, log, b.code, true), 'ready');
  assert.equal(log.rival.memory.slots.size, 0);
  assert.deepEqual(before, regular.snapshot());
  assert.equal(regular.winners().size, 0);
});

test('splits reveal delivered parcels only and mixed results do not count as wins', () => {
  const race = challenge(db, 0, ids);
  assert.ok(standings(race, begin(first)).rows.every(r => r.lead === null));
  const part = replay(db, first, ids).find(s => s.done && !complete(first, s));
  const split = standings(race, part);
  assert.equal(split.outcome, undefined);
  assert.ok(split.rows.some(r => r.lead === 0));
  assert.ok(split.rows.some(r => r.lead === null));
  const outcome = changes => standings(race, { ...route, ...changes }).outcome;
  assert.equal(outcome({ spent: route.spent - 100 }), 'win');
  assert.equal(outcome({ rides: route.rides + 1 }), 'loss');
  assert.equal(outcome({ time: route.time - 10, spent: route.spent + 100 }), 'split');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { replay, complete } from '../public/god/introductions/dispatch-batch.js';
import { manifests } from '../public/god/introductions/dispatch-manifests.js';
import {
  blueprint, parseDesign, testDesign, catalogue, newParcel, changeOrder,
} from '../public/god/introductions/dispatch-design.js';
import {
  instructions,
} from '../public/god/introductions/dispatch-timeline.js';

import { challenge, receive } from '../public/god/introductions/dispatch-race.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const first = manifests[0];
const tryJob = job => testDesign(db, blueprint(job), new AbortController().signal, async () => {});

test('every preset can be cloned, checked and played independently of its original index', async () => {
  for (const source of manifests) {
    const data = blueprint(source);
    const { job, routes } = await tryJob(source);
    assert.deepEqual(job.parcels, source.parcels);
    assert.ok(routes.length);
    for (const { plan } of routes) {
      const proof = instructions(plan);
      const offer = challenge(db, data, proof);
      assert.ok(offer.code.startsWith('BAG2'));
      assert.ok(!offer.code.includes(source.title[0]));
      const restored = receive(db, offer.code);
      assert.deepEqual(restored.job, job);
      assert.deepEqual(restored.opponent, plan);
      assert.equal(receive(db, offer.code.replace('BAG2', 'BAG1')), null);
      const strict = challenge(db, restored.index, proof, 'all', 10);
      assert.equal(receive(db, strict.code).opponent.time, plan.time);
    }
  }
});

test('single-constraint repairs retain all other settings and include a playable witness', async () => {
  const trials = [
    ['capacity', { capacity: 1 }], ['budget', { budget: 1 }], ['max', { max: 1 }],
    ['due', { parcels: first.parcels.map(p => ({ ...p, due: 530 })) }],
  ];
  for (const [kind, change] of trials) {
    const input = { ...first, ...change };
    const before = structuredClone(input);
    const answer = await tryJob(input);
    assert.deepEqual(answer.routes, []);
    const option = answer.suggestions.find(a => a.kind === kind);
    assert.ok(option, kind);
    const copy = structuredClone(option.job);
    if (kind === 'due') {
      for (const [i, p] of copy.parcels.entries()) {
        assert.ok(p.due >= input.parcels[i].due);
        p.due = input.parcels[i].due;
      }
    } else {
      assert.ok(copy[kind] > input[kind]);
      copy[kind] = input[kind];
    }
    assert.deepEqual(blueprint(copy), blueprint(input));
    const route = replay(db, option.job, instructions(option.plan));
    assert.ok(complete(option.job, route.at(-1)));
    assert.deepEqual(input, before);
  }
});

test('a newly written shift works without any preset endpoints or item order assumptions', async () => {
  const leg = [...db.byId.values()].find(l => l.depart > 400 && l.arrive < 1100 && l.fare > 0);
  const job = {
    from: leg.from, open: leg.depart - 10, max: 1, capacity: 3, budget: leg.fare,
    parcels: [0, 1].map(i => ({
      from: leg.from, to: leg.to, release: leg.depart - 10, due: leg.arrive + 10,
      size: 1 + i, name: catalogue[40 + i],
    })),
  };
  const ids = [0, 1, leg.id];
  const original = challenge(db, blueprint(job), ids);
  assert.ok(original);
  assert.equal(original.opponent.track.at(-1).deliveries[0].index, 0);
  const copy = parseDesign(original.index).job;
  assert.ok(changeOrder(copy, 0, 1));
  assert.equal(copy.parcels[0].name, catalogue[41]);
  assert.equal(changeOrder(copy, 0, -1), false);
  assert.equal(changeOrder(copy, 0, 0), false);
  assert.equal(changeOrder(copy, 1, 1), false);
  const next = newParcel(copy);
  assert.equal(next.from, leg.to);
  assert.equal(next.to, leg.from);
  assert.notEqual(next.name, catalogue[41]);
  assert.ok((await tryJob(copy)).routes.length);
  assert.equal(challenge(db, blueprint(job), ids.slice(1)), null);
  assert.equal(challenge(db, blueprint({ ...job, budget: leg.fare - 1 }), ids), null);
});

test('designer rejects unknown labels, out-of-range fields, impossible windows and extra fields', () => {
  for (const [field, value] of [
    [0, 'unknown'], [1, 1440], [1, NaN], [2, Infinity], [2, -1], [3, 0], [4, 7], [4, 1.5],
    [5, []], [5, Array(7).fill(blueprint(first)[5][0])], [5, null],
  ]) {
    const data = blueprint(first);
    data[field] = value;
    assert.ok(parseDesign(data).issue);
  }
  for (const [field, value] of [
    [0, {}], [1, first.from], [2, -1], [3, 360], [3, 1440], [4, 3], [5, catalogue.length], [5, '0'], [6, true],
  ]) {
    const data = blueprint(first);
    data[5][0][field] = value;
    assert.equal(parseDesign(data).index, 0);
  }
  assert.equal(parseDesign([...blueprint(first), 'extra']).issue, 'format');
});

test('editing a draft can interrupt both a live search and a repair pass', async () => {
  const stop = new AbortController();
  const result = await testDesign(db, blueprint(first), stop.signal, async () => stop.abort());
  assert.equal(result, null);
  assert.equal(await testDesign(db, null, stop.signal), null);
  const repair = new AbortController();
  const kinds = [];
  const aborted = await testDesign(db, blueprint({ ...first, budget: 1 }), repair.signal, async () => {}, key => {
    kinds.push(key);
    repair.abort();
  });
  assert.equal(aborted, null);
  assert.deepEqual(kinds, ['budget']);
});

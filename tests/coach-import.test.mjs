import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as settle } from 'node:timers/promises';
import { coachImport } from '../public/traffic-ext/bus-net.js';

test('a failed timetable module can recover on the next explicit request after cooldown', async t => {
  let time = 0, attempts = 0;
  t.mock.method(performance, 'now', () => time);
  const installed = [];
  const loader = coachImport(async () => {
    if (++attempts === 1) throw Error('offline');
    return 'ready';
  }, module => installed.push(module));
  loader.request();
  await settle();
  time = 14999;
  for (let i = 0; i < 100; i++) {
    loader.clear();
    loader.request();
  }
  assert.equal(attempts, 1);
  time++;
  await settle();
  assert.equal(attempts, 1);
  loader.request();
  await settle();
  assert.deepEqual(installed, ['ready']);
  assert.equal(attempts, 2);
});

test('a pending module follows the current visit without retaining departed boards', async () => {
  let attempts = 0, finish, stop;
  const installed = [];
  const loader = coachImport(() => {
    attempts++;
    return new Promise(resolve => { finish = resolve; });
  }, () => installed.push(stop));
  for (stop = 0; stop < 500; stop++) {
    loader.request();
    loader.clear();
  }
  assert.equal(attempts, 1);
  stop = '고현';
  loader.request();
  finish({});
  await settle();
  assert.deepEqual(installed, ['고현']);
  assert.equal(attempts, 1);
  stop = '목포';
  loader.request();
  loader.clear();
  finish({});
  await settle();
  assert.deepEqual(installed, ['고현']);
});

test('only an active visit can schedule the terminal alias retry', async () => {
  let fail, retries = 0;
  const loader = coachImport(() => new Promise((_, reject) => { fail = reject; }),
    assert.fail, () => retries++);
  loader.request();
  loader.clear();
  fail(Error('offline'));
  await settle();
  assert.equal(retries, 0);
  loader.request();
  fail(Error('offline'));
  await settle();
  assert.equal(retries, 1);
});

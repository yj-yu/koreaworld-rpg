// node --test tests/npc-worker-fallback.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { create } from '../public/npc/npc-sim.js';
import * as regionMod from '../public/npc/region-pop.js';

const bytes = readFileSync(new URL('../public/data/citizens/capacity.bin', import.meta.url));
const cap = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const options = {
  count: 32, econ: false, nationsim: false,
  toLL: (x, z) => [37.95 - (z - 160000) / 111000, 124.7 + (x - 160000) / 88000],
};

function setup(t, overrides) {
  let worker;
  const original = globalThis.Worker;
  const messages = [];
  globalThis.Worker = class {
    constructor() { worker = this; }
    postMessage(m) { messages.push(m); }
    terminate() { this.stopped = true; }
  };
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const sim = create(cap, { ...options, ...overrides });
  t.after(() => {
    sim.dispose();
    if (original === undefined) delete globalThis.Worker;
    else globalThis.Worker = original;
  });
  return { sim, worker, messages };
}

test('a failed worker clears the census gate and ignores queued messages', t => {
  const { sim, worker, messages } = setup(t);
  assert.ok(sim.censusOn);
  sim.prep([[320, 320]], 12, false);
  const request = messages.find(m => m.t === 'census');
  assert.ok(request);
  const late = worker.onmessage, fail = worker.onerror;
  fail({ message: 'module load failed' });
  assert.ok(worker.stopped);
  assert.equal(sim.censusOn, false);
  assert.equal(sim.gen, 1);
  late({ data: { ...request, rows: {}, stats: { n: 100 } } });
  fail({});
  assert.equal(sim.census, null);
  assert.equal(sim.gen, 1);
  assert.equal(sim.seoul.N, options.count);
});

test('a complete Seoul response awaiting warm-up survives the worker failure once', t => {
  const { sim, worker } = setup(t, { census: false });
  const timer = t.mock.method(globalThis, 'setTimeout', () => {});
  const P = { ready: true };
  worker.onmessage({ data: { t: 'seoul', P } });
  worker.onmessageerror({});
  assert.equal(sim.seoul, P);
  timer.mock.calls[0].arguments[0]();
  assert.equal(sim.gen, 1);
});

test('a null Seoul result cannot leave the simulation waiting indefinitely', t => {
  const { sim, worker } = setup(t, { census: false });
  worker.onmessage({ data: { t: 'seoul', P: null } });
  assert.ok(worker.stopped);
  assert.equal(sim.seoul.N, options.count);
});

test('failed in-flight region migrates to the local reader and keeps verified island owners', t => {
  // Both synthetic cells are closer to the first district centre. The
  // second one belongs to a different district, as recorded by its tile.
  const units = [
    { short: '인천', name: '옹진군', lat: 37.4, lon: 126.6, area: 170 },
    { short: '전남광주', name: '신안군', lat: 34.8, lon: 126.1, area: 650 },
  ];
  const idx = { tiles: [9, 9, 10, 9], islands: [[9, 9, '인천', '옹진군'], [10, 9, '전남광주', '신안군']] };
  const korea = [{ units }, { gus: [] }, { provinces: ['서울', '인천', '전남'] }, idx];
  const kcap = key => key === '9_9' ? new Map([[1023, [120, 40, 20, 2, 1]]])
    : key === '10_9' ? new Map([[992, [320, 40, 20, 2, 1]]]) : undefined;
  const { sim, worker, messages } = setup(t, { korea, kcap, regionMod, census: false });
  const late = worker.onmessage;
  sim.region(320, 320);
  const pending = messages.find(m => m.t === 'region');
  assert.ok(pending);
  worker.onerror({});
  sim.prep([[320, 320]], 12, false);
  assert.equal(sim.P.region.label, '전남 신안군');
  assert.equal(sim.dongOf(13 * 28 + 13).name, '옹진군');
  assert.equal(sim.dongOf(13 * 28 + 14).name, '신안군');
  assert.equal(sim.dongOf(13 * 28 + 14).prov, '전남');
  assert.equal(sim.dongOf(0), null);
  late({ data: { ...pending, nat: {}, P: { stale: true } } });
  assert.equal(sim.region(320, 320).P, sim.P);
});

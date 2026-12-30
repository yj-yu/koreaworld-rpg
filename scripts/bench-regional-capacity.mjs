// node scripts/bench-regional-capacity.mjs [--quick]
// Mobile Chromium emulation. Measures decoded worker cache costs in isolation.
// Inflation, I/O, rendering and population generation are outside the timers.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { chromium } from 'playwright';

const quick = process.argv.includes('--quick');
const settings = quick
  ? { samples: 3, warmup: 4, scans: 3, decodes: 2, copies: 4 }
  : { samples: 9, warmup: 12, scans: 10, decodes: 4, copies: 8 };
const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const { tiles } = JSON.parse(read('data/npc/korea-capacity.json'));
const rows = [];
for (let i = 0; i < tiles.length; i += 2) {
  const key = tiles[i] + '_' + tiles[i + 1];
  const bytes = inflateRawSync(read('korea/cp_' + key + '.bin'));
  rows.push({ key, bytes, count: bytes.readUInt16LE(4) });
}
rows.sort((a, b) => a.count - b.count);
const sets = {
  tiny: rows.slice(0, 16),
  sparse: rows.filter(t => t.count >= 8 && t.count < 64).slice(0, 16),
  dense: rows.slice(-16),
  mixed: Array.from({ length: 16 }, (_, i) => rows[Math.floor(i * rows.length / 16)]),
};

// This function executes entirely in the browser. Keep the same input buffers
// live for both variants, and give each cache its own copies as in production.
async function prepare({ moduleURL, input, settings }) {
  const { decodeKCap, packedKCap } = await import(moduleURL);
  const buffers = input.map(s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const scratch = [0, 0, 0, 0, 0];
  const create = decoder => buffers.map(buffer => decoder(buffer.slice(0)));
  const baseline = create(decodeKCap), packed = create(packedKCap);
  let hash = 2166136261, count = 0;
  const add = v => { hash = Math.imul(hash ^ v, 16777619) >>> 0; };
  for (let i = 0; i < buffers.length; i++) {
    const expected = new DataView(buffers[i]).getUint16(4, true);
    if (baseline[i].size !== expected || packed[i].size !== expected) throw Error('Row count mismatch at tile ' + i);
    count += expected;
    for (let slot = 0; slot < 1024; slot++) {
      const a = baseline[i].get(slot), b = packed[i].get(slot, scratch);
      if (!a && !b) continue;
      if (!a || !b || a.some((v, k) => v !== b[k])) throw Error('Row mismatch at tile ' + i + ', slot ' + slot);
      add(i); add(slot);
      for (const v of a) add(v);
    }
  }

  function trial(decoder, cache) {
    let check = 0;
    function lookup() {
      let sum = 0;
      for (const tile of cache) for (let slot = 0; slot < 1024; slot++) {
        const r = tile.get(slot, scratch); // Map ignores the worker's optional scratch argument.
        if (r) sum += r[0] + r[1] + r[2] + r[3] + r[4];
      }
      return sum;
    }
    function decode() {
      let size = 0;
      for (const tile of create(decoder)) size += tile.size;
      return size;
    }
    function time(fn, reps) {
      const start = performance.now();
      for (let i = 0; i < reps; i++) check += fn();
      return (performance.now() - start) / reps;
    }
    for (let i = 0; i < settings.warmup; i++) check += lookup() + decode();
    const scanMs = [], decodeMs = [];
    return {
      sample() {
        scanMs.push(time(lookup, settings.scans));
        decodeMs.push(time(decode, settings.decodes));
      },
      result: () => ({ scanMs, decodeMs, check }),
      retain() { globalThis.kept = Array.from({ length: settings.copies }, () => create(decoder)); },
    };
  }
  globalThis.trials = [trial(decodeKCap, baseline), trial(packedKCap, packed)];
  return { count, hash };
}

function timing(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  return { median: +sorted[sorted.length >> 1].toFixed(4), samples: values.map(v => +v.toFixed(4)) };
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ isMobile: true, viewport: { width: 390, height: 844 }, offline: true });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const moduleURL = 'data:text/javascript;base64,' + read('npc/capacity-tile.js').toString('base64');
  async function memory() {
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await session.send('Runtime.getHeapUsage');
    return usedSize + backingStorageSize;
  }
  console.log(JSON.stringify({
    chromium: browser.version(), emulatedCpuSlowdown: 4, ...settings,
    units: 'ms per 16-tile cache with buffer copies, ms per 16384-slot scan, retained bytes per cache',
    memory: 'Post-GC delta of JS heap plus backing stores. Small deltas can be noisy or negative.',
  }));
  for (const [name, entries] of Object.entries(sets)) {
    const keys = entries.map(t => t.key);
    if (new Set(keys).size !== 16) throw Error('Need 16 distinct tiles for ' + name);
    const input = entries.map(t => t.bytes.toString('base64'));
    const verified = await page.evaluate(prepare, { moduleURL, input, settings });
    await session.send('HeapProfiler.collectGarbage');
    const results = await page.evaluate(samples => {
      const t = globalThis.trials;
      for (let i = 0; i < samples; i++) {
        t[i % 2].sample();
        t[1 - i % 2].sample();
      }
      return t.map(x => x.result());
    }, settings.samples);
    if (results[0].check !== results[1].check) throw Error('Timed checksum mismatch for ' + name);
    const report = { name, keys, ...verified, checksum: results[0].check };
    for (const [i, variant] of ['map', 'packed'].entries()) {
      const before = await memory();
      await page.evaluate(i => globalThis.trials[i].retain(), i);
      const bytes = Math.round((await memory() - before) / settings.copies);
      await page.evaluate(() => { globalThis.kept = null; });
      const { scanMs, decodeMs } = results[i];
      report[variant] = { bytes, scanMs: timing(scanMs), decodeMs: timing(decodeMs) };
    }
    console.log(JSON.stringify(report));
  }
} finally {
  await browser.close();
}

// node scripts/trail-atlas/benchmark.mjs
// Warm CPU measurements on the local Chromium build, not a device test.
// No pass/fail threshold is attached to scheduler-dependent timings.
import { readFileSync } from 'node:fs';
import { launchBrowser } from './browser.mjs';
import { readIndex, readSection } from '../../public/trails/data.js';

const root = new URL('../../public/', import.meta.url);
const file = path => readFileSync(new URL(path, root), 'utf8');
const { origin } = JSON.parse(file('chunks/manifest.json'));
const index = file('data/trails/index.json');
const { routes } = readIndex(JSON.parse(index));
function selectSamples() {
  const rows = [];
  for (const [r, route] of routes.entries()) {
    for (const key of route.pages) {
      const text = file('data/trails/' + key + '.json');
      const page = JSON.parse(text);
      for (const item of Object.keys(page)) {
        const i = Number(item);
        const section = readSection(route, i, page);
        rows.push({ r, i, key, count: section.points.length, bytes: Buffer.byteLength(text),
          pins: section.stops.length, bike: route.kind === 'bicycle' });
      }
    }
  }
  const cases = [];
  function add(name, row) {
    const { r, i, key, bytes } = row;
    cases.push({ name, r, i, bytes, text: file('data/trails/' + key + '.json') });
  }
  for (const bike of [false, true]) {
    const group = rows.filter(row => row.bike === bike).sort((a, b) => a.count - b.count);
    const mode = bike ? 'cycle' : 'walk';
    add(mode + ' median vertices', group[Math.floor(group.length / 2)]);
    add(mode + ' max vertices', group.at(-1));
  }
  add('most stops', rows.sort((a, b) => b.pins - a.pins)[0]);
  add('largest page', rows.sort((a, b) => b.bytes - a.bytes)[0]);
  return cases;
}

async function benchmark({ index, origin, cases }) {
  const { readIndex, readSection } = await import('/trails/data.js');
  const { createProgress } = await import('/trails/progress.js');
  const { launchGuidance } = await import('/trails/guidance.js');
  const { createReader } = await import('/trails/reader.js');
  const catalog = () => readIndex(JSON.parse(index));
  const { routes } = catalog();
  const xz = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
  let checksum = 0;
  // Each sample is a group of operations. Report the median and p95 of
  // those group averages, never the latency of a network or paint request.
  function time(action, batch, samples = 40) {
    for (let i = 0; i < 10; i++) checksum += action();
    const times = [];
    for (let n = 0; n < samples; n++) {
      const before = performance.now();
      for (let j = 0; j < batch; j++) checksum += action();
      times.push((performance.now() - before) / batch);
    }
    times.sort((a, b) => a - b);
    const at = p => Number(times[Math.ceil(samples * p) - 1].toFixed(4));
    return { samples, batch, medianMs: at(.5), p95Ms: at(.95) };
  }
  const catalogMs = time(() => catalog().routes.length, 2);
  const details = [];
  for (const { name, r, i, text, bytes } of cases) {
    const route = routes[r];
    const decode = () => readSection(route, i, JSON.parse(text));
    const section = decode();
    const cycling = route.kind === 'bicycle';
    const metric = section.points.map(([lon, lat]) => xz(lat, lon));
    const tracker = createProgress(metric, { cycling });
    const map = { dest: null };
    const st = { mode: 'walk', pos: { x: metric[0][0], z: metric[0][1] } };
    const steps = 128;
    const samples = Array.from({ length: steps }, (_, j) => {
      const s = Math.min(section.lengthM * .9, steps * (cycling ? 12 : 4)) * j / steps;
      const [lon, lat] = section.at(s);
      return xz(lat, lon);
    });
    let cursor = 0;
    function update() {
      const half = cursor % (2 * steps);
      const [x, z] = samples[half < steps ? half : steps * 2 - half - 1];
      return tracker.update(x, z, 1500 * cursor++).remainingM;
    }
    function launch() {
      const handle = launchGuidance({
        map, st, xz, id: route.id, label: route.name, points: section.points, cycling,
      });
      handle.stop();
      return handle.snapshot.lengthM;
    }
    const decodeMs = time(() => decode().points.length, 8);
    const launchStopMs = time(launch, metric.length < 100 ? 32 : 2);
    // Short traces often finish below the browser timer resolution in a
    // small batch. Amortize those reads over a full simulated round trip.
    const updateMs = time(update, metric.length < 100 ? 256 : 64);
    if (map.dest !== null || globalThis.__mapLayers?.length) throw Error('Navigation leaked');
    details.push({ name, id: route.id, index: i, bytes, points: metric.length,
      stops: section.stops.length, decodeMs, launchStopMs, updateMs });
  }

  // Exercise cancellation inside Chromium too. The fake transport ignores
  // AbortSignal and resolves with a valid page after the panel closed.
  const example = cases[0];
  let aborted, deliver;
  const reader = createReader((_url, { signal }) => {
    aborted = signal;
    return new Promise(resolve => { deliver = resolve; });
  });
  const pending = reader.section(routes[example.r], example.i);
  reader.dispose();
  deliver(new Response(example.text));
  const cancelled = await pending.then(() => false, error => error.message === 'Cancelled');
  if (!cancelled || !aborted.aborted || !Number.isFinite(checksum)) throw Error('Invalid sample');
  return { viewport: [innerWidth, innerHeight], touch: navigator.maxTouchPoints,
    cancelled, catalogMs, details };
}

const cases = selectSamples();
const browser = await launchBrowser();
try {
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const context = await browser.newContext({
      viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1,
    });
    try {
      const page = await context.newPage();
      await page.route('**/*', request => {
        const url = new URL(request.request().url());
        if (url.origin !== 'https://trail.test') return request.abort();
        if (url.pathname === '/') {
          return request.fulfill({ contentType: 'text/html',
            body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' });
        }
        if (!/^\/trails\/[a-z-]+\.js$/.test(url.pathname)) return request.abort();
        return request.fulfill({ contentType: 'text/javascript', body: file(url.pathname.slice(1)) });
      });
      await page.goto('https://trail.test/');
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const result = await page.evaluate(benchmark, { index, origin, cases });
      console.log(JSON.stringify({ chromium: browser.version(), mobile, cpuRate: 4, ...result }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

// Which ground the tide lays bare: wide mud in the west, none in the east, harbours and the middle of straits always under water
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CELL, S, createTidalFlats, flatAt, harbour, moment } from '../public/nature/tidal-flats.js';
import { N, M, seaMap, createSea } from '../public/nature/sea.js';
import { PORTS } from '../public/harbours/ports.js';

const run = it => { let s; do s = it.next(); while (!s.done); return s.value; };

// ---- places ----

const west = flatAt(37.595, 126.42, 9);
assert(west.width > 3000 && west.mud > .9, 'south of Ganghwa');
assert(flatAt(34.84, 127.49, 3.6).width > 2000, 'bay of Suncheon');
assert.equal(flatAt(37.8, 128.95, .3).width, 0, 'Gangneung');
const rocky = flatAt(34.7, 128.4, 3);
assert(rocky.width < 100, `off Tongyeong ${rocky.width}`);
// no step at the rim of a flat
for (let lat = 36.9; lat < 38; lat += .002) {
  const jump = Math.abs(flatAt(lat, 126.42, 9).width - flatAt(lat + .002, 126.42, 9).width);
  assert(jump < 1.2 * .002 * 111e3, `${lat}: ${jump}`); // the reach changes by less than 1.2 m a metre
}
assert.equal(harbour(...PORTS.mokpo.at), 1);
assert.equal(harbour(PORTS.mokpo.at[0] + 2000, PORTS.mokpo.at[1]), 0);

// ---- the picture for the shader ----

const cell = (map, x, z) => { const o = ((N + Math.round(z / CELL) + S / 2) * N + S + Math.round(x / CELL) + S / 2) * 4; return [...map.data.subarray(o, o + 4)]; };
const place = () => ({ width: 1600, mud: 1 });
const shore = (x, z) => z > -1500 ? 1 : -1;
const open = run(seaMap(0, 0, (x, z) => shore(x, z) > 0 ? 3 : 5, shore, undefined, place));
assert.equal(open.data.length, N * (N + M) * 4, 'no byte more than before');
let last = -1;
for (let z = -1500; z < 0; z += 100) {
  const [red] = cell(open, 0, z);
  assert(red >= last, 'the ground falls away from the shore');
  last = red;
}
const half = cell(open, 0, -1500 + 800)[0] / 255;
assert(Math.abs(half - .5) < .08, `half way out: ${half}`);
assert.equal(cell(open, 0, 600)[0], 255, 'beyond the lowest water line');
assert.equal(cell(open, 0, -1000)[3], 255);
// a strait 1,200 m wide keeps water in the middle, though flats here could reach 1,600 m
const bank = (x, z) => Math.abs(z) < 600 ? 1 : -1;
const strait = run(seaMap(0, 0, (x, z) => bank(x, z) > 0 ? 3 : 5, bank, undefined, place));
assert(cell(strait, 0, 0)[0] === 255, 'the channel');
assert(cell(strait, 0, -500)[0] < 120, 'its edge falls dry');
// without flats that quarter stays empty and the rest is the same
const plain = run(seaMap(0, 0, (x, z) => bank(x, z) > 0 ? 3 : 5, bank));
assert.deepEqual(cell(plain, 0, -500), [0, 0, 0, 0]);
for (let q = 0; q < N * N * 4; q += 997) assert.equal(plain.data[q], strait.data[q]);

// ---- the level ----

const day = Date.parse('2026-12-25T09:30:00+09:00');
assert.equal(moment({ hour: 11.65 }, day), Date.parse('2026-12-25T11:39:00+09:00'), 'the clock of the game');
assert.equal(moment(null, day), day);
assert.equal(moment({ clockH: () => 0 }, day), Date.parse('2026-12-25T00:00:00+09:00'));
assert.equal(moment({ clockH: () => 19.5 }, day), Date.parse('2026-12-25T19:30:00+09:00'));
assert.equal(moment({ clockH: () => NaN }, day), day);
assert.equal(moment({ clockH: 6 }, day), Date.parse('2026-12-25T06:00:00+09:00'));
assert.equal(moment({ hour: 0, clockH: () => 17 }, day), Date.parse('2026-12-25T00:00:00+09:00'));
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 };
const xz = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const flats = createTidalFlats({ json: async f => JSON.parse(readFileSync('public/data/' + f, 'utf8')) });
assert.deepEqual(flats.now({ hour: 9 }), [1, 0, 0, 0], 'off until a coast is known');
const at = await flats.settle(origin, ...xz(37.59, 126.44));
assert(at(...xz(37.59, 126.44)).width > 3000);
const [share, metres, , on] = flats.now({ hour: 9 });
assert(share >= 0 && share <= 1 && metres > 8 && on === 1);
assert.equal(await flats.settle(origin, ...xz(37.8, 128.95)), null);
assert.equal(flats.now({ hour: 9 })[3], 0, 'off on the east coast');

// A nearby rebuild keeps the current map visible. Hold the work queue
// between frames, fail once, then let the replacement complete.
{
  const previous = { game: globalThis.__game, sea: globalThis.__koopSea, work: globalThis.__koopWork };
  const u = new Float32Array(24);
  const frame = () => new Promise(resolve => setImmediate(resolve));
  let now = 0, queued;
  const clock = Object.getOwnPropertyDescriptor(performance, 'now');
  Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
  globalThis.__game = { hour: 9, manifest: { origin }, streamer: {
    hasTerrainAt: () => false, korea: { atlas: { lcTiles: [] }, macroCoverAt: () => 3 },
  } };
  globalThis.__koopSea = { tSea: { value: null }, uSea: { value: u } };
  globalThis.__koopWork = { run: () => new Promise((resolve, reject) => { queued = { resolve, reject }; }) };
  class DataTexture {
    constructor(data) { this.image = { data }; }
    dispose() {}
  }
  const sea = createSea({ THREE: { DataTexture } });
  const map = x => ({ data: new Uint8Array(N * (N + M) * 4), box: [x, 0, .1, 1], wide: [x, 0, 1 / 128] });
  const [x, z] = xz(37.59, 126.44);
  try {
    sea.tick(x, z);
    await frame();
    queued.resolve(map(x));
    await frame();
    const first = sea.stats.tide.range;
    assert(first > 8);
    const to = x + 14000;
    now += 2000;
    sea.tick(to, z);
    await frame();
    sea.tick(to, z);
    assert.equal(u[17], Math.fround(first), 'pending map cannot change the visible water');
    const warn = console.warn;
    try {
      console.warn = () => {};
      queued.reject(new Error('interrupted sea map'));
      await frame();
    } finally { console.warn = warn; }
    assert.equal(sea.stats.tide.range, first, 'failed rebuild keeps the old tide');
    now += 21000;
    sea.tick(to, z);
    await frame();
    queued.resolve(map(to));
    await frame();
    assert.equal(sea.stats.maps, 2);
    assert.notEqual(sea.stats.tide.range, first);
    assert.equal(u[17], Math.fround(sea.stats.tide.range));
    assert.equal(u[0], Math.fround(to));
  } finally {
    sea.dispose();
    if (clock) Object.defineProperty(performance, 'now', clock);
    else delete performance.now;
    globalThis.__game = previous.game;
    globalThis.__koopSea = previous.sea;
    globalThis.__koopWork = previous.work;
  }
}

// ---- the shader ----

const ground = [0, 1].map(i => readFileSync(`data/shaders/streamer-shaders/terrain.${i}.glsl`, 'utf8')).join('');
assert(ground.includes('uniform vec4 uSea[6]') && readFileSync('src/streamer.js', 'utf8').includes('new Float32Array(24)'));
assert(ground.indexOf('float bare=0.') < ground.indexOf('bed=mix(bed,max(-overM,0.),flatK)'));
assert(/if\(uSea\[4\]\.w>\.5&&wM>\.001\)/.test(ground), 'no cost away from the coast');
// The sea share is fractional in an estuary. A flooded flat must
// keep the adjacent river colour, and exposed mud must not reflect it.
assert.ok(ground.includes('riverBed=mix(tL,mud,bare*mudEdge)'));
assert.ok(ground.includes('tL=mix(riverBed,mix(tL,sea,cover),seaK)'));
assert.ok(ground.includes('wM=mix(wM*(1.-bare),cover,seaK)'));
console.log('[OK] tidal flats');

// The sound of the countryside (public/countryside/sound): what may be heard by season, hour, weather and region, the calls themselves in their real bands, buffers
// and sources within their limits, nothing before the player has unlocked sound, everything gone afterwards.
import assert from 'node:assert/strict';
import { testEnv, villagesAt } from './lib/countryside.mjs';
import { ROOM, SLICE, createBank, draw } from '../public/countryside/sound/bank.js';
import { KEEN, chimeHour, on } from '../public/countryside/sound/calendar.js';
import { MOST, airCut, floorOf, gainOf, levelAt, panOf } from '../public/countryside/sound/hearing.js';
import { createCountrySound, playedElsewhere, weatherOf } from '../public/countryside/sound/index.js';
import { CAP, CAP_LOW, createMixer } from '../public/countryside/sound/mixer.js';
import { GROVES, createPlaces, isTemple } from '../public/countryside/sound/places.js';
import { schedule, water } from '../public/countryside/sound/schedule.js';
import { VOICES, bytesOf } from '../public/countryside/sound/voices.js';
import { stageOf } from '../public/countryside/paddy/calendar.js';
import { sunAt } from '../public/countryside/animals/calendar.js';
import { sites as villageSites } from '../public/countryside/village/index.js';

const all = Object.values(VOICES);
const wait = ms => new Promise(r => setTimeout(r, ms));
const finished = steps => { let r; do r = steps.next(); while (!r.done); return r.value; };
const steady = () => { let k = 0; return () => (k = (k * 16807 + 11) % 2147483647) / 2147483647; };

// ---- the calls ----

/** Fourier transform of n values of x, every `gap`th from `at`: [real, imaginary]. n is a power of two */
function fourier(x, n, at = 0, gap = 1) {
  if (n === 1) return [[x[at] || 0], [0]];
  const [ar, ai] = fourier(x, n / 2, at, gap * 2);
  const [br, bi] = fourier(x, n / 2, at + gap, gap * 2);
  const [re, im] = [new Float64Array(n), new Float64Array(n)];
  for (let k = 0; k < n / 2; k++) {
    const [c, s] = [Math.cos(2 * Math.PI * k / n), -Math.sin(2 * Math.PI * k / n)];
    const [u, v] = [br[k] * c - bi[k] * s, br[k] * s + bi[k] * c];
    re[k] = ar[k] + u; im[k] = ai[k] + v;
    re[k + n / 2] = ar[k] - u; im[k + n / 2] = ai[k] - v;
  }
  return [re, im];
}

/** Power by frequency */
function spectrum(data) {
  const n = 2 ** Math.ceil(Math.log2(data.length));
  const [re, im] = fourier(data, n);
  return Array.from({ length: n / 2 }, (_, k) => re[k] ** 2 + im[k] ** 2);
}

const drawn = new Map();
for (const v of all) {
  if (v.shared) continue;
  const { data, loud } = finished(draw(v));
  drawn.set(v.id, { data, loud });
  assert.equal(data.byteLength, bytesOf(v), v.id);
  let top = 0;
  let step = 0;
  data.forEach((s, i) => {
    top = Math.max(top, Math.abs(s));
    if (i) step = Math.max(step, Math.abs(s - data[i - 1]));
  });
  assert(data.every(Number.isFinite) && top > .7 && top <= .801, `${v.id}: peak ${top}`);
  assert(loud > .1 && loud < .6, `${v.id}: rms ${loud}`);
  const power = spectrum(data);
  const hz = k => k * v.rate / power.length / 2;
  const share = (lo, hi) => power.reduce((sum, p, k) => sum + (hz(k) >= lo && hz(k) <= hi ? p : 0), 0) / power.reduce((a, b) => a + b, 0);
  v.share = share;
  assert(share(...v.band) > .85, `${v.id}: ${share(...v.band).toFixed(2)} of its power in ${v.band} Hz`);
  assert(v.band[1] < v.rate / 2, `${v.id}: sampled too coarsely`);
  if (v.bed) {
    // the joint is no larger a step than those inside, and there is no hole or bump around it
    assert(Math.abs(data[0] - data.at(-1)) <= step, `${v.id}: a click at the joint`);
    const bend = i => Math.abs(data.at(i - 1) - 2 * data[i] + data[(i + 1) % data.length]);
    let most = 0;
    for (let i = 1; i < data.length - 1; i++) most = Math.max(most, bend(i));
    assert(bend(0) <= most && Math.abs(data.at(-2) - 2 * data.at(-1) + data[0]) <= most, `${v.id}: a kink at the joint`);
  } else {
    assert(Math.abs(data[0]) < .02 && Math.abs(data.at(-1)) < .02, `${v.id}: begins or ends with a click`);
    if (v.again[1] > 1) assert(data.slice(-Math.round(v.rate * .003)).every(s => Math.abs(s) < .3), `${v.id}: cut off before its next round`);
  }
}
// what was measured: tree frog 2.86 to 3.05 kHz, pond frog 1.93 +- .37, min-min cicada 4.17 +- .37, hawk owl .5 to .85, cuckoo .4 to .9
for (const [id, lo, hi, least] of [['treefrog', 2700, 3300, .75], ['pondfrog', 1565, 2300, .8], ['minmin', 3800, 4540, .7], ['hawkowl', 500, 850, .95]]) assert(VOICES[id].share(lo, hi) > least, id);
{
  // the cuckoo: the first note higher than the second, with a silence between them
  const [{ data }, { rate }] = [drawn.get('cuckoo'), VOICES.cuckoo];
  const crossings = (a, b) => { let n = 0; for (let i = Math.round(a * rate); i < b * rate; i++) if (data[i] < 0 !== data[i + 1] < 0) n++; return n / 2 / (b - a); };
  assert(crossings(.06, .15) > crossings(.36, .55) + 80);
  assert(data.slice(.2 * rate, .3 * rate).every(s => Math.abs(s) < .01));
}
assert.deepEqual(finished(draw(VOICES.treefrog)).data, drawn.get('treefrog').data, 'the same whenever it is drawn');

// ---- season, hour, weather ----

const GIMJE = { x: -10000, z: 196000 };
const moment = (month, date, hour, over = {}) => {
  const day = on(month, date);
  return { day, hour, month: month + (date - 1) / 31, sun: sunAt(GIMJE.x, GIMJE.z, day), rain: 0, wet: 0, humid: .6, tempC: null, wind: 2, ...over };
};
const keen = (id, ...when) => KEEN[id](moment(...when));

for (const id of Object.keys(VOICES)) {
  assert(KEEN[id], `no rule for ${id}`);
  for (let month = 1; month <= 12; month++) for (let hour = 0; hour < 24; hour += .5) {
    for (const over of [{}, { rain: .8, wet: 1, humid: 1, tempC: 24 }, { wind: 14, tempC: -10 }]) {
      const k = keen(id, month, 15, hour, over);
      assert(k >= 0 && k <= 1.0001, `${id}: ${k}`);
    }
  }
}
assert(keen('treefrog', 6, 15, 21) > .7 && keen('treefrog', 6, 15, 13) === 0);
assert(keen('treefrog', 6, 15, 13, { humid: .93 }) > 0, 'rain calls by day');
assert(keen('treefrog', 6, 15, 21, { rain: .5, wet: .8 }) > keen('treefrog', 6, 15, 21));
assert(keen('narrowmouth', 7, 1, 22) === 0 && keen('narrowmouth', 7, 1, 22, { wet: .9 }) > .8, 'only after rain');
assert(keen('minmin', 8, 10, 10) > .9 && keen('minmin', 8, 10, 23) === 0 && keen('minmin', 8, 10, 10, { rain: .5 }) === 0);
assert(keen('platypleura', 8, 1, 19) > keen('platypleura', 8, 1, 13) && keen('minmin', 8, 1, 19.5) === 0, 'who is left at dusk');
assert(keen('scopsowl', 5, 5, 22) > .8 && keen('scopsowl', 5, 5, 12) === 0 && keen('scopsowl', 5, 5, 2) > .8);
assert(keen('cuckoo', 5, 20, 6) > .8 && keen('cuckoo', 5, 20, 23) === 0 && keen('lessercuckoo', 5, 25, 23) > .5);
assert(keen('rooster', 1, 15, 6.5) > .8 && keen('rooster', 1, 15, 23) === 0);
assert(keen('combine', 10, 5, 11) > .9 && keen('combine', 10, 5, 11, { wet: .5 }) === 0 && keen('combine', 10, 5, 12.8) === 0);
const WINTER_IS_SILENT = ['treefrog', 'pondfrog', 'narrowmouth', 'minmin', 'opalifera', 'mongolica', 'platypleura', 'bellcricket', 'treecricket', 'bushcricket', 'cuckoo', 'lessercuckoo',
  'scopsowl', 'hawkowl', 'skylark', 'pheasant', 'dove'];
for (const id of WINTER_IS_SILENT) for (const month of [11, 12, 1]) for (let h = 0; h < 24; h++) assert.equal(keen(id, month, 20, h), 0, `${id} in month ${month}`);
{
  const chimes = Array.from({ length: 365 }, (_, d) => chimeHour(d, n => (d * 37 + n * 61) % 100 / 100)).filter(h => h !== null);
  assert(chimes.length > 60 && chimes.length < 200 && chimes.every(h => h > 6.5 && h < 7.9));
}
{
  const at = (month, date) => { const { stage, y } = stageOf(1, 35.8, 3, on(month, date)); return water({ stage, year: y }, on(month, date)); };
  assert(at(1, 10) === 0 && at(4, 10) === 0 && at(6, 12) === 1 && at(10, 20) === 0);
}

// ---- levels ----

assert(levelAt(VOICES.cuckoo, 100) - levelAt(VOICES.cuckoo, 200) > 6);
assert(levelAt(VOICES.cuckoo, 1000) > floorOf({ rain: 0, wind: 0 }), 'a cuckoo is heard over a kilometre');
assert(levelAt(VOICES.bellcricket, 200) < floorOf({ rain: 0, wind: 0 }), 'a small cricket is not');
assert(floorOf({ rain: 1, wind: 9 }) > floorOf({ rain: 0, wind: 2 }) + 12);
assert(airCut(400) < airCut(50) && airCut(1) === 18000);
assert(panOf(10, 0, [1, 0]) > .5 && panOf(-10, 0, [1, 0]) < -.5 && Math.abs(panOf(0, 10, [1, 0])) < 1e-9);
for (const v of all) for (const d of [0, 5, 60]) {
  const g = gainOf(levelAt(v, d), drawn.get(v.id)?.loud ?? .12);
  assert(g > 0 && g <= MOST);
}
assert(CAP * MOST * .8 * .55 < 1, 'all sources at once at their loudest do not clip');

// ---- places ----

/** Farm blocks all round, as public/nature/farmland.js leaves them in the scene */
const farms = { blocks: { get: () => ({ farm: 'rice', angle: .3 }) }, direction: () => .3 };
const scene = { userData: { farms }, getObjectByName: () => null };

async function look(env, x, z, day) {
  const places = createPlaces(env, scene);
  places.look(x, z, day, 0);
  await wait(30);
  for (let k = 0; k < 40; k++) places.look(x, z, day, 1 + k);
  await wait(30);
  for (let k = 0; k < 40; k++) places.look(x, z, day, 100 + k);
  return places.found;
}
const heard = (found, m, ear) => new Set(schedule(found, m, ear).map(c => c.voice.id));

const env = await testEnv({ cover: (x, z) => (Math.floor(x / 150) % 2 ? 11 : 1) });
const [village] = (await villagesAt(env, 35.8, 126.88)).filter(v => v.yards.length > 5);
assert(village, 'a village on the plain of Gimje');
const ear = { x: village.x, y: env.H(village.x, village.z) + 1.6, z: village.z };
{
  const blocks = new Map();
  const changed = { userData: { farms: { blocks: { get(key) {
    if (!blocks.has(key)) blocks.set(key, { farm: 'rice', angle: .3 });
    return blocks.get(key);
  } } } } };
  const places = createPlaces(env, changed);
  const survey = seconds => {
    for (let k = 0; k < 50; k++) places.look(ear.x, ear.z, on(6, 12), seconds);
    return places.found.paddies.length;
  };
  assert(survey(1) > 20);
  for (const key of blocks.keys()) blocks.set(key, { farm: 'orchard' });
  assert.equal(survey(20), 0, 'a replaced rice district no longer supplies paddy sounds');
  blocks.clear();
  assert(survey(40) > 20);
  const old = Object.getOwnPropertyDescriptor(performance, 'now');
  let elapsed = 0;
  try {
    Object.defineProperty(performance, 'now', { configurable: true, value: () => ++elapsed });
    places.look(ear.x, ear.z, on(6, 13), 41);
    places.look(ear.x, ear.z, on(1, 15), 42);
    assert.equal(places.found.paddies.length, 0, 'no old harvest while the next survey is pending');
  } finally {
    if (old) Object.defineProperty(performance, 'now', old);
    else delete performance.now;
  }
  assert(!heard(places.found, moment(1, 15, 22), ear).has('treefrog'));
}
{
  const found = await look(env, ear.x, ear.z, on(6, 12));
  assert(found.paddies.length > 20 && found.woods.length > 20 && found.cocks.length + found.dogs.length > 0);
  const june = heard(found, moment(6, 12, 22), ear);
  assert(june.has('treefrog') && !june.has('minmin') && !june.has('geese') && !june.has('rooster'));
  assert(schedule(found, moment(6, 12, 22), ear).filter(c => c.voice.id === 'treefrog').length === 2, 'frogs on two sides');
  const again = schedule(found, moment(6, 12, 22), ear);
  assert.deepEqual(again.map(c => c.key), schedule(await look(env, ear.x, ear.z, on(6, 12)), moment(6, 12, 22), ear).map(c => c.key), 'the same for everybody');
  assert(again.every((c, i) => !i || again[i - 1].level >= c.level) && new Set(again.map(c => c.key)).size === again.length);
  assert(!schedule(found, moment(6, 12, 22), ear, new Set(['treefrog'])).some(c => c.voice.id === 'treefrog'));

  const winter = await look(env, ear.x, ear.z, on(1, 15));
  for (let h = 0; h < 24; h++) for (const id of heard(winter, moment(1, 15, h, { wind: 1 }), ear)) assert(['dog', 'rooster', 'cow', 'chime', 'windbell'].includes(id), `${id} in January at ${h}`);
  const august = heard(await look(env, ear.x, ear.z, on(8, 12)), moment(8, 12, 11), ear);
  assert(august.has('minmin') && !august.has('cuckoo') && !august.has('treefrog'));
}
{
  // a combine works where a paddy is cut on that day or was the day before
  let combines = 0;
  for (let day = on(9, 25); day < on(11, 5); day += 2) {
    const found = await look(env, ear.x, ear.z, day);
    for (const c of schedule(found, { ...moment(10, 5, 11), day }, ear)) if (c.voice.id === 'combine') {
      combines++;
      assert(found.paddies.some(p => p.x === c.x && p.z === c.z && [0, 1].includes(day - Math.floor(p.year.harvest))));
    }
  }
  assert(combines > 3 && combines < 21, `${combines} days with a combine`);
}
{
  // skylarks sing over barley, which grows in the south and not at Cheorwon
  const larks = async (lat, lon) => {
    const [x, z] = env.xz(lat, lon);
    let n = 0;
    for (let k = 0; k < 6; k++) n += heard(await look(env, x + k * 900, z, on(4, 25)), moment(4, 25, 9), { x: x + k * 900, y: 25, z }).has('skylark');
    return n;
  };
  assert(await larks(35.82, 126.8) > 0, 'Gimje');
  assert.equal(await larks(38.22, 127.22), 0, 'Cheorwon');
}
{
  // geese in winter where the flocks of the birds theme are, by day on the fields and at night on the water
  const [x, z] = [-42120, 311640];
  const geese = async (month, date, hour) => {
    const list = schedule(await look(env, x, z, on(month, date)), moment(month, date, hour), { x, y: 5, z });
    return list.filter(c => c.voice.id === 'geese');
  };
  const [noon, night, july] = [await geese(1, 10, 12), await geese(1, 10, 23), await geese(7, 10, 12)];
  assert(noon.length && !july.length);
  assert(noon[0].d < 50 && night.every(c => c.d > noon[0].d));
}
{
  // bells at temples that stand, bamboo in its two groves and nowhere else
  assert(isTemple('강진 금곡사 삼층석탑') && !isTemple('경주 감은사지 동서 삼층석탑') && !isTemple('안동 도산서원'));
  const [x, z] = env.xz(GROVES[0].lat, GROVES[0].lon);
  const windy = moment(3, 5, 14, { wind: 6 });
  assert(heard(await look(env, x, z, windy.day), windy, { x, y: 25, z }).has('bamboo'));
  assert(!heard(await look(env, x + 3000, z, windy.day), windy, { x: x + 3000, y: 25, z }).has('bamboo'));
  assert(!heard(await look(env, x, z, windy.day), { ...windy, wind: .5 }, { x, y: 25, z }).has('bamboo'), 'still air');
}
{
  // the chime comes from a village that has a loudspeaker, on some mornings
  const near = (await villagesAt(env, 35.8, 126.88, 4000)).filter(v => villageSites(null, v.x, v.z, 600, env).some(s => s.from && s.v.key === v.key && s.customs.hall.includes('speaker'))).slice(0, 4);
  assert(near.length > 1);
  let mornings = 0;
  for (const v of near) {
    const found = await look(env, v.x, v.z, on(6, 1));
    for (let day = on(6, 1); day < on(6, 15); day++) {
      const hours = Array.from({ length: 340 }, (_, k) => 5 + k * .05).filter(h => heard(found, { ...moment(6, 1, h), day }, { x: v.x, y: 25, z: v.z }).has('chime'));
      assert(hours.every(h => h > 6.5 && h < 8) && hours.length < 8);
      mornings += hours.length > 0;
    }
  }
  assert(mornings > 5 && mornings < near.length * 14);
}

// ---- a stand-in for the audio of the browser ----

function audio() {
  const made = { buffers: 0, started: 0, live: new Set(), peak: 0 };
  const param = v => ({ value: v, setTargetAtTime(to, at, tau) { assert([to, at, tau].every(Number.isFinite) && tau > 0); this.value = to; } });
  const node = kind => ({ kind, to: null, connect(n) { this.to = n; return n; }, disconnect() { this.to = null; } });
  const ctx = {
    state: 'running', currentTime: 0, sampleRate: 48000, destination: node('out'),
    createGain: () => ({ ...node('gain'), gain: param(1) }),
    createBiquadFilter: () => ({ ...node('filter'), frequency: param(350) }),
    createStereoPanner: () => ({ ...node('pan'), pan: param(0) }),
    createBuffer(channels, n, rate) {
      made.buffers++;
      const data = new Float32Array(n);
      return { duration: n / rate, sampleRate: rate, length: n, getChannelData: () => data };
    },
    createBufferSource() {
      const s = { ...node('source'), buffer: null, loop: false, playbackRate: param(1), onended: null, end: Infinity,
        start(at = 0, offset = 0) {
          assert(s.buffer && s.to && offset >= 0);
          if (!s.loop) s.end = Math.min(s.end, at + (s.buffer.duration - offset) / s.playbackRate.value);
          made.started++;
          made.live.add(s);
          made.peak = Math.max(made.peak, made.live.size);
        },
        stop(at = ctx.currentTime) { s.end = Math.min(s.end, at); if (at <= ctx.currentTime) made.live.delete(s); },
      };
      return s;
    },
    pass(seconds) {
      ctx.currentTime += seconds;
      for (const s of [...made.live]) if (s.end <= ctx.currentTime) { made.live.delete(s); s.onended?.(); }
    },
  };
  return { ctx, made };
}

// ---- buffers ----
{
  const { ctx } = audio();
  let t = 0;
  const bank = createBank({ ctx, clock: () => (t += .25) }); // every reading of the clock takes a quarter of a millisecond
  const mine = all.filter(v => !v.shared);
  assert(mine.reduce((n, v) => n + bytesOf(v), 0) > ROOM, 'not all of them fit');
  bank.work([VOICES.treefrog]);
  assert(!bank.get(VOICES.treefrog), 'not at once');
  let looks = 0;
  for (; !bank.get(VOICES.treefrog); looks++) bank.work([VOICES.treefrog]);
  assert(looks > 3 && bank.stats.ms <= SLICE + .5, `${bank.stats.ms} ms in one look`);
  for (const v of mine) for (let k = 0; k < 400 && !bank.get(v); k++) {
    bank.work([v], new Set(['treefrog']));
    assert(bank.stats.bytes <= ROOM, `${bank.stats.bytes} bytes`);
  }
  assert(bank.get(VOICES.bamboo) && !bank.get(VOICES.pondfrog) && bank.get(VOICES.treefrog), 'the oldest goes, one that sounds stays');
  for (let k = 0; k < 9000; k++) bank.work(mine);
  assert(bank.stats.bytes <= ROOM);
  const { drawn: before } = bank.stats;
  for (let k = 0; k < 300; k++) bank.work(mine);
  assert.equal(bank.stats.drawn, before, 'nothing is drawn in turns when more is wanted than fits');
  bank.clear();
  assert(bank.stats.bytes === 0 && !bank.get(VOICES.treefrog));
}

// ---- who sounds ----
{
  const { ctx, made } = audio();
  const bank = { get: v => ({ buffer: ctx.createBuffer(1, Math.round((v.seconds) * (v.rate || 8000)), v.rate || 8000), loud: .2 }), work() {} };
  const mixer = createMixer({ ctx, out: ctx.destination, bank, rnd: steady() });
  const me = { x: 0, z: 0, right: [1, 0] };
  const list = all.flatMap((voice, i) => [0, 1, 2].map(k => ({ voice, key: `${voice.id}:${k}`, x: 20 + i, y: 0, z: 10 * k, d: 25 + i + 10 * k, strength: 1, level: 75 - i - k })));
  let calls = 0;
  for (let k = 0; k < 1200; k++) {
    mixer.play(list, me);
    assert(made.live.size <= CAP && mixer.sounding <= CAP, `${made.live.size} sources`);
    const slots = [...mixer.playing.values()];
    for (const v of all) assert(slots.filter(s => s.voice === v).length <= v.most, `${v.id} too often`);
    calls = Math.max(calls, slots.filter(s => !s.voice.bed).length);
    for (const s of slots) assert(s.gain.gain.value <= MOST && s.panner.pan.value >= -1 && s.panner.pan.value <= 1);
    ctx.pass(.5);
  }
  assert(made.live.size >= 4 && calls >= 1 && made.started > 40, 'beds leave room for calls');
  for (let k = 0; k < 200; k++) {
    mixer.play(list, me, { low: true });
    ctx.pass(.5);
    if (k > 2) assert(made.live.size <= CAP_LOW, `${made.live.size} sources on a weak device`);
  }
  // somebody who is suddenly far away hears nothing of it
  mixer.play([], { x: 9000, z: 0, right: [1, 0] });
  ctx.pass(.5);
  assert.equal(made.live.size, 0);
  // a chime comes once
  const chime = [{ voice: VOICES.chime, key: 'chime:a@1', x: 9, y: 0, z: 9, d: 13, strength: 1, level: 70 }];
  const from = made.started;
  for (let k = 0; k < 300; k++) { mixer.play(chime, me); ctx.pass(.5); }
  assert.equal(made.started, from + 1);
  mixer.play(list, me);
  mixer.dispose();
  ctx.pass(1);
  assert.equal(made.live.size, 0);
}

// ---- in the game ----
{
  const { ctx, made } = audio();
  const page = { hidden: false, on: {}, addEventListener(k, f) { this.on[k] = f; }, removeEventListener(k, f) { if (this.on[k] === f) delete this.on[k]; } };
  const pos = { x: ear.x, y: ear.y - 1.6, z: ear.z };
  const sfx = { on: true, street: null, ports: 0, port() { this.ports++; return { ctx, out: ctx.destination, edges: b => [0, b.duration], sample: () => null }; } };
  const real = Date.now;
  Date.now = () => Date.UTC(2026, 5, 12, 13); // 22:00 on 12 June in Korea
  globalThis.__game = { st: { mode: 'walk', pos }, scene, weather: { mode: 'clear', wetCover: 0, liveData: { tempC: 22, windSpeedMs: 2 } }, camera: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0] } } };
  globalThis.AudioContext = class { constructor() { assert.fail('a context of its own'); } };
  const sound = createCountrySound(env, scene, { doc: page, rnd: steady() });
  const run = async n => { for (let k = 0; k < n; k++) { sound.tick(pos.x, pos.z); ctx.pass(.5); if (k % 8 === 7) await wait(1); } };

  await run(20);
  globalThis.__koopSfx = sfx;
  await run(20);
  assert(!made.buffers && !sfx.ports, 'nothing without the sound and the context of the game');
  globalThis.__koopAC = ctx;
  ctx.state = 'suspended';
  await run(20);
  assert(!made.buffers && !made.started, 'nothing before the player has unlocked sound');
  ctx.state = 'running';
  const until = async done => { for (let k = 0; k < 400 && !done(); k++) await run(4); assert(done(), 'came in time'); };
  await until(() => made.live.size > 0);
  await run(60);
  assert(sound.stats.heard > 0 && sound.stats.bytes > 0 && sound.stats.bytes <= ROOM && made.peak <= CAP);
  assert([...sound.mixer.playing.values()].some(s => s.voice.id === 'treefrog'));

  page.hidden = true;
  page.on.visibilitychange();
  ctx.pass(.5);
  assert(made.live.size === 0 && sound.stats.bytes === 0, 'quiet and empty on a hidden page');
  page.hidden = false;
  await until(() => made.live.size > 0);
  for (const [why, change, back] of [
    ['the switch of the menu', () => { sfx.on = false; }, () => { sfx.on = true; }],
    ['not in the underground', () => { globalThis.__game.st.metro = {}; }, () => { delete globalThis.__game.st.metro; }],
    ['not high above', () => { pos.y += 2000; }, () => { pos.y -= 2000; }],
  ]) {
    change();
    await run(3);
    assert(made.live.size === 0 && sound.stats.bytes === 0, why);
    back();
    await until(() => made.live.size > 0);
  }
  sound.dispose();
  ctx.pass(.5);
  assert(made.live.size === 0 && !page.on.visibilitychange && !sound.places.found.paddies.length, 'nothing is left');

  const theme = await import('../public/countryside/sound/theme.js');
  assert(theme.id === 'sound' && theme.R === 0 && theme.sites(null, pos.x, pos.z, 40, env).length === 0);
  theme.away();
  Date.now = real;
}
assert.deepEqual([...playedElsewhere({ farmVehicles: { shown: [3, 1, 1] } }, { room: { alley: .5 } })], ['tiller', 'dog']);
assert.deepEqual([...playedElsewhere({}, null)], []);
assert.deepEqual(weatherOf({ mode: 'rain', wetCover: .2, liveData: { precipMm: 20, rhLive: 96, tempC: 19, windSpeedMs: 5 } }), { rain: 1, wet: .5, humid: .96, tempC: 19, wind: 5 });
assert.deepEqual(weatherOf(undefined), { rain: 0, wet: 0, humid: null, tempC: null, wind: 2.5 });

console.log(`countryside sound: ${all.length} voices, ${(all.reduce((n, v) => n + bytesOf(v), 0) / 1e6).toFixed(1)} MB if all were kept, ${ROOM / 1e6} MB are`);
process.exit(0);

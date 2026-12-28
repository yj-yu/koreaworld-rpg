// The sea at a beach: the waves of the script against the text of the ground shader, the state of the sea by month and wind, wetsuits, flags and the calendar
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as cal from '../public/beaches/calendar.js';
import * as sea from '../public/beaches/sea-state.js';
import * as W from '../public/beaches/waves.js';
import { read } from '../public/beaches/places.js';

const file = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const list = read(JSON.parse(file('public/data/country/beaches.json')));
const by = id => list.find(b => b.id === id);

// ---- the numbers of waves.js are those of the shader ----

const glsl = file('data/shaders/streamer-shaders/terrain.0.glsl') + file('data/shaders/streamer-shaders/terrain.1.glsl');
for (const line of ['shift=2.2*trN(r03(l,.0137,1024.)+2.3)+.7*trN(r03(l,.061,1024.)+9.1);', 'beat=uTime*.13+shift;', 'float at=beat+d/(11.+.06*d),s=fract(at),line=floor(at);', 'float zone=max(surge*(12.+44.*where),.5)', 'reach=(1.2+5.*surge)*', 'float run=reach*S(0.,.24,s)*(1.-S(.22,1.,s))', 'p=fract(mod(p,1024.)*vec2(127.1,311.7));', 'p+=dot(p,p+34.23);']) assert(glsl.includes(line), 'the shader changed: ' + line);
assert(file('src/streamer.js').includes('_px.uTime.value = SWAY_U.uSwayT.value = now * .001'), 'the clock of the waves');

let sum = 0;
for (let i = 0; i < 4000; i++) {
  const v = W.lattice(i % 211, i % 97);
  assert(v >= 0 && v < 1);
  sum += v / 4000;
}
assert(Math.abs(sum - .5) < .04, 'the lattice is even');
for (const [x, z] of [[3.25, 8.5], [1020.4, 3.9]]) assert(Math.abs(W.noise(x, z) - W.noise(x + 1024, z)) < 1e-9, 'it repeats every 1024');
{ // the noise is smooth over the seam between two tiles of 8192 m
  const at = 8192 * 20.5;
  assert(Math.abs(W.shiftAt(at - .01, 5) - W.shiftAt(at + .01, 5)) < .01);
}
for (const beat of [0, 3.7, 811.2]) {
  for (const d of [4, 20, 60, 110]) {
    const { n, wait } = W.nextWave(beat, d);
    assert(wait > 0 && wait <= 1 / W.BEAT + 1e-9);
    assert(Math.abs(W.crestAt(beat + wait * W.BEAT, n) - d) < .01, 'the crest is there when it is said to be');
    const later = W.crestAt(beat + (wait + .5) * W.BEAT, n);
    assert(Math.abs((d - later) / .5 - W.speedAt(d)) < .35 * W.speedAt(d) && later < d, 'and runs in at that speed');
  }
}
assert(W.swash(.23, .8) > 2.5 && W.swash(.99, .8) < 0 && W.swash(.23, .8) > W.swash(.23, .2), 'up the sand and back');
{ // the picture of the sea is read as the shader reads it: a shore along x = 0
  const n = 512;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data.set([Math.max(0, Math.min(255, (i * 10 - 2560 + 24) * 2)), 204, 255, 255], (j * n + i) * 4);
  const u = new Float32Array(20);
  u.set([-2560, -2560, .1, 1, 0, 0, 0, 1]);
  const pic = { uSea: { value: u }, tSea: { value: { image: { data } } } };
  for (const x of [-12, 3, 37, 80]) assert(Math.abs(W.seaAt(x, 40, pic).d - x) < .6, 'metres to the shore at ' + x);
  assert(Math.abs(W.seaAt(20, 0, pic).surge - .8) < .01);
  u[3] = 0;
  assert.equal(W.seaAt(20, 0, pic), null, 'no sea here');
}

// ---- the sea through the year ----

const at = (id, month, more = {}) => sea.seaOf({ ...{ songjeong: { lat: 35.18, lon: 129.2 }, jukdo: { lat: 37.97, lon: 128.76 }, mallipo: { lat: 36.78, lon: 126.14 }, namyeol: { lat: 34.58, lon: 127.48 } }[id], month, weather: 'clear', live: { windSpeedMs: 3.6 }, ...more });
assert.deepEqual(['jukdo', 'mallipo', 'namyeol'].map(i => at(i, 1).coast), ['east_sea', 'west_sea', 'south_sea']);
assert(at('jukdo', 1).wave === 1 && at('jukdo', 7).wave === .6 && at('mallipo', 7).wave === .3);
assert(at('jukdo', 1, { live: { windSpeedMs: 9 } }).wave > at('jukdo', 1).wave, 'wind makes waves');
assert.equal(at('jukdo', 1, { live: { live: true, waveM: 2.2, sst: 11, windSpeedMs: 5 } }).wave, 2.2, 'the live height is used');
assert.equal(at('jukdo', 1, { live: { live: true, waveM: 2.2, sst: 11, windSpeedMs: 5 } }).temp, 11);
assert(at('jukdo', 8).temp > 20 && at('jukdo', 2).temp < 9);

assert.equal(sea.suit(25).mm, 0);
assert(sea.suit(8).hood && sea.suit(8).gloves && sea.suit(8).mm === 5 && !sea.suit(16).hood && sea.suit(16).long);
for (let t = 0; t < 28; t++) assert(sea.suit(t).mm >= sea.suit(t + 1).mm, 'never thinner in colder water');
assert.equal(sea.flag({ wave: .4, wind: 3 }, 'clear'), 'green');
assert.equal(sea.flag({ wave: 1, wind: 3 }, 'clear'), 'yellow');
assert.equal(sea.flag({ wave: .4, wind: 3 }, 'storm'), 'red');
assert(sea.surf({ wave: .5, wind: 3 }, 'clear') === 1 && sea.surf({ wave: 0, wind: 1 }, 'clear') === 0 && sea.surf({ wave: 3, wind: 5 }, 'clear') === 4);
assert.equal(sea.surfersOut({ wave: 3, wind: 5, temp: 20 }, 'clear', true), 0);
assert(sea.surfersOut(at('jukdo', 1), 'clear', true) > 0, 'they go in winter too');

// ---- the days ----

const kst = s => cal.clock(Date.parse(s + ':00+09:00'));
const sun = { rise: 5.5, set: 19.6 };
const state = (id, s) => cal.stateOf(by(id), kst(s), sun);
const days = ['2026-07-03T12:00', '2026-07-04T12:00', '2026-08-23T12:00', '2026-08-24T12:00'].map(s => state('nongso', s).swim);
assert.deepEqual(days, [false, true, true, false], 'the days of Geoje');
assert(!state('nongso', '2026-07-20T08:59').swim && state('nongso', '2026-07-20T09:00').swim && !state('nongso', '2026-07-20T18:00').swim, 'nine to six');
assert(state('nongso', '2026-08-01T18:30').swim && !state('nongso', '2026-08-10T18:30').swim, 'an hour longer for sixteen days');
{ // the switch of public/beach/season.js turns these beaches too
  const { mode } = await import('../public/beach/season.js');
  mode.season = 'winter';
  assert.equal(state('nongso', '2026-08-01T12:00').phase, 'rest');
  mode.season = 'summer';
  assert(state('nongso', '2026-12-27T12:00').swim && kst('2026-12-27T12:00').month === 7);
  mode.season = null;
}
assert(!state('yonghan', '2026-07-30T12:00').swim, 'no season without a source');
assert(state('kkotji', '2026-12-27T12:00').stored && state('kkotji', '2026-12-27T12:00').traps && !state('kkotji', '2026-06-20T12:00').stored);
const full = (id, s, w = 'clear') => cal.crowd(by(id), kst(s), state(id, s), w);
assert(full('sampo', '2026-08-01T15:00').sand === 1 && full('sampo', '2026-08-01T15:00').water === 1);
assert(full('sampo', '2026-08-05T15:00').sand < 1 && full('sampo', '2026-08-01T19:00').water === 0, 'weekday; nobody in the water after six');
assert(full('sampo', '2026-08-01T15:00', 'rain').sand < .1 && full('sampo', '2026-08-01T15:00', 'storm').sand === 0);
assert(full('sampo', '2026-12-27T14:00').sand < .06 && full('sampo', '2026-12-27T03:00').sand === 0);
for (let h = 0; h < 24; h += .5) { const c = cal.crowd(by('sampo'), { ...kst('2026-08-01T12:00'), hour: h }, state('sampo', '2026-08-01T12:00'), 'clear'); assert(c.sand >= 0 && c.sand <= 1); }
{
  const winter = cal.sunOf(37.69, 129.03, Date.parse('2027-01-01T07:30:00+09:00'));
  assert(winter.rise > 7.5 && winter.rise < 7.8, 'sunrise at Jeongdongjin on New Year: ' + winter.rise);
  assert.equal(cal.dawn(kst('2027-01-01T07:20'), winter, true, 'clear'), 1);
  assert.equal(cal.dawn(kst('2027-01-01T07:20'), winter, false, 'clear'), 0);
  assert.equal(cal.dawn(kst('2027-01-01T09:20'), winter, true, 'clear'), 0);
}
console.log('beach sea OK: waves of the shader, sea by month, wetsuits, flags, opening days');

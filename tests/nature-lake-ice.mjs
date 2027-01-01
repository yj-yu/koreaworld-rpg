// Ice on inland waters: the winter of a normal year, from the bank outwards, the map, the warnings, and that shader and script read the same numbers
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEEP, FAR, HOLDS, START, STATIONS, STEP, dayMean, means, profile, read, thickness, winterDay } from '../public/nature/ice-plan.js';
import { CELL, MOST_CM, SIZE, iceMap, shores } from '../public/nature/ice-map.js';
import { notice } from '../public/nature/lake-ice.js';

const day = (month, date) => winterDay(Math.floor((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 1)) / 864e5));

// ---- climate ----

assert(day(11, 1) === 0 && day(12, 26) === 55 && day(1, 15) === 75 && day(7, 1) === 200);
for (const [lat, lon, h, t] of STATIONS) means(lat, lon, h).forEach((v, k) => assert(Math.abs(v - t[k]) < 1.2, `${lat},${lon} month ${k}: ${v} against ${t[k]}`));
assert(means(37.9, 127.7, 900)[2] < means(37.9, 127.7, 100)[2] - 4, 'colder higher up');
const cold = means(37.9, 127.74, 76);
for (let d = 1; d < 150; d++) assert(Math.abs(dayMean(cold, d) - dayMean(cold, d - 1)) < .5, `a jump on day ${d}`);

// ---- the winter ----

const freeze = (lat, lon, h, shore) => {
  const t = means(lat, lon, h);
  for (let d = 0; d < 150; d++) if (thickness(t, d, shore) > 0) return d;
  return Infinity;
};
const chuncheon = freeze(37.9, 127.74, 76, 0);
assert(Math.abs(chuncheon - day(12, 30)) <= 7, `the bank in Chuncheon freezes on day ${chuncheon}, 30 December is ${day(12, 30)}`);
assert(freeze(38.2, 127.25, 180, 0) < chuncheon && freeze(37.68, 128.72, 773, 0) < chuncheon, 'Cheorwon and Daegwallyeong before it');
assert(freeze(37.9, 127.74, 76, 300) > chuncheon + 10, 'the middle of a lake later than the bank');
assert.equal(freeze(35.84, 127.12, 61, 0), Infinity, 'Jeonju does not freeze over');
assert.equal(freeze(38.25, 128.56, 18, 0), Infinity, 'nor Sokcho by the sea');
const hwacheon = thickness(means(38.1, 127.7, 110), day(1, 20), 0);
assert(hwacheon > 18 && hwacheon < 32, `Hwacheon in the days of its festival: ${hwacheon} cm`);
for (const [lat, lon, h] of STATIONS) {
  const t = means(lat, lon, h);
  assert(thickness(t, day(4, 1), 0) === 0 && thickness(t, day(11, 20), 0) === 0 && thickness(t, 200, 0) === 0, 'none in spring, autumn and summer');
  for (let d = 40; d < 110; d += 7) for (let s = 0; s < FAR; s += 60) assert(thickness(t, d, s) >= thickness(t, d, s + 60) - 1e-9, 'never thicker further out');
}
const line = profile(38.2, 127.25, 180, day(12, 26));
assert.equal(line.length, FAR / STEP + 1);
assert(line[0] >= 4 && line.at(-1) === 0 && Math.abs(read(line, STEP * 1.5) - (line[1] + line[2]) / 2) < 1e-9 && read(line, 9999) < .01);
assert(START > 10 && DEEP > 0);

// ---- the map ----

const wet = new Uint8Array(49).fill(1);
for (let k = 0; k < 7; k++) wet[k] = 0;
const d = shores(wet, 7);
assert(d[0] === 0 && d[7 + 3] === 1 && d[42 + 3] === 6, 'distance from the one shore, the other edges lie open');
const lake = (x, z) => (Math.hypot(x, z) < 900 ? 3 : 0);
const steps = iceMap(0, 0, lake, line);
let turn;
let slices = 0;
do {
  turn = steps.next();
  slices++;
} while (!turn.done);
const map = turn.value;
const cm = (x, z) => map.data[(Math.round((z - map.box[1]) / CELL) * SIZE + Math.round((x - map.box[0]) / CELL)) * 4] / 255 * MOST_CM;
assert(slices > 20, 'worked off in slices');
assert(cm(870, 0) > 3 && cm(0, 0) === 0, `bank ${cm(870, 0)}, middle ${cm(0, 0)}`);
assert(map.wet > 2700 && map.wet < 2950 && Math.abs(map.most - line[0]) < 2);
const none = iceMap(0, 0, () => 1, line);
let dry;
do dry = none.next(); while (!dry.done);
assert.equal(dry.value.wet, 0, 'nothing to draw without water');

// ---- warnings ----

assert.equal(notice(20, 20, {}, 0), '');
assert.equal(notice(HOLDS + 1, 20, {}, 0), 'thin');
assert.equal(notice(HOLDS + 1, 20, { thin: 0 }, 1000), '');
assert.equal(notice(HOLDS - 1, HOLDS + 1, {}, 0), 'broke');
assert.equal(notice(HOLDS - 1, 0, {}, 0), '', 'who swims up to it from the water does not break it');
assert.equal(notice(0, 20, {}, 0), '');

// ---- the shader and the others ----

const file = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const glsl = file('data/shaders/streamer-shaders/terrain.1.glsl');
const ice = glsl.slice(glsl.indexOf('/* ice */'), glsl.indexOf('/* /ice */'));
assert(ice.includes(`.5/${SIZE}.`) && ice.includes(`.r*${MOST_CM}.`) && ice.includes('uSea[0].w<0.'), 'the shader reads the same map');
assert(glsl.includes('if(uSea[0].w>0.&&vTrW.y<3.)'), 'and the sea is off meanwhile');
assert(file('public/swim/swim.js').includes(`G.iceAt?.(x, z) >= ${HOLDS}`), 'one walks where it carries');
console.log(`[OK] Chuncheon on day ${chuncheon}, Hwacheon ${hwacheon.toFixed(0)} cm on 20 January, ${slices} slices`);

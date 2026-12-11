// 만약에 타임머신(public/whatif) 모형 계약: 가상 표시, 연도 0은 같음, 시설별 효과 방향, 결정성, 문장부호 규칙
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCapacity } from '../public/npc/citizen-sim.js';
import { buildWorld, simulate, timeline, stories, KINDS, ASSUME, FICTION } from '../public/whatif/whatif-model.js';

const root = new URL('../', import.meta.url);
const J = p => JSON.parse(readFileSync(new URL(p, root)));
const capB = readFileSync(new URL('public/data/citizens/capacity.bin', root));
const W = buildWorld({ social: J('public/data/social/seoul-social.json'), demo: J('public/data/demography.json'), econ: J('public/data/economy/base.json'),
  cap: decodeCapacity(capB.buffer.slice(capB.byteOffset, capB.byteOffset + capB.byteLength)), stations: J('public/data/subway-stations.json').stations });

assert.ok(FICTION.includes('가상'), 'results must be labelled as fiction');
assert.equal(W.gu.length, 25);
// cell residents are scaled to each district's simulated population
const sums = new Float64Array(25); for (const c of W.cells) if (c.g >= 0) sums[c.g] += c.res;
W.gu.forEach((g, i) => assert.ok(Math.abs(sums[i] / g.pop[1] - 1) < 1e-6, 'district residents ' + g.name));
assert.ok(W.stations.length > 250, 'subway stations');

const at = (lat, lon) => W.toXZ(lat, lon);
const SITES = { 신림: at(37.4842, 126.9297), 상일: at(37.5503, 127.1680), 노원: at(37.6543, 127.0568) };
const d = (R, k, t = R.years.length - 1) => R.alt[t][k] - R.base[t][k];
for (const [name, [x, z]] of Object.entries(SITES)) {
  for (const K of KINDS) {
    const R = simulate(W, K.id, x, z, 10);
    assert.ok(R.ok, name + ' ' + K.id);
    assert.equal(R.years.length, 11);
    assert.deepEqual(R.alt[0], { ...R.base[0], work: 0 }, 'year 0 is today for both futures ' + K.id);
    for (const row of [...R.base, ...R.alt]) for (const [k, v] of Object.entries(row)) assert.ok(Number.isFinite(v) && v >= 0, `${name} ${K.id} ${k} ${v}`);
    assert.ok(d(R, 'res') >= 0, 'a facility never pushes residents out in this model');
    if (K.id === 'bus') { assert.ok(d(R, 'commute') <= 0, 'bus does not lengthen commutes'); assert.ok(R.info.station, 'route starts at a station'); }
    if (K.id === 'daycare') { assert.ok(d(R, 'pubShare') > 0, 'daycare adds public seats'); assert.ok(R.alt[10].work > 0 && R.alt[10].work <= ASSUME.daycareSeats * ASSUME.parentReturn + 1e-9); }
    if (K.id === 'park') { assert.ok(d(R, 'walk') > 0, 'park adds walking'); assert.ok(d(R, 'rent') > 0, 'park raises rents (reported as a burden)'); }
    if (K.id === 'hall') { assert.ok(d(R, 'iso') < 0, 'hall reduces isolation'); assert.ok(-d(R, 'iso') <= ASSUME.hallCap * 1.6, 'hall capacity cap'); }
    if (K.id === 'clinic') assert.ok(d(R, 'kidsUnc') <= 0, 'clinic covers kids');
    // effects grow over time (ramp), never jump at year 1 to full size
    const h = { bus: 'commute', daycare: 'pubShare', park: 'walk', hall: 'iso', clinic: 'kidsUnc' }[K.id];
    assert.ok(Math.abs(d(R, h, 1)) <= Math.abs(d(R, h, 10)) + 1e-9, 'ramp ' + K.id);
    // deterministic
    assert.deepEqual(simulate(W, K.id, x, z, 10), R);
    const tl = timeline(R), st = stories(R, W, 5);
    assert.ok(tl[0][1].includes('가상'), 'timeline marks fiction');
    assert.equal(st.length, 4);
    const text = JSON.stringify([tl, st, R.info.notes]);
    for (const ch of [0x2014, 0x2013, 0xb7]) assert.ok(!text.includes(String.fromCharCode(ch)), 'no banned punctuation');
  }
}
// bus far from a station beats bus next to one
const far = simulate(W, 'bus', ...SITES.상일, 10), nearSt = simulate(W, 'bus', ...at(37.5566, 126.9236), 10);
assert.ok(far.info.riderSave > nearSt.info.riderSave, 'feeder bus helps more where the station is far');
assert.ok(nearSt.info.notes.length > 0, 'small effect is explained');
// outside Seoul
assert.equal(simulate(W, 'park', ...at(35.1796, 129.0756), 5).ok, false);
assert.equal(simulate(W, 'nope', ...SITES.신림, 5).ok, false);
console.log('whatif ok:', KINDS.length, 'facilities x', Object.keys(SITES).length, 'neighbourhoods');

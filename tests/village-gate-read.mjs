#!/usr/bin/env node
// The card a visitor reads at the entrance of a village (public/countryside/village/gate-read.js, gate-notes.js): every kind of entrance of customs.js has
// its account, every sentence has English, the villages of the whole country are counted by what stands at their entrance, a built entrance
// publishes its marker, and only an entrance within reach is offered, until the countryside is left.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { villages } from '../scripts/regional-services/hamlets.mjs';
import { customsOf } from '../public/countryside/village/customs.js';
import * as village from '../public/countryside/village/index.js';
import { AREAS, FAILED, KINDS, LABEL, SOURCE, TITLE, WITH_BIRDS, reading, titleOf } from '../public/countryside/village/gate-notes.js';
import { bindReader, nearest } from '../public/countryside/village/gate-read.js';
import { sculpt } from '../public/nature/kit.js';
import { testEnv } from './lib/countryside.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const source = fs.readFileSync(path.join(ROOT, 'public/countryside/village/gate-read.js'), 'utf8');

for (const text of [...Object.values(KINDS).flat(), ...Object.values(AREAS), WITH_BIRDS, SOURCE, LABEL, TITLE, FAILED]) {
  assert(en[text] && !/[가-힣]/.test(en[text]), 'no English for: ' + text);
  assert(!/[\u2014\u2013\u00B7]/.test(text + en[text]));
}
// the reader shows its label and its failure before the notes are fetched
for (const text of [LABEL, TITLE, FAILED]) assert(source.includes(`'${text}'`), 'the reader does not say: ' + text);
assert(!/^import /m.test(source), 'the notes are fetched on the first read only');

// ---- every village of the data ----
const count = {};
let all = 0, told = 0, sample = {};
for (const v of villages()) {
  const [sido, county, town] = v.area.split('|');
  const { gate } = customsOf(v, { sido, county, town });
  all++;
  if (!gate) continue;
  told++;
  count[gate.kind] = (count[gate.kind] || 0) + 1;
  assert(KINDS[gate.kind], 'no account of ' + gate.kind);
  const m = { entrance: gate.kind, birds: gate.birds || 0, county, town };
  const lines = reading(m);
  assert(lines.length >= 3 && lines.length <= 5 && lines[0] === KINDS[gate.kind][0] && lines.at(-1) === SOURCE, v.area);
  assert.equal(lines.includes(WITH_BIRDS), gate.kind === 'birds' || (gate.kind === 'guardians' && gate.birds > 0));
  assert.equal(new Set(lines).size, lines.length);
  if (gate.kind === 'stone') assert(AREAS[town.slice(-1)] && lines.includes(AREAS[town.slice(-1)]), 'a stone with a name that is no eup, myeon or dong: ' + v.area);
  assert.equal(titleOf(m), [county, town].filter(Boolean).join(' '));
  sample[gate.kind] ||= { v, sido, county, town };
}
assert(all > 50000 && told > 5000, `${told} of ${all}`);
for (const kind in KINDS) assert(count[kind] > 0, 'no village has ' + kind);
assert.equal(titleOf({}), TITLE);
assert.deepEqual(reading({ entrance: 'nothing' }), [SOURCE]);

// ---- reach ----
const markers = new Map([
  ['a', { entrance: 'stone', x: 0, z: 3, y: 10 }], ['b', { entrance: 'cairn', x: 2, z: 0, y: 10 }],
  ['c', { heritage: '가', x: 0, z: 0, y: 10 }], ['d', { entrance: 'birds', x: 0, z: 1, y: 30 }],
]);
assert.equal(nearest(markers, 0, 10, 0).key, 'b');
assert.equal(nearest(markers, 0, 10, 9), null);
assert.equal(nearest(null, 0, 0, 0), null);

// ---- a real entrance of each kind, built by the site module ----
const registered = [], pos = { x: 0, y: 0, z: 0 };
const shown = [];
const game = globalThis.__game = { st: { pos, mode: 'walk' }, interact: { register: p => registered.push(p), show: (title, lines, buttons) => shown.push({ title, lines, buttons }) } };
const scan = () => { const out = []; for (const p of registered) p.near(pos.x, pos.z, out); return out; };
const controller = new AbortController();
const env = await testEnv({ day: 180, year: 2026, hour: 12, H: () => 20, signal: controller.signal });
env.markers = new Map();
for (const kind in KINDS) {
  const { v, sido, county, town } = sample[kind];
  env.villages = { near: () => [v], town: () => ({ sido, county, town }) };
  const site = village.sites(village.load(), v.x, v.z, 600, env).find(s => !s.from);
  assert(site, 'no entrance site for ' + kind);
  const out = { far: sculpt(), near: sculpt(), coll: [], text() {}, crown() {}, path() {}, solid() {} };
  for (const _ of village.build(site, env, out)) { /* every step */ }
  const m = out.marker;
  assert(m && m.entrance === kind && m.x === v.gate.x && m.z === v.gate.z && m.y === 20 && m.town === town && m.county === county, kind);
  await new Promise(done => setTimeout(done, 0));
  assert.equal(registered.length, 1, 'one idle slot for the whole country');
  Object.assign(pos, { x: m.x + 2, y: 20, z: m.z + 1 });
  assert.equal(scan().length, 0, 'offered before the site is published');
  env.markers.set('village:' + site.k, m); // as publishSite of public/nature does when the site is finished
  const [offer] = scan();
  assert(offer && offer.label === LABEL && offer.kind === 'visit' && offer.x === m.x && offer.r === 5);
  await offer.run();
  const card = shown.pop();
  assert.equal(card.title, county + ' ' + town);
  assert.deepEqual(card.lines, reading(m));
  assert.deepEqual(card.buttons, []);
  // walking away while the card loads, in another mode, and once the site is unloaded
  pos.x += 9;
  assert.equal(scan().length, 0);
  await offer.run();
  assert.equal(shown.length, 0);
  pos.x -= 9;
  game.st.mode = 'drive';
  assert.equal(scan().length, 0);
  game.st.mode = 'walk';
  env.markers.delete('village:' + site.k);
  assert.equal(scan().length, 0);
  await offer.run();
  assert.equal(shown.length, 0);
  env.markers.set('village:' + site.k, m);
  assert.equal(scan().length, 1);
  env.markers.delete('village:' + site.k);
}
// leaving the countryside empties the slot; binding after that does nothing
const [last] = [...Object.values(sample)].slice(-1);
env.markers.set('x', { entrance: 'stone', county: last.county, town: last.town, x: pos.x, z: pos.z, y: pos.y });
assert.equal(scan().length, 1);
controller.abort();
assert.equal(scan().length, 0);
bindReader(env);
assert.equal(scan().length, 0);
assert.equal(registered.length, 1);
console.log(`village entrances: ${told} of ${all} villages have something to read (${Object.entries(count).map(([k, n]) => k + ' ' + n).join(', ')}), ${Object.keys(KINDS).length} kinds`);

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { nearest, validate, listed } from '../public/countryside/town/yard-records.js';
import { names, round } from '../public/countryside/town/yard-quiz.js';
import { createPlaces } from '../public/countryside/town/places.js';
import { sculpt } from '../public/nature/kit.js';
import { away, build, sites } from '../public/countryside/town/index.js';
import { interruptVisitors } from '../public/lib/visitor.js';

execFileSync(process.execPath, ['scripts/regional-services/yard-pages.mjs', '--check']);
const raw = readFileSync('public/data/country/yard-records.json');
const records = validate(JSON.parse(raw));
assert.equal(records.length, 210);
assert(!records.some(([x,z]) => x === -30606 && z === 328082));
assert(gzipSync(raw).length < 10000);
assert.equal(records.filter(row => row[2].split('|')[1].endsWith('군')).length, 135);
assert.equal(records.filter(row => row[4].some(v => typeof v === 'string')).length, 9);
assert.equal(listed('0+0'), false);
assert.equal(listed('0+2'), true);
for (const [, , , , stock] of records) {
  const quiz = round(stock);
  assert.equal(quiz.length, stock.filter(listed).length);
  assert.equal(new Set(quiz.map(q => q.answer)).size, quiz.length);
  for (const { answer, choices, question } of quiz) {
    assert(listed(stock[answer]) && question && choices.includes(answer));
    assert.equal(new Set(choices).size, 3);
    assert(choices.every(i => names[i]));
  }
}
for (const bad of [[1, 2], [], null, Array(8).fill(-2), Array(8).fill('0+0'), Array(8).fill('x')]) {
  const row = [...records[0]];
  row[4] = bad;
  assert.throws(() => validate({version:1, rows:[row]}));
}
assert.throws(() => validate({version:1, rows:[records[0], records[0]]}));
for (const [x, z] of records) for (let i = 0; i < 8; i++) {
  const ranked = nearest(records, { x, z }, i);
  const expected = records.filter(r => (r[0] !== x || r[1] !== z) && listed(r[4][i]))
    .map(r => Math.hypot(r[0]-x, r[1]-z)).sort((a,b) => a-b).slice(0,3);
  assert.deepEqual(ranked.map(r => r.d), expected);
}

// Real game layouts on a flat fixture. Never infer an accessible sign from
// registration or from a different part of the same model being visible.
const { towns } = JSON.parse(readFileSync('public/data/country/towns.json'));
const places = createPlaces(towns, 32);
const [x, z] = records[1];
const providers = [];
const pos = { x, z, y:0 };
const game = globalThis.__game = { st:{ pos, mode:'walk' }, interact:{ register:p => providers.push(p) } };
const env = { day:180, hour:11, weekday:1, free:() => true, H:() => 0, markers:new Map() };
const scan = () => sites(places, pos.x, pos.z, 170, env);
const prompt = () => {
  const actions = [];
  for (const p of providers) p.near(pos.x, pos.z, actions);
  return actions.find(a => a.icon === '🚜');
};
const site = scan().find(s => s.place.x === x && s.place.z === z && s.pieces[0].shape === 'rentalSign');
const key = 'town:' + site.k;
function draw() {
  const out = { far:sculpt(), near:sculpt(), solid() {}, text() {} };
  for (const _ of build(site, env, out)) { /* complete */ }
  return out.marker;
}
assert.equal(prompt(), undefined);
env.free = () => false;
assert.equal(draw(), undefined);
delete site.place.grid;
env.free = () => true;
const marker = draw();
assert.equal(marker.kind, 'yard');
Object.assign(pos, { x:marker.x, z:marker.z });
for (let i=0; i<16; i++) {
  env.markers.set(key, marker);
  scan();
  const stale = prompt();
  assert.equal(stale.label, '농기계 기록 보기');
  interruptVisitors(game.st);
  await stale.run();
  const next = prompt();
  env.markers.set(key, { ...marker });
  await next.run();
  assert.equal(prompt(), undefined);
  scan();
  assert(prompt());
  pos.y = 5;
  assert.equal(prompt(), undefined);
  pos.y = 0;
  game.st.mode = 'drive';
  assert.equal(prompt(), undefined);
  game.st.mode = 'walk';
  away(places);
  assert.equal(prompt(), undefined);
}
assert.equal(providers.length, 1);
delete globalThis.__game;
console.log('Verified 210 matches, 8 categories, quiz answers, closest pins and sign lifecycle');

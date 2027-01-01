// When the gates of dams, weirs and barrages open, how a release runs from its notice to the last gate, and the stamps of the cycle routes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOTICE, SIREN, createRelease, discharge, inFloodSeason, order, rainOf, spread, turbines, wanted } from '../public/waterworks/rules.js';
import { CENTRES, press } from '../public/waterworks/stamps.js';
import { ebbOf } from '../public/waterworks/tide.js';
import { seedOf } from '../public/waterworks/palette.js';

const works = ['dams', 'weirs', 'barrages'].flatMap(f => JSON.parse(readFileSync(`public/data/waterworks/${f}.json`, 'utf8')).works);
const by = id => works.find(w => w.id === id);
const ask = (id, more) => wanted(by(id), { rain: 0, month: 7, date: 20, key: 20000, seed: seedOf(id), ...more });

// ---- season ----
assert(inFloodSeason({ month: 6, date: 21 }) && inFloodSeason({ month: 9, date: 20 }));
assert(!inFloodSeason({ month: 6, date: 20 }) && !inFloodSeason({ month: 9, date: 21 }) && !inFloodSeason({ month: 1, date: 15 }));
assert(rainOf('storm') > rainOf('rain') && rainOf('snow') === 0 && rainOf('clear') === 0 && rainOf(undefined) === 0);

// ---- who opens when ----
for (const w of works.filter(q => !q.open && !q.openFrom && q.type !== 'barrage')) {
  const q = { month: 7, date: 20, key: 20000, seed: 1 };
  assert.equal(wanted(w, { ...q, rain: 0 }), 0, `${w.id} stays shut in dry weather`);
  assert.equal(wanted(w, { ...q, month: 1, rain: .5 }), 0, `${w.id} stays shut in winter rain`);
}
for (const id of ['uiam', 'cheongpyeong', 'paldang', 'goesan']) {
  assert(ask(id, { rain: .5 }) > 0, `${id}: a run of the river dam lets summer rain through`);
  assert(ask(id, { rain: 1 }) > ask(id, { rain: .5 }), id);
}
// a large lake opens on some of the stormy days, seldom in mere rain, and never outside the season
const days = Array.from({ length: 400 }, (_, i) => 20000 + i);
for (const id of ['soyanggang', 'andong', 'hapcheon', 'hwacheon']) {
  const part = rain => days.filter(key => ask(id, { rain, key })).length / days.length;
  assert(part(1) > .55 && part(1) < .85, `${id}: ${part(1)}`);
  assert(part(.5) > .1 && part(.5) < .3, `${id}: ${part(.5)}`);
  assert.equal(ask(id, { rain: 1, month: 11 }), 0);
}
assert.equal(ask('peace', { rain: 1 }), 0, 'the Peace Dam has no gates');
assert.equal(ask('namgang', { rain: 1, month: 3 }), 0);
for (const id of ['sejong', 'gongju']) assert.equal(ask(id, { month: 1 }), 1, `${id} stands open`);
assert(ask('baekje', { month: 6, date: 10 }) === 1 && ask('baekje', { month: 10, date: 16 }) === 0 && ask('juksan', { month: 8, date: 1 }) === 1 && ask('juksan', { month: 5, date: 1 }) === 0, 'open against algae in summer');
assert.equal(ask('nakdong', { ebb: 0, rain: 1 }), 0, 'no barrage opens against the sea');
assert(ask('geum', { ebb: .8 }) > ask('geum', { ebb: .2 }));
assert(ebbOf(2) === 0 && ebbOf(-.5) === 0 && ebbOf(-2) === .5 && ebbOf(-4.5) === 1);

// ---- gates from the middle outwards, the same on both sides ----
assert.deepEqual(order(5), [2, 1, 3, 0, 4]);
for (const n of [1, 4, 5, 15, 24]) for (const share of [0, .2, .5, .9, 1]) {
  const at = spread(share, n);
  assert.equal(at.length, n);
  assert(at.every(v => v >= 0 && v <= 1));
  const sum = at.reduce((a, b) => a + b, 0) / n;
  assert(Math.abs(sum - share) < .16, `${n} gates for ${share}: ${sum}`);
  if (n > 1 && share) assert(at[n >> 1] >= at[0], 'the middle first');
}

// ---- a release ----
{
  const r = createRelease(5);
  const news = [];
  let t = 0;
  let begun = null;
  const run = (seconds, share) => { for (let i = 0; i < seconds * 10; i++) { t += .1; const n = r.step(.1, share); if (n) news.push([n, t]); if (begun === null && r.share > 0) begun = t; } };
  run(5, 0);
  assert.equal(r.share, 0);
  run(NOTICE + SIREN + 60, .6);
  assert.deepEqual(news.map(n => n[0]), ['notice', 'siren', 'open']);
  assert(begun - news[0][1] >= NOTICE + SIREN - .5, 'no gate moves before the notice and the siren');
  assert(Math.abs(news[1][1] - news[0][1] - NOTICE) < .3 && Math.abs(news[2][1] - news[1][1] - SIREN) < .3);
  assert(Math.abs(r.share - .6) < .1, `${r.share}`);
  run(60, 0);
  assert.equal(news.at(-1)[0], 'shut');
  assert.equal(r.share, 0, 'all gates shut again');
  // the rain ends before the siren: nothing opens
  run(NOTICE - 5, .6);
  run(5, 0);
  assert.equal(r.state, 'shut');
  assert.equal(r.share, 0);
}
{
  const late = createRelease(4, { running: true });
  assert.equal(late.step(.1, .5), '', 'whoever comes in the middle of it hears no siren');
  assert(late.share > .3 && late.state === 'open');
}

// ---- amounts ----
const outlets = Array.from({ length: 6 }, () => ({ w: 15.5, full: 17.9 }));
assert.equal(discharge(outlets, [0, 0, 0, 0, 0, 0]), 0);
const wide = discharge(outlets, [1, 1, 1, 1, 1, 1]);
assert(wide > 9000 && wide < 26000, `Chungju with all gates drawn: ${wide} m3/s, designed for 16,200`);
assert.equal(discharge(outlets, [1, 1, 1, 1, 1, 1], 5000), 5000);
assert.equal(turbines(by('peace'), 14, 1), 0);
assert(turbines(by('chungju'), 14, 0) > turbines(by('chungju'), 3, 0), 'the lakes follow the day');
assert.equal(turbines(by('uiam'), 14, 0), turbines(by('uiam'), 3, 0));

// ---- stamps ----
{
  const kept = {};
  assert.equal(new Set(CENTRES.map(c => c[0])).size, CENTRES.length);
  const geum = CENTRES.filter(c => c[2] === '금강자전거길').map(c => c[0]);
  geum.forEach((id, i) => assert.deepEqual(press(kept, id, '2026-07-01'), { first: true, route: i + 1, of: geum.length, all: i + 1, total: CENTRES.length }));
  assert.equal(press(kept, geum[0], '2026-08-01').first, false);
  assert.equal(kept.stamps[geum[0]], '2026-07-01', 'the first date stays');
}
console.log(`waterworks rules: ${works.length} works, a release, ${CENTRES.length} stamps`);

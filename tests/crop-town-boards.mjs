// node tests/crop-town-boards.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, away } from '../public/countryside/town/index.js';
import { townServices } from '../scripts/regional-services/town-services.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { localBoards, validate, ranked } from '../public/journey/crops/trail.js';
import { session, start, collect, eligible } from '../public/journey/crops/progress.js';

const read = name => JSON.parse(readFileSync('public/data/country/' + name + '.json'));
const data = read('crop-trail'), towns = read('towns');
const totals = validate(data);
const game = { st:{ mode:'walk' } };
const old = globalThis.__game;
globalThis.__game = game;
try {
  const scene = new AbortController();
  const env = { signal:scene.signal, json:async name => {
    assert.equal(name, 'country/towns.json');
    return towns;
  } };
  const places = await load(env);
  const lookup = game.townBoards;
  assert.equal(typeof lookup, 'function');
  const locate = boundaryTowns();
  const original = new Map(data.rows.map(r => [r[0], r]));
  const districts = new Set();
  const gaps = [];
  let found = 0, combinations = 0, oldCombinations = 0;
  function open(pos) {
    const page = { ...data, rows:data.rows.map(r => r.slice()) };
    localBoards(page, pos, game.townBoards);
    return page.rows;
  }

  // Compare every arrival to the independent boundary-qualified generator.
  const record = session(game);
  for (const {kind,x,z} of townServices(towns.towns, locate)) {
    if (kind !== 'board') continue;
    const [sido,county,town] = locate(x,z).split('|');
    const area = sido + ' ' + county.split(' ')[0];
    const primary = original.get(area);
    if (!primary) continue;
    const pos = game.st.pos = { x,z };
    const rows = open(pos);
    const row = rows.find(r => r[0] === area);
    assert.deepEqual(row, [area,town,x,z,primary[4]]);
    assert.equal(row[4], primary[4]);
    assert(eligible(game.st,row));
    found++;
    districts.add(area);
    if (!eligible(game.st,primary)) gaps.push(Math.hypot(x-primary[2],z-primary[3]));
    else oldCombinations += primary[4].length / 2;
    for (let i=0; i<row[4].length; i+=2) {
      const id = row[4][i], total = totals[id];
      start(record, data.labels[id], area);
      const results = ranked(rows,id,pos,record.visits,record.preferred);
      assert.equal(results.length,total);
      assert.equal(results[0].row,row);
      assert(collect(game.st,record,row,data.labels,id,total));
      assert(!collect(game.st,record,row,data.labels,id,total));
      // An existing visit from the old board, or another town in this
      // district, cannot pay twice when the page is reopened.
      game.st.pos = { x:primary[2], z:primary[3] };
      assert(!collect(game.st,session(game),primary,data.labels,id,total));
      assert.deepEqual(record.visits,[area]);
      game.st.pos = pos;
      combinations++;
    }
  }
  assert.equal(districts.size,135);
  assert.equal(found,1250);
  assert.equal(gaps.length,1115);
  assert.equal(oldCombinations,911);
  assert.equal(combinations,8991);
  assert.equal(places.retained(),0, 'no town groups decoded into the terrain cache');
  for (const [x,z,name] of data.corrections) {
    const pin = open({x,z}).find(r => r[2] === x && r[3] === z);
    if (!name) assert(!pin);
    else assert.equal(pin?.[1],name);
  }
  const island = { x:-136802, z:319747 };
  const destination = open(island).find(r => r[0] === '전남 신안군');
  assert.equal(destination[1],'흑산면');
  const pears = data.labels.indexOf('배');
  const former = original.get('전남 신안군');
  start(record, '배', former[0]);
  game.st.pos = { x:former[2], z:former[3] };
  assert(collect(game.st,record,former,data.labels,pears,totals[pears]));
  game.st.pos = island;
  assert(!collect(game.st,record,destination,data.labels,pears,totals[pears]));
  assert.deepEqual(record.visits,['전남 신안군']);
  // Keep the 35m on-foot requirement, even where the old pin was 83km away.
  assert(eligible({mode:'walk',pos:{...island,x:island.x+35}},destination));
  assert(!eligible({mode:'walk',pos:{...island,x:island.x+35.01}},destination));
  assert(!eligible({mode:'drive',pos:island},destination));
  const legacy = structuredClone(data);
  delete legacy.corrections;
  localBoards(legacy,island,lookup);
  assert.deepEqual(legacy.rows,data.rows);
  away(places);
  assert.equal(game.townBoards,lookup);
  const replacement = new AbortController();
  await load({ ...env, signal:replacement.signal });
  scene.abort();
  assert.ok(game.townBoards && game.townBoards !== lookup);
  replacement.abort();
  assert.equal(game.townBoards,undefined);
  assert.deepEqual(open(island),data.rows);

  const pending = Promise.withResolvers(), departed = new AbortController();
  const loading = load({ signal:departed.signal, json:() => pending.promise });
  departed.abort();
  pending.resolve(towns);
  await loading;
  assert.equal(game.townBoards,undefined);
  gaps.sort((a,b)=>a-b);
  console.log({found, combinations, newSites:gaps.length, over5km:gaps.filter(d=>d>5000).length,
    medianOldDistance:Math.round(gaps[gaps.length >> 1]), maxOldDistance:Math.round(gaps.at(-1))});
} finally {
  globalThis.__game = old;
}

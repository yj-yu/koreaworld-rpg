import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { compile } from '../scripts/regional-services/sports-pages.mjs';
import { regions, sports, validate } from '../public/journey/trails/sports/catalog.js';
import { round, confirm, nearby, pin, place } from '../public/journey/trails/sports/round.js';

let total = 0, free = 0, rural = 0, districts = 0, counties = 0, maxBytes = 0;
const { pages, outside, shared, wet } = compile();
const coordinates = new Set();
for (const [province,, url] of regions) {
  const raw = readFileSync(url);
  const data = validate(JSON.parse(raw), province);
  assert.deepEqual(data, pages.get(province), province);
  maxBytes = Math.max(maxBytes, gzipSync(raw).length);
  total += data.rows.length;
  districts += data.towns.length;
  counties += data.towns.filter(name => name.endsWith('군')).length;
  for (const row of data.rows) {
    const point = place(data, row);
    if (point.town.endsWith('군')) rural++;
    if (point.free) free++;
    if (point.park) assert.equal(point.free, 0);
    const id = point.lat + ',' + point.lon;
    assert(!coordinates.has(id));
    coordinates.add(id);
  }
}
assert.ok(total > 3300 && rural > 300 && free > 200);
assert.ok(maxBytes < 32000 && counties > 50 && regions.length === 16);
console.log({ total, rural, counties, districts, free, maxBytes, outside, shared, wet });

const row = ['강변운동장', 0, 36111111, 127111111, 5, 1, 0];
const data = { version: 1, province: '충북', towns: ['옥천군'], rows: [
  row, ['들공원', 0, 36121111, 127111111, 4, 0, 1],
] };
const [first, second] = data.rows.map(r => place(data, r));
assert.equal(nearby(data, { town: -1, sport: 0 }, second)[0].row[0], second.name);
assert.equal(nearby(data, { town: 0, sport: 4 }, null).length, 2);
assert.equal(nearby(data, { town: 0, sport: 4, free: true }, null).length, 0);
assert.equal(nearby(data, { town: 0, sport: 1, free: true }, null).length, 1);
assert.throws(() => validate(data, '강원'));
assert.throws(() => validate({ ...data, version: 2 }, data.province));
for (const [i, value] of [[0, '<br>'], [1, -1], [2, 127111111], [3, 0], [4, 1 << sports.length], [5, 2], [6, 1]]) {
  const invalid = row.slice();
  invalid[i] = value;
  assert.throws(() => validate({ ...data, rows: [invalid] }, data.province));
}

let actor = 'A', mode = 'foot', pos = second, current = true;
const ctx = {
  game: { st: {} }, current: () => current, active: () => actor,
  mode: () => mode, position: () => pos, navigate: () => false,
};
const game = round(ctx);
assert.equal(pin(ctx, game, first), false);
assert.equal(game.target, null);
ctx.navigate = () => true;
assert(pin(ctx, game, first));
assert.equal(round(ctx).target, first);
assert.equal(confirm(ctx, game, first), false);
pos = first;
for (mode of ['cycle', 'drive', 'other']) assert.equal(confirm(ctx, game, first), false);
mode = 'foot';
ctx.game.st.onGround = false;
assert.equal(confirm(ctx, game, first), false);
ctx.game.st.onGround = true;
assert(confirm(ctx, game, first));
assert.equal(game.target, null);
assert(!confirm(ctx, game, first));
pos = { ...first, lat: first.lat + .0018 };
assert(!confirm(ctx, game, pos));
pos = second;
assert(confirm(ctx, game, pos));
pos = { ...first, lat: first.lat - .01 };
assert(!confirm(ctx, game, pos));
pos = { ...pos, name: '소나무근린공원' };
assert(confirm(ctx, game, pos));
pos = { ...first, lat: first.lat - .02 };
assert(!confirm(ctx, game, pos));
assert.equal(game.visits.length, 3);
assert(pin(ctx, game, first));
assert.equal(game.target, null);
actor = 'B';
assert(!pin(ctx, game, first));
const next = round(ctx);
assert.deepEqual(next.visits, []);
current = false;
assert(!confirm(ctx, next, pos));
assert(!pin(ctx, next, pos));
assert.notEqual(round({ ...ctx, current: () => true }), next);

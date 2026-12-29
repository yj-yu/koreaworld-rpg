import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAccess } from '../scripts/tour-access/index.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { FOOD_DATA, regionalMeals } from '../public/journey/food-data.js';
import { createTasting, TASTE_R } from '../public/journey/taste-core.js';
import { tourMeals } from '../public/journey/tour-catalog.js';
import { nearbyStops, TASTING } from '../public/journey/itinerary-stops.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path,import.meta.url)));
const en = read('public/i18n/en.json');
const prior = regionalMeals();
const known = new Set(prior.map(([city])=>city));
const rows = tourMeals(regionalMeals());
assert.deepEqual(rows.slice(0, prior.length), prior);
const additions = rows.slice(prior.length);
const tourMarkets = additions.slice(0,18);
assert.equal(additions.length,22);
const regional = CITY_DATA.cities.filter(c => !/^경기 |^인천$/.test(c.id));
assert.equal(regional.length,128);
assert.equal(new Set(additions.map(([city])=>city)).size, additions.length);
const state = {};
const previous = createTasting(state, FOOD_DATA, toWorld, prior);
for (const s of previous.spots) previous.taste(s,1);
const game = createTasting(state, FOOD_DATA, toWorld, rows);
assert.deepEqual(game.log(),previous.log());
for (const city of regional) assert.ok(game.ofCity(city.id).length, city.id);
assert.equal(new Set(game.spots.map(s => s.id)).size, game.spots.length);
const sources = new Map();
let farthest = 0;
for (const [city, name, lat, lon, dish] of additions) {
  assert.ok(!known.has(city), city);
  if (tourMarkets.some(row => row[0] === city)) {
    const province = city.split(' ')[0];
    if (!sources.has(province)) sources.set(province, read('data/journey/tours/'+province+'.json'));
    const matches = sources.get(province).filter(r=>r[0]===city && r[1]===name && r[4]==='market' && r[5]==='15012894');
    assert.equal(matches.length,1,name);
    assert.deepEqual(matches[0].slice(2,4).map(v=>Math.round(v*1e6)),[lat,lon].map(v=>Math.round(v*1e6)));
  }
  for (const label of [name,dish]) assert.ok(en[label] && !/[가-힣]/.test(en[label]),label);
  const access = checkAccess(lat,lon);
  assert.ok(access.ok,city);
  const [x,z] = toWorld(lat,lon);
  const spot = game.near(access.px,access.pz);
  assert.equal(spot?.id,city+'/'+name);
  assert.equal(spot.dish,dish);
  farthest = Math.max(farthest,Math.hypot(access.px-x,access.pz-z));
  assert.equal(game.local(city,x,z).here,spot);
  assert.equal(game.next(x,z),spot);
  assert.notEqual(game.near(x+TASTE_R,z),spot);
  const itinerary = nearbyStops({tasting:game},{mask:TASTING,origin:spot,radius:1});
  assert.equal(itinerary[0]?.dish,dish);
  assert.ok(game.taste(spot,2).cityDone);
}
// A player's saved order can differ from both route order and dish order.
const mixed = createTasting({},FOOD_DATA,toWorld,rows);
for (const [i,s] of mixed.spots.entries()) {
  if (i % 3) mixed.taste(s,100 - i % 17);
}
for (const p of mixed.spots) {
  const {entries,next} = mixed.journal(p.x,p.z);
  const stamp = s => mixed.saved[s.id];
  const distance = s => Math.hypot(s.x - p.x,s.z - p.z);
  assert.deepEqual(entries,mixed.spots.filter(stamp).sort((a,b)=>stamp(a)-stamp(b)));
  assert.equal(next,mixed.spots.filter(s=>!stamp(s)).sort((a,b)=>distance(a)-distance(b))[0]);
}
const reloaded = createTasting(structuredClone(state),FOOD_DATA,toWorld,rows);
for (const spot of reloaded.spots) assert.equal(reloaded.taste(spot,3).first,false);
assert.equal(reloaded.next(0,0),null);
console.log(known.size + additions.length, 'provincial districts, farthest approach', farthest.toFixed(1),'m');

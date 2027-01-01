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
const previousTour = additions.slice(0,22);
const gyeonggi = additions.slice(22);
assert.equal(previousTour.length,22);
assert.equal(gyeonggi.length,23);
assert.ok(gyeonggi.every(([city]) => city.startsWith('경기 ')));
const daily = read('public/data/daily-markets/gg.json').rows;
const terminals = read('public/data/bus-terminals/gyeonggi.json');
const extraMarkets = new Set(['동두천제일시장', '오이도전통수산시장', '전곡전통시장']);
const tourMarkets = previousTour.slice(0,18).concat(gyeonggi.filter(([,name]) =>
  !extraMarkets.has(name) && name !== '양주역 관광안내소' && name !== '여주종합터미널'));
assert.equal(tourMarkets.length,36);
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
// Reload a save with every pre-Gyeonggi dish. Existing rewards and dates
// must survive, and the next recommendation must be one of the new pins.
const oldSave = {};
const oldGame = createTasting(oldSave, FOOD_DATA, toWorld, prior.concat(previousTour));
for (const [i, spot] of oldGame.spots.entries()) oldGame.taste(spot, 100 + i);
const upgraded = createTasting(structuredClone(oldSave), FOOD_DATA, toWorld, rows);
assert.deepEqual(upgraded.log(), oldGame.log());
assert.equal(upgraded.progress().n - upgraded.progress().got, gyeonggi.length);
for (const spot of upgraded.log()) {
  const again = upgraded.taste(spot, 500);
  assert.ok(!again.first && !again.cityDone);
  assert.equal(upgraded.saved[spot.id], oldSave.taste[spot.id]);
}
for (const [city, name, lat, lon] of gyeonggi) {
  const [x,z] = toWorld(lat,lon);
  const next = upgraded.next(x,z);
  assert.equal(next.id, city + '/' + name);
  assert.ok(upgraded.taste(next, 600).cityDone);
  assert.equal(upgraded.taste(next, 601).first, false);
}
assert.equal(upgraded.next(0,0), null);
assert.deepEqual(new Set(game.spots.map(s => s.city)), new Set(CITY_DATA.cities.map(c => c.id)));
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
  if (extraMarkets.has(name)) {
    const matches = daily.filter(r => r[0] === name && '경기 ' + r[1] === city);
    assert.equal(matches.length,1,name);
    assert.deepEqual(matches[0].slice(2,4), [lat,lon].map(v => Math.round(v * 1e6)));
  }
  if (name === '양주역 관광안내소') {
    const station = read('data/journey/tours/경기.json').find(r =>
      r[0] === city && r[1] === name && r[4] === 'landmark' && r[5] === '15013112');
    assert.deepEqual(station?.slice(2,4), [lat,lon]);
  }
  if (name === '여주종합터미널') {
    const terminal = terminals.t.find(r => r[0] === name && terminals.c[r[4]].startsWith('여주시 '));
    assert.deepEqual(terminal?.slice(1,3), toWorld(lat,lon).map(Math.round));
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

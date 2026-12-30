import assert from 'node:assert/strict';
import fs from 'node:fs';
import {districtStory} from '../public/npc/district-stories.js';

const {units} = JSON.parse(fs.readFileSync('public/data/gov/korea-gov.json', 'utf8'));
// Same projection as region-pop.js. A district can share a short city name
// or a name like Jung-gu with a district in another province.
const places = units.map(u => ({
  prov: u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short,
  name: u.name,
}));
const idx = new Map([['-1,1',0]]);
const region = {places, unitOf:new Int16Array(1)};
const ids = new Set(), provinces = new Set();
const story = (seed = 0, centre) => districtStory({idx,region}, -1,500,0,seed,centre);
for (const [i, place] of places.entries()) {
  region.unitOf[0] = i;
  const scene = place.prov === '서울'
    ? districtStory({idx}, -1,500,0,0,null, c => {
        assert.equal(c,0);
        return {gu:place.name};
      }, [units[i].lat, units[i].lon])
    : story();
  assert.ok(scene, place.name);
  assert.ok(scene.name.includes(place.name));
  assert.ok(!ids.has(scene.id), scene.id);
  assert.ok(Object.values(scene).every(v => typeof v === 'string' && v.length > 0));
  ids.add(scene.id);
  provinces.add(place.prov);
}
assert.equal(ids.size, units.length);
assert.equal(provinces.size,17);

const centre = {id:'suwon', name:'수원', opening:'test'};
region.unitOf[0] = places.findIndex(p => p.name === '수원시');
assert.equal(story(0,centre).opening, centre.opening);
assert.equal(story(0,centre).id, story().id);
region.unitOf[0] = places.findIndex(p => p.name === '용인시');
assert.notEqual(story(0,centre).opening, centre.opening);
assert.equal(new Set(Array.from({length:8},(_,i)=>story(i).opening)).size,5);
assert.deepEqual(story(3),story(3));
region.unitOf[0] = -1;
assert.equal(story(0,centre), null);
assert.equal(districtStory(null,0,0,0,0,centre),centre);
assert.equal(districtStory({idx},-1,500,0,0,null,()=>assert.fail(),[35.1,129]),null);
assert.equal(districtStory({idx},0,0,0,0,null,()=>assert.fail(),[37.56,127]),null);
console.log('District conversations covered', ids.size, 'government units from', provinces.size, 'regions');
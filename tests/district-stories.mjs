import assert from 'node:assert/strict';
import fs from 'node:fs';
import {regionalStoryTopic} from '../public/npc/regional-story-topics.js';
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
const dictionary = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const provincial = ['강원','충북','충남','전북','전남','경북','경남','제주'];
const openings = new Set();
for (const province of provincial) {
  region.unitOf[0] = places.findIndex(p=>p.prov===province);
  assert.ok(region.unitOf[0]>=0,province);
  const scenes = Array.from({length:8},(_,i)=>story(i));
  assert.equal(new Set(scenes.map(s=>s.opening)).size,8,province);
  for (let slot=1;slot<4;slot++) {
    const topic=regionalStoryTopic(province,slot);
    assert.ok(topic && topic.length===5);
    assert.equal(scenes[slot].opening,topic[2]);
    assert.ok(!openings.has(topic[2]));
    openings.add(topic[2]);
    for(const text of topic) assert.ok(dictionary[text],text);
  }
  // A new date changes which fictional daily situation may be heard.
  const byDate = new Set(Array.from({length:8},(_,day)=>
    districtStory({idx,region},-1,500,day,0,null).opening));
  assert.equal(byDate.size,8,province);
}
assert.equal(openings.size,24);
assert.equal(regionalStoryTopic('서울',1),null);
assert.equal(regionalStoryTopic('__proto__',1),null);
console.log('24 additional provincial scenes use the existing district story path and English dictionary');

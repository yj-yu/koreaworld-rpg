import assert from 'node:assert/strict';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { chapters, contribute, restoreEditions, turnPage } from '../public/journey/library-relay/editions.js';
import { stories } from '../public/journey/library-relay/stories.js';
import { localReader, requests } from '../public/journey/library-relay/readers.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { dispatch } from '../public/journey/library-relay/dispatch.js';
import { handoff, planner, startRun, terminal } from '../public/journey/library-relay/run.js';

assert.deepEqual(Object.keys(stories).sort(),libraryAreas.map(row=>row[0]).sort());
const titles = new Set();
const text = new Set();
const rows = [0,100,250,500,730].map(x=>({ name:String(x), x, z:0 }));
const routes = chapters.map(mode=>dispatch(rows,rows[0],mode));
const runs = routes.map(route=>{
  const solve = planner(route);
  let state = startRun();
  while (!terminal(route,state)) {
    const { at, take } = solve(state).move;
    state = handoff(route,state,route.stops[at],at,take);
  }
  return state;
});

let slot;
let full = false;
const open = () => createJournal(()=>slot, next=>{
  if (full) return false;
  slot = structuredClone(next);
});
for (const [region] of libraryAreas) {
  const story = stories[region];
  assert.equal(story.lines.length,4);
  assert.deepEqual(story.lines.map(line=>line[0]).sort(),[0,1,2,3]);
  for (const label of story.title) {
    assert.ok(!titles.has(label));
    titles.add(label);
  }
  for (const [id,ko,en] of story.lines) {
    assert.match(ko,/[가-힣]/);
    assert.match(en,/[a-z]/);
    assert.doesNotMatch(en,/[가-힣]/);
    assert.ok(!text.has(ko) && !text.has(en));
    text.add(ko);
    text.add(en);
    assert.ok(requests(routes[id],region).includes(localReader(region,chapters[id])));
  }
  const j = open();
  assert.equal(j.publish(region,0),false);
  for (const i of [3,1,1,0,2]) {
    assert.equal(j.publish(region,0),false);
    assert.ok(j.save(region,routes[i],startRun()));
    assert.ok(j.save(region,routes[i],runs[i]));
  }
  assert.deepEqual(j.edition(region),{found:15,edited:0});
  j.edition(region).edited = 4;
  assert.equal(j.edition(region).edited,0);
  const stale = open();
  full = true;
  assert.equal(j.publish(region,0),false);
  assert.equal(j.edition(region).edited,0);
  full = false;
  for (let page=0; page<4; page++) {
    const current = open();
    assert.equal(current.publish(region,page+1),false);
    assert.ok(current.publish(region,page));
    assert.equal(current.publish(region,page),false);
    assert.equal(open().edition(region).edited,page+1);
  }
  assert.equal(stale.publish(region,0),false);
}
assert.equal(open().records().length,60);
const legacy = structuredClone(slot);
delete legacy.editions;
const migrated = createJournal(()=>legacy,()=>false);
for (const [region] of libraryAreas) {
  assert.deepEqual(migrated.edition(region),{found:15,edited:0});
  assert.deepEqual(open().edition(region),{found:15,edited:4});
}
// Losing a route to the best-route cap must not unpublish an edition.
slot.records = [];
assert.deepEqual(open().edition('대전'),{found:15,edited:4});
assert.deepEqual(restoreEditions({대전:{found:1,edited:4},제주:{found:-1},unknown:{found:15}},[]),
  {대전:{found:1,edited:0}});
// Preserve other readers' notes without exposing them as playable chapters.
slot.editions['대전'] = {found:15,edited:1,notes:['bookmark']};
slot.editions.future = {found:15,edited:4};
const reader = open();
assert.deepEqual(reader.edition('대전'),{found:15,edited:1});
assert.deepEqual(reader.edition('future'),{found:0,edited:0});
assert.ok(reader.publish('대전',1));
assert.deepEqual(slot.editions['대전'],{found:15,edited:2,notes:['bookmark']});
assert.deepEqual(slot.editions.future,{found:15,edited:4});
assert.equal(turnPage({},'constructor',0),null);
assert.deepEqual(contribute({},'강원','unknown'),{});
assert.equal(localReader('__proto__','festival'),null);
console.log('Anthology published and restored in all',libraryAreas.length,'regions');

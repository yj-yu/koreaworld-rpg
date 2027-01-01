import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarRegions,calendarCounts} from '../public/journey/culture-calendar-core.js';
import {itinerary,invitations,travel} from '../public/journey/fair/itinerary.js';
const {districts}=calendarRegions(JSON.parse(readFileSync(new URL('../public/journey/culture-months.json',import.meta.url))),[],{x:0,z:0});

// Compare with an exhaustive independent walk of every available path.
function brute(board,i=0,region=board.home,tickets=board.passes,kind=null) {
  if (i===board.route.length) return 0;
  let value=-Infinity;
  for (const stop of board.route[i]) {
    const left=tickets-(stop.region!==region?1:0);
    if (left<0) continue;
    const swap=kind!==null && kind!==stop.kind?2:0;
    const tail=brute(board,i+1,stop.region,left,stop.kind);
    value=Math.max(value,stop.applause+swap+tail);
  }
  return value;
}

let checked=0;
for (const [town,row] of districts) {
  const [fest,shows]=calendarCounts(row);
  const first=fest.findIndex((n,i)=>n || shows[i]);
  for (let level=1;level<=3;level++) {
    const plan=invitations(districts,town,first+1,level);
    const best=itinerary(plan);
    assert.equal(best.value,brute(plan));
    assert.equal(travel(plan,best.path).applause,best.value);
    assert.equal(plan.route.length,level+3);
    assert.equal(itinerary(plan,[4]),null);
    for (const [i,choices] of plan.route.entries()) {
      assert.equal(itinerary(plan,best.path.slice(0,i)).value,best.value);
      assert.equal(new Set(choices.map(c=>c.name)).size,choices.length);
      for (const stop of choices) {
        const recorded=calendarCounts(districts.get(stop.name))[stop.kind][stop.month-1];
        assert.ok(recorded>0);
        assert.equal(stop.counts[stop.kind],recorded);
        assert.equal(stop.month,(first+i+1)%12+1);
      }
    }
    checked++;
  }
}
assert.throws(()=>invitations(districts,'unknown',2,3));
console.log({checked});

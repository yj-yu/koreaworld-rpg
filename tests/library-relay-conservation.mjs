import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { dispatch, shifts } from '../public/journey/library-relay/dispatch.js';
import { startRun, packRun, resumeRun, terminal } from '../public/journey/library-relay/run.js';
import { createJournal } from '../public/journey/library-relay/journal.js';
import { conservationDesk, condition, prints } from '../public/journey/library-relay/conservation.js';

// Independent model: -1 is not collected, -2 is delivered, 0 or 1 is
// the remaining number of visits to other libraries for this book.
function oracle(route) {
  const memo = new Map();
  function cost(origin,books) {
    const key = origin + '/' + books.join(',');
    if (memo.has(key)) return memo.get(key);
    const complete = books.every(n=>n===-2);
    if (complete && origin === 0) return [0,0];
    let minimum = Infinity, visits = Infinity;
    for (const [at,branch] of route.stops.entries()) {
      if (at && books.every(n=>n===-1)) continue;
      const next = books.slice();
      const pickups = [[]];
      let delivered = false, expired = false;
      for (const {index,from,to} of route.orders) {
        if (next[index] === -1 && from === at) {
          pickups.push(...pickups.map(list=>[...list,index]));
        } else if (next[index]>=0) {
          if (to === at) {
            next[index] = -2;
            delivered = true;
          } else if (at !== origin && --next[index]<0) expired = true;
        }
      }
      if (expired) continue;
      const room = route.capacity-next.filter(n=>n>=0).length;
      for (const subset of pickups) {
        if (subset.length>room || !subset.length && !delivered && !(complete && at===0)) continue;
        const bag = next.slice();
        for (const id of subset) bag[id] = prints(route) & (1<<id) ? 0 : 1;
        const [tail,steps] = cost(at,bag);
        const from = route.stops[origin];
        const metres = tail + Math.hypot(from.x-branch.x,from.z-branch.z);
        if (metres<minimum-1e-6 || (Math.abs(metres-minimum)<1e-6 && steps+1<visits)) {
          minimum = metres;
          visits = steps+1;
        }
      }
    }
    memo.set(key,[minimum,visits]);
    return memo.get(key);
  }
  return cost(0,route.orders.map(()=>-1));
}

let checks = 0;
for (const [region,,file] of libraryAreas) {
  const rows = libraryRows(JSON.parse(readFileSync(file)),region,{x:0,z:0},s=>s);
  for (const mode of Object.keys(shifts)) {
    const route = dispatch(rows,rows[0],mode);
    const desk = conservationDesk(route);
    const first = packRun(route,startRun());
    const planned = desk.finish(first);
    const [length,visits] = oracle(route);
    assert.ok(Math.abs(planned.metres-length)<1e-6);
    assert.equal(planned.log.length,visits);
    assert.equal(planned.log[0][0],0);
    assert.ok(terminal(route,planned));
    assert.ok(condition(route,packRun(route,planned)).success);
    for (let step=0;step<planned.log.length;step++) {
      const prefix = {...first,log:planned.log.slice(0,step)};
      const partial = desk.inspect(prefix);
      const [at,take] = planned.log[step];
      const option = partial.choices.find(row=>row.at===at && row.take===take);
      assert.ok(Math.abs(option.metres+partial.state.metres-length)<1e-6);
      assert.deepEqual(desk.finish(prefix),planned);
    }
    checks++;
  }
}

const rows = [0,100,200,300,400].map(x=>({name:String(x),x,z:0}));
const route = dispatch(rows,rows[0],'collection');
const pack = log=>({v:1,key:route.key,log});
const desk = conservationDesk(route);
const safe = pack([[0,1],[0,2],[1,0],[2,8],[1,4],[0,0]]);
const short = pack([[0,3],[1,4],[2,8],[0,0]]);
assert.ok(condition(route,safe).success);
assert.equal(condition(route,short).first.get(2),2);
assert.equal(desk.finish(short),null);
assert.equal(desk.inspect(pack([[0,3],[1,4]])).shortest,null);
assert.equal(desk.inspect(pack([[1,4]])),null);
assert.equal(desk.inspect(pack([[0,128]])),null);
assert.equal(desk.inspect(pack([[0,1],[0,2]])).urgent,1);
const festival = dispatch(rows,rows[0],'festival');
const conflict = packRun(festival,startRun());
conflict.log.push([0,5]);
assert.equal(conservationDesk(festival).finish(conflict),null);

let data;
const open = ()=>createJournal(()=>data,value=>{data=structuredClone(value);});
for (const order of [[safe,short],[short,safe]]) {
  data = null;
  for (const run of order) {
    const journal = open();
    assert.ok(journal.save('대전',route,startRun()));
    assert.ok(journal.save('대전',route,resumeRun(route,run)));
  }
  assert.deepEqual(open().best('대전',route.key),short);
  assert.deepEqual(open().preserved('대전',route.key),safe);
  const copy = open().preserved('대전',route.key);
  copy.log.length = 0;
  assert.deepEqual(open().preserved('대전',route.key),safe);
  // Unknown subformats must remain intact, even if the fastest record
  // is still readable and the caller starts a new shift.
  const durable = structuredClone(data);
  data.records[0].preserved.v = 2;
  assert.equal(open().save('대전',route,startRun()),false);
  assert.equal(data.records[0].preserved.v,2);
  data = durable;
  assert.ok(open().save('대전',route,startRun()));
  assert.deepEqual(open().preserved('대전',route.key),safe);
  assert.ok(open().cancel(route));
  data.records[0].preserved = pack([[0,1]]);
  assert.equal(open().preserved('대전',route.key),null);
  assert.deepEqual(open().best('대전',route.key),short);
}
console.log('Independent protected delivery routes passed',checks);

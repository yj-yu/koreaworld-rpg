import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toWorld} from '../scripts/heritage-kr/ground.mjs';
import {sources} from '../public/journey/museum-directory-core.js';
import {manifest, dispatch, travel, advise, restore, stars, leg} from '../public/journey/exhibit/transit-core.js';
import {project} from '../public/journey/exhibit/transit-map.js';

const permutations = ids => ids.length
  ? ids.flatMap(x => permutations(ids.filter(y => y !== x)).map(tail => [x, ...tail])) : [[]];

// Independent clock and route enumeration. In particular the return trip
// counts towards the fragile limit, but loading at the pickup itself does not.
function evaluate(job, order) {
  let time = 0, distance = 0, prior = 0, start = null;
  const stops = job.stops;
  for (const id of [...order, 0]) {
    const a = stops[prior], b = stops[id];
    const d = Math.max(1, Math.round(Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2)));
    distance += d;
    time += Math.floor((d + 499) / 500);
    if (id === job.release) time = Math.max(time, job.ready);
    time += job.loads[id];
    if (id === job.fragile) start = time;
    prior = id;
  }
  const locked = order.indexOf(job.caseId) > order.indexOf(job.art);
  const spoiled = start !== null && time - start > job.limit;
  return {time, distance, locked, spoiled};
}

let runs = 0, expired = 0, blocked = 0, waiting = 0, late = 0, onTime = 0;
for (const source of sources) {
  const data = JSON.parse(readFileSync(source.at(-1)));
  const sites = data.rows.map(([,name,lat,lon],id) => {
    const [x,z] = toWorld(lat,lon);
    return {id, name, x, z};
  });
  const original = JSON.stringify(sites);
  for (const host of [sites[0], sites.at(-1)]) for (const level of [1, 2, 3]) {
    const input = {sites, host, level, seed: host.id ? 4294967295 : 0};
    const job = manifest(input);
    assert.deepEqual(job, manifest({...input, sites: sites.filter(s => s !== host).reverse()}));
    assert.equal(job.stops.length, Math.min(level + 3, sites.length));
    assert.equal(job.stops[0], host);
    const ranks = sites.slice().sort((a,b) => leg(host,a).metres - leg(host,b).metres);
    assert.ok(job.stops.every(s => ranks.slice(0, level + 5).includes(s)));
    const pins = project(job.stops);
    for (const pin of pins) {
      assert.ok(pin.px >= 18 && pin.px <= 302 && pin.py >= 18 && pin.py <= 154);
      assert.ok(pins.every(q => q === pin || Math.hypot(pin.a-q.a,pin.b-q.b) >= 31));
    }
    let best = Infinity;
    const acceptable = [];
    for (const order of permutations(job.stops.map((_,i) => i).slice(1))) {
      const run = travel(job, order);
      const {time, distance, locked, spoiled} = evaluate(job, order);
      assert.equal(run.log.at(-1).id, 0);
      assert.equal(run.minutes, time);
      assert.equal(run.metres, distance);
      assert.equal(run.spoiled, spoiled);
      assert.equal(run.locked, locked);
      assert.equal(run.delivered, !locked && !spoiled && time <= job.deadline);
      if (!locked && !spoiled) best = Math.min(best, time);
      if (run.delivered) acceptable.push(order.join());
      else assert.equal(stars(job, run, 0), 0);
      if (spoiled) expired++;
      if (locked) blocked++;
      if (run.log.some(e => e.wait)) waiting++;
      if (time > job.deadline) late++;
      if (time === job.deadline && run.delivered) onTime++;
      runs++;
    }
    assert.equal(job.best.minutes, best);
    assert.equal(job.deadline, best + [0,15,8,0][level]);
    assert.deepEqual(job.plans.map(plan => plan.order.join()).sort(), acceptable.sort());
    for (const [i] of job.best.order.entries()) {
      const prefix = job.best.order.slice(0,i);
      const preview = travel(job,prefix);
      assert.equal(preview.complete, false);
      assert.equal(preview.log.length, i);
      assert.deepEqual(advise(job,prefix), {undo:0,next:job.best.order[i],minutes:best});
    }
    assert.equal(stars(job, job.best, 0), 3);
    assert.equal(stars(job, job.best, 1), 2);
    if (level > 1) {
      const hint = advise(job,[job.art]);
      assert.equal(hint.undo, 1);
      assert.notEqual(hint.next, job.art);
    }
    const state = {key: job.key, order: job.best.order, hints: 1};
    assert.ok(JSON.stringify(state).length < 2048);
    assert.deepEqual(restore(job,state), {order:job.best.order, hints:1});
    for (const order of [[0],[1,1],['1'],[1.5],[-1],[job.stops.length],null,'12']) {
      assert.equal(travel(job,order), null);
      assert.equal(advise(job,order), null);
      assert.deepEqual(restore(job,{...state,order}).order, []);
    }
    for (const bad of [{key: 'different'}, {hints: -1}, {hints: 1.5}, {hints: 100}])
      assert.deepEqual(restore(job,{...state,...bad}), {order:[],hints:0});
  }
  assert.equal(JSON.stringify(sites), original);
}
assert.ok(expired && blocked && waiting && late && onTime);
const depot = {x:0,z:0};
assert.equal(dispatch([depot, {...depot}, {}, {x:1,z:0}],depot,1), null);
assert.equal(manifest({sites:[],host:depot,level:4,seed:5}), null);
assert.equal(leg(depot,{x:300,z:400}).minutes,1);
assert.equal(leg(depot,{x:501,z:0}).minutes,2);
console.log('Exhibit route checks', {runs,expired,blocked,waiting,late,onTime});

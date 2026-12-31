import assert from 'node:assert/strict';
import {advice, analyse, clock, evaluate, planOpening, readSchedule, visitor} from '../public/journey/exhibit/attendance.js';

assert.equal(clock(0),'14:00');
assert.equal(clock(1),'14:05');
assert.equal(clock(11),'14:55');
assert.equal(clock(12),'15:00');
assert.equal(clock(18),'15:30');
assert.equal(clock(26),'16:10');

const demo = [
  {works:[1,0], arrival:1, duration:3, deadline:4},
  {works:[0], arrival:3, duration:2, deadline:6},
  {works:[2], arrival:9, duration:2, deadline:11},
  {works:[1,0], arrival:11, duration:3, deadline:14},
];
assert.deepEqual(evaluate(demo,[0,1,2,3]), {
  complete:true, waiting:3, missed:1, time:15,
  trace:[
    {index:0, start:1, end:4, change:0, idle:1, late:0},
    {index:1, start:4, end:6, change:0, idle:0, late:0},
    {index:2, start:9, end:11, change:1, idle:2, late:0},
    {index:3, start:12, end:15, change:1, idle:0, late:1},
  ],
});
assert.deepEqual(analyse(demo),{count:0,best:Infinity,order:null});
assert.equal(advice(demo,[]),null);
for (const invalid of [null,42,'0',{},[1,1],[0,1,2,3,4],[-1],[4],[1.5],[NaN],[true],['0'],Array(1)]) {
  assert.equal(evaluate(demo,invalid),null);
  assert.equal(advice(demo,invalid),null);
  assert.deepEqual(readSchedule(demo,{order:invalid,help:true}),{order:[],help:false});
}
for (const saved of [null,[],{order:[0]},{order:[0],help:1},{order:[0],help:'no'}]) {
  assert.deepEqual(readSchedule(demo,saved),{order:[],help:false});
}
const saved = {order:[1,0],help:true};
const resumed = readSchedule(demo,saved);
assert.deepEqual(resumed,saved);
resumed.order.pop();
assert.deepEqual(saved.order,[1,0]);
for (const level of [0,4,'1',null,undefined]) assert.throws(() => planOpening(0,level));

// Check every order using a separate minute clock, including tours that
// are already late. Compare all possible prefix continuations to the solver.
function permutations(list) {
  return list.length ? list.flatMap(i => permutations(list.filter(j => j !== i)).map(tail => [i,...tail])) : [[]];
}
function simulate(job, order) {
  let time = 0, waiting = 0, missed = 0, location;
  for (const i of order) {
    const group = job[i];
    if (location !== undefined && location !== group.works[0]) time += 5;
    while (time < group.arrival * 5) { waiting++; time++; }
    time += group.duration * 5;
    if (time > group.deadline * 5) missed++;
    location = group.works.at(-1);
  }
  return {time:time/5, waiting:waiting/5, missed};
}
function starts(path, prefix) {
  return prefix.every((v,i) => v === path[i]);
}
let tested = 0;
const profiles = new Set();
for (const level of [1,2,3]) {
  const orders = permutations(Array.from({length:level+2}, (_,i) => i));
  for (const seed of [0,1,664,0xffffffff,...Array.from({length:48},(_,i) => ((i+1)*2654435761) >>> 0)]) {
    const job = planOpening(seed, level);
    assert.deepEqual(planOpening(seed,level),job);
    assert.equal(job.length,level+2);
    assert.equal(new Set(job.map(group => group.id)).size,job.length);
    for (const {id,works,duration,arrival,deadline} of job) {
      profiles.add(id);
      assert.equal(new Set(works).size,works.length);
      assert(works.length === 1 || works.length === 2);
      assert(works.every(w => [0,1,2].includes(w)));
      assert([arrival,deadline,duration].every(Number.isInteger));
      assert(arrival >= 0 && duration > 0 && arrival + duration <= deadline && deadline <= 18);
      for (const text of Object.values(visitor(id,true))) {
        assert(text.length);
        assert.doesNotMatch(text,/[가-힣]/);
      }
      for (const text of Object.values(visitor(id,false))) assert.match(text,/[가-힣]/);
    }
    const valid = [];
    for (const order of orders) {
      tested++;
      const {time,waiting,missed,complete} = evaluate(job,order);
      assert(complete);
      assert.deepEqual({time,waiting,missed},simulate(job,order));
      if (!missed) valid.push({order,time});
    }
    assert(valid.length);
    const prefixes = [[],...job.map((_,i) => [i]), valid[0].order,orders[0].slice(0,2),orders.at(-1)];
    for (const prefix of prefixes) {
      const matches = valid.filter(v => starts(v.order,prefix));
      const result = analyse(job,prefix);
      assert.equal(result.count,matches.length);
      assert.equal(result.best,Math.min(...matches.map(v => v.time)));
      if (matches.length) {
        assert(starts(result.order,prefix));
        assert.equal(evaluate(job,result.order).time,result.best);
        assert.equal(evaluate(job,result.order).missed,0);
      } else assert.equal(result.order,null);
      if (prefix.length === job.length && matches.length) continue;
      const {undo,next} = advice(job,prefix);
      const kept = prefix.length-undo;
      assert(kept >= 0 && kept <= prefix.length);
      assert(valid.some(v => starts(v.order,[...prefix.slice(0,kept),next])));
      if (undo) assert(!valid.some(v => starts(v.order,prefix.slice(0,kept+1))));
    }
  }
}
assert.equal(profiles.size,8);
console.log('Opening schedule: ' + tested + ' full orders, deadline boundaries, prefix hints and restoration verified.');

import assert from 'node:assert/strict';
import {roster,canTake,solve,rescue} from '../public/journey/fair/roster.js';

function validate({team,jobs},answer) {
  assert.equal(answer.length,jobs.length);
  for (const [i,p] of answer.entries()) {
    assert.ok(team[p].skills.includes(jobs[i].task));
    assert.notEqual(jobs[i].slot,team[p].away);
  }
  for (const [p,member] of team.entries()) {
    const row=jobs.filter((_,i)=>answer[i]===p);
    assert.ok(row.length<=member.limit);
    for (let i=1;i<row.length;i++) {
      const gap=row[i].slot-row[i-1].slot;
      assert.ok(gap>0);
      if (gap===1) assert.ok(Math.abs(row[i].point-row[i-1].point)<=1);
      if (i>1) assert.ok(row[i].slot-row[i-2].slot>=3);
    }
  }
}

let boards=0,repairs=0;
for (let level=1;level<=3;level++) for (let s=0;s<96;s++) {
  const result=['parade','stage','kitchen'].map((tent,i)=>({tent,stars:1+((s+i)%3)}));
  const plan=roster(s*39521,level,result);
  const answer=solve(plan);
  validate(plan,answer);
  assert.deepEqual(plan.points,['parade','stage','kitchen']);
  assert.deepEqual(plan,roster(s*39521,level,result));
  const slots=answer.map(()=>-1);
  for (let i=0;i<slots.length;i++) {
    const free=plan.team.map((_,p)=>p).filter(p=>canTake(plan,slots,i,p));
    if (free.length) slots[i]=free[0];
  }
  const copy=slots.slice();
  const fixed=rescue(plan,slots);
  assert.deepEqual(slots,copy);
  validate(plan,fixed);
  if (!solve(plan,slots)) repairs++;
  else assert.ok(slots.every((p,i)=>p<0 || fixed[i]===p));
  boards++;
}
assert.ok(repairs>0);
const sample={team:[{skills:[0],limit:3,away:4}],jobs:[0,1,2,3,4].map((slot,i)=>({slot,point:i===3?2:0,task:0}))};
assert.equal(canTake(sample,[0,0,-1,-1,-1],2,0),false);
assert.equal(canTake(sample,[-1,-1,0,-1,-1],3,0),false);
assert.equal(canTake(sample,[-1,-1,-1,-1,-1],4,0),false);
assert.equal(canTake(sample,[0,-1,-1,-1,-1],3,0),true);
assert.equal(solve(sample),null);
assert.equal(rescue(sample,[0,0,-1,-1,-1]),null);
console.log({boards,repairs});

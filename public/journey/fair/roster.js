// Build from a feasible shift chart. The route between non-neighbouring
// tents needs one empty slot. People cannot work three shifts in a row.
export function compatible(a,b) {
  const gap=Math.abs(a.slot-b.slot);
  return gap>1 || (gap===1 && Math.abs(a.point-b.point)<=1);
}
export function canTake(plan,assigned,job,person) {
  const member=plan.team[person], duty=plan.jobs[job];
  if (!member || !duty || !member.skills.includes(duty.task) || member.away===duty.slot) return false;
  const shifts=[];
  for (let i=0;i<assigned.length;i++) {
    if (i===job || assigned[i]!==person) continue;
    const other=plan.jobs[i];
    if (!compatible(duty,other)) return false;
    shifts.push(other.slot);
  }
  if (shifts.length>=member.limit) return false;
  shifts.push(duty.slot);
  shifts.sort((a,b)=>a-b);
  return !shifts.some((s,i)=>i>=2 && s-shifts[i-2]===2);
}

export function solve(plan,assigned=plan.jobs.map(()=>-1)) {
  const slots=assigned.slice();
  if (slots.length!==plan.jobs.length ||
      slots.some((p,i)=>p!==-1 && !canTake(plan,slots,i,p))) return null;
  function search() {
    let next=-1, choices;
    for (let i=0;i<slots.length;i++) {
      if (slots[i]!==-1) continue;
      const options=plan.team.map((_,p)=>p).filter(p=>canTake(plan,slots,i,p));
      if (!options.length) return false;
      if (!choices || choices.length>options.length) {
        next=i;
        choices=options;
      }
    }
    if (next<0) return true;
    for (const p of choices) {
      slots[next]=p;
      if (search()) return true;
    }
    slots[next]=-1;
    return false;
  }
  return search()?slots:null;
}

export function roster(seed,level,results) {
  let state=seed>>>0;
  function random(n) {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state*n/4294967296);
  }
  const team=Array.from({length:level+3},()=>({skills:[],away:-1,limit:level===1?2:3}));
  const jobs=[], witness=[];
  const points=results.map(r=>r.tent);
  const shifts=level+2;
  const offset=random(team.length);
  for (let slot=0;slot<shifts;slot++) {
    const first=random(3);
    for (let i=0;i<2;i++) {
      const point=(first+i)%3;
      const task=(results[point].stars+slot+random(3))%3;
      const p=(slot*2+i+offset)%team.length;
      jobs.push({point,slot,task});
      witness.push(p);
      if (!team[p].skills.includes(task)) team[p].skills.push(task);
    }
  }
  for (let p=0;p<team.length;p++) {
    const member=team[p];
    if (member.skills.length===1 && level<3) member.skills.push((member.skills[0]+1+random(2))%3);
    const free=Array.from({length:shifts},(_,s)=>s)
      .filter(s=>!jobs.some((j,i)=>witness[i]===p && j.slot===s));
    member.away=free[random(free.length)];
  }
  return {jobs,team,points};
}

// A legal local move can still strand a later shift. Find a smallest
// repair by relaxing combinations of assignments, keeping the rest.
export function rescue(plan,assigned) {
  const set=assigned.flatMap((p,i)=>p===-1?[]:[i]);
  const work=assigned.slice();
  function tryDrop(start,remaining) {
    if (remaining===0) return solve(plan,work);
    for (let k=start;k<=set.length-remaining;k++) {
      const i=set[k];
      work[i]=-1;
      const found=tryDrop(k+1,remaining-1);
      work[i]=assigned[i];
      if (found) return found;
    }
    return null;
  }
  for (let count=0;count<=set.length;count++) {
    const result=tryDrop(0,count);
    if (result) return result;
  }
  return null;
}

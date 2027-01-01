// Each directed edge has a non-decreasing arrival clock. Waiting is folded
// into the entry cost, so an earliest-arrival label per cell is sufficient.
// Pedestrians may share a path. There is no simulated crowd capacity.
export function layout(site) {
  const width = site.map[0].length;
  const cells = site.map.join('');
  const plots = Array.from(cells).filter(c=>/[1-9]/.test(c)).sort();
  const neighbours = Array.from(cells,(_,i)=>{
    const col = i % width;
    const result = [];
    if (col > 0) result.push(i-1);
    if (col < width-1) result.push(i+1);
    if (i >= width) result.push(i-width);
    if (i+width < cells.length) result.push(i+width);
    return result.filter(j=>cells[j]!=='#');
  });
  return {...site, cells, width, plots, neighbours};
}

function modulo(n,m) {
  return ((n % m)+m)%m;
}

export function walk(site,ground,at,person) {
  let delay = 0;
  let travel = person.pace;
  if (ground==='x') return null;
  if (ground==='^') {
    if (person.flat) return null;
    travel += 3;
  }
  if (ground==='~') {
    const {cycle,open,offset} = site.signal;
    if (travel > open) return null;
    const phase = modulo(at-offset,cycle);
    if (phase + travel > open) delay = cycle-phase;
  }
  if (ground==='=') {
    const {cycle,offset,ride} = site.lift;
    delay = modulo(offset-at,cycle);
    travel = ride;
  }
  return {ground,delay,travel,arrival:at+delay+travel};
}

export function tile(site,plan,i) {
  const c = site.cells[i];
  if (/[1-9]/.test(c)) return ['x','^','.'][plan[Number(c)-1]];
  return c;
}

export function trip(site,plan,rider,hold) {
  const start = site.cells.indexOf(rider.id);
  const end = site.cells.indexOf(rider.id.toLowerCase());
  const times = new Array(site.cells.length).fill(Infinity);
  const previous = [];
  const queue = [start];
  const due = rider.due + (hold && !rider.connection ? 30 : 0);
  times[start] = rider.at;
  while (queue.length) {
    let best = 0;
    for (let i=1;i<queue.length;i++) {
      if (times[queue[i]]<times[queue[best]]) best = i;
    }
    const [cell] = queue.splice(best,1);
    if (cell===end) break;
    for (const next of site.neighbours[cell]) {
      if (times[next]<=times[cell]) continue;
      const step = walk(site,tile(site,plan,next),times[cell],rider);
      if (!step || step.arrival >= times[next]) continue;
      if (!Number.isFinite(times[next])) queue.push(next);
      times[next] = step.arrival;
      previous[next] = {from:cell,cell:next,...step};
    }
  }
  const arrival = times[end];
  const steps = [];
  if (Number.isFinite(arrival)) {
    let here = end;
    while (here!==start) {
      const step = previous[here];
      steps.unshift(step);
      here = step.from;
    }
  }
  return {start,end,rider,due,arrival,steps,ok:arrival<=due};
}

export function inspect(site,plan,hold) {
  const cost = plan.reduce((s,n)=>s+n,0);
  const trips = site.riders.map(r=>trip(site,plan,r,hold));
  const reached = trips.filter(t=>t.ok).length;
  const seconds = trips.reduce((n,t)=>n+t.arrival-t.rider.at,0);
  const solved = cost<=site.budget && reached===site.riders.length;
  return {cost,trips,reached,seconds,solved};
}

export function blank(site) {
  return site.plots.map(()=>0);
}

// Enumerate small sets of gaps. Prefer few changes to the current board,
// then less material and shorter journeys. A repair can require a removal
// before the first new link fits the budget.
export function solution(site,plan,hold) {
  const work = blank(site);
  let best;
  function search(i,cost,edits) {
    if (cost>site.budget || edits>best?.edits) return;
    if (i<work.length) {
      for (const value of [0,1,2]) {
        work[i] = value;
        search(i+1,cost+value,edits+Number(value!==plan[i]));
      }
      return;
    }
    const state = inspect(site,work,hold);
    if (!state.solved) return;
    const {seconds} = state;
    if (!best || edits<best.edits || (edits===best.edits &&
        (cost<best.cost || (cost===best.cost && seconds<best.seconds)))) {
      best = {plan:work.slice(),edits,cost,seconds};
    }
  }
  search(0,0,0);
  if (!best) return null;
  const changes = [];
  best.plan.forEach((value,i)=>{
    if (plan[i]!==value) changes.push({i,value,gain:plan[i]-value});
  });
  changes.sort((a,b)=>b.gain-a.gain || a.i-b.i);
  return {...best,changes};
}

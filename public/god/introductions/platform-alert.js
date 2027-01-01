import { escort } from './platform-hall.js';
import { followShift } from './platform-shift.js';

// Each ticket represents a separate fictional departure. Dispatch can
// request one extra 30-second hold per tick of negative slack. Holding
// the connecting service does not delay the guide after the handoff.
export function alerts(board,moves) {
  const old = followShift(board,moves);
  if (!old?.complete || old.missed) return [];
  const windows = [];
  for (const [g,guide] of old.guides.entries()) {
    let start = board.starts[g].time;
    for (const leg of guide.legs) {
      windows.push({ start,leg });
      start = leg.time;
    }
  }
  // An assignment is irrevocable once the guide starts approaching,
  // even when the passenger is still on an incoming train.
  const result = [];
  for (const { start,leg } of windows.sort((a,b) => a.start-b.start || a.leg.id-b.leg.id)) {
    const ticket = board.jobs[leg.id];
    if (start < 1 || ticket.ready < 1) continue;
    const tick = Math.min(start,ticket.ready);
    if (windows.filter(w => w.start < tick).length < 2) continue;
    if (windows.filter(w => w.start >= tick).length < 2) continue;
    // A delayed arrival can coincide with time the guide would
    // have spent waiting at a closure anyway. Measure the actual loss
    // on the original assignment and suppress absorbed delays.
    for (const extra of [1,4]) {
      const ready = leg.meet+leg.slack+extra;
      const same = escort(board,leg.guide,{ at:ticket.from,time:leg.approach.time },{ ...ticket,ready });
      if (same.slack < 0) result.push({ id:leg.id,tick,ready });
    }
  }
  return result;
}

export function interruption(board,moves,alertIndex) {
  if (!Number.isInteger(alertIndex) || alertIndex < 0) return null;
  const event = alerts(board,moves)[alertIndex];
  if (!event) return null;
  const old = followShift(board,moves);
  const fixed = [[],[]], queues = [[],[]], owners = [];
  const starts = board.starts.map((start,g) => {
    let cursor = start;
    for (const leg of old.guides[g].legs) {
      owners[leg.id] = g;
      if (cursor.time < event.tick) fixed[g].push(leg);
      else queues[g].push(leg.id);
      cursor = leg;
    }
    const last = fixed[g].at(-1) ?? start;
    return { at:last.at,time:Math.max(event.tick,last.time) };
  });
  const jobs = board.jobs.map((job,id) => id === event.id ? {...job,ready:event.ready} : job);
  return { board:{...board,jobs},original:board,old,moves:moves.slice(),event,alertIndex,
    fixed,starts,queues,owners,open:queues.flat().sort((a,b) => a-b) };
}

const valid = (n,limit) => Number.isInteger(n) && n >= 0 && n < limit;
const copy = queues => queues.map(q => q.slice());

export function reschedule(scene,queues) {
  if (!scene || !Array.isArray(queues) || queues.length !== 2 ||
      !Array.isArray(queues[0]) || !Array.isArray(queues[1]) ||
      queues[0].length+queues[1].length !== scene.open.length) return null;
  const todo = new Set(scene.open);
  let hold = 0, changes = 0, late = 0;
  const guides = [];
  for (let g = 0; g < 2; g++) {
    const legs = scene.fixed[g].slice();
    let here = scene.starts[g];
    for (const id of queues[g]) {
      if (!todo.delete(id)) return null;
      const leg = { ...escort(scene.board,g,here,scene.board.jobs[id]),id,guide:g,start:here.time };
      if (leg.slack < 0) {
        hold -= leg.slack;
        late++;
      }
      if (scene.owners[id] !== g) changes++;
      legs.push(leg);
      here = leg;
    }
    guides.push({ at:here.at,time:here.time,legs });
  }
  return { guides,hold,changes,late,finish:Math.max(...guides.map(g => g.time)) };
}

export function rateAlert(a,b) {
  return a.hold-b.hold || a.late-b.late || a.changes-b.changes || a.finish-b.finish;
}

// Enumerate one guide at a time. With at most six open tickets this
// bounds the search by two permutation trees, independent of how the
// player interleaves the queues. For each subset and guide, only the
// best cost vector at the end of a queue needs to survive: the partner
// has the complementary subset and no dependency on this guide's time.
export function recoveryPlan(scene) {
  const { board,open,owners } = scene;
  function solo(g) {
    const best = new Map();
    const cache = new Map();
    function visit(mask,position,hold,late,changes,path) {
      const candidate = { hold,late,changes,finish:position.time,path };
      const saved = best.get(mask);
      if (!saved || rateAlert(candidate,saved) < 0) best.set(mask,candidate);
      for (let i = 0; i < open.length; i++) {
        const bit = 1<<i;
        if (mask & bit) continue;
        const id = open[i];
        const key = [id,position.time,position.at].join('/');
        if (!cache.has(key)) cache.set(key,escort(board,g,position,board.jobs[id]));
        const leg = cache.get(key);
        visit(mask|bit,leg,hold+Math.max(0,-leg.slack),late+Number(leg.slack < 0),
          changes+Number(owners[id] !== g),[...path,id]);
      }
    }
    visit(0,scene.starts[g],0,0,0,[]);
    return best;
  }
  const left = solo(0), right = solo(1), all = (1<<open.length)-1;
  let best = null;
  for (const [mask,a] of left) {
    const b = right.get(all^mask);
    const candidate = {
      hold:a.hold+b.hold,late:a.late+b.late,changes:a.changes+b.changes,finish:Math.max(a.finish,b.finish),
      queues:[a.path,b.path],
    };
    if (!best || rateAlert(candidate,best) < 0) best = candidate;
  }
  return best;
}

export function relocate(queues,id,guide,index) {
  if (!valid(guide,2) || !queues.some(q => q.includes(id))) return null;
  const next = queues.map(q => q.filter(n => n !== id));
  if (!valid(index,next[guide].length+1)) return null;
  next[guide].splice(index,0,id);
  if (next.every((q,g) => q.every((n,i) => n === queues[g][i]) && q.length === queues[g].length)) return null;
  return next;
}

// Repair a prefix of each queue, left to right. Each hint fixes the
// first disagreement and never disturbs a previously correct prefix.
export function repairMove(queues,target) {
  for (const [guide,q] of target.entries()) {
    for (const [index,id] of q.entries()) {
      if (queues[guide][index] !== id) return { id,guide,index };
    }
  }
  return null;
}

export function alertBook(scene,initial = scene.queues) {
  if (!reschedule(scene,initial)) return null;
  const optimum = recoveryPlan(scene);
  const history = [copy(initial)];
  let index = 0, version = 0, hints = 0;
  let done = false;
  function seek(token,delta) {
    if (token !== version || done || ![-1,1].includes(delta) || !valid(index+delta,history.length)) return false;
    index += delta;
    version++;
    return true;
  }
  function move(token,id,guide,slot) {
    if (token !== version || done) return false;
    const next = relocate(history[index],id,guide,slot);
    if (!next) return false;
    history.splice(index+1);
    history.push(next);
    if (history.length > 64) history.shift();
    index = history.length-1;
    version++;
    return true;
  }
  return {
    view() {
      const queues = copy(history[index]);
      const state = reschedule(scene,queues);
      return { state,queues,version,hints,done,undo:index > 0,redo:index+1 < history.length,
        budget:optimum.hold,perfect:rateAlert(state,optimum) === 0 };
    },
    move,seek,
    hint(token) {
      if (token !== version || done) return null;
      const step = repairMove(history[index],optimum.queues);
      if (step) {
        hints++;
        version++;
      }
      return step;
    },
    confirm(token) {
      if (token !== version || done || reschedule(scene,history[index]).hold > optimum.hold) return false;
      done = true;
      version++;
      return true;
    },
  };
}

import { escort } from './platform-hall.js';

export function followShift(board,moves = []) {
  if (!board || !Array.isArray(moves) || moves.length > board.jobs.length) return null;
  const guides = board.starts.map(start => ({ ...start,legs:[] }));
  let used = 0, slack = Infinity, missed = 0, tightest = null;
  for (const move of moves) {
    if (!Number.isInteger(move) || move < 0 || move >= board.jobs.length*2) return null;
    const guide = move%2, id = Math.floor(move/2);
    if (used & (1<<id)) return null;
    const current = guides[guide];
    const leg = { ...escort(board,guide,current,board.jobs[id]),guide,id };
    current.legs.push(leg);
    current.time = leg.time;
    current.at = leg.at;
    used |= 1<<id;
    if (leg.slack < slack) {
      slack = leg.slack;
      tightest = leg;
    }
    if (leg.slack < 0) missed++;
  }
  return { guides,used,slack,tightest,missed,complete:moves.length === board.jobs.length,
    finish:Math.max(...guides.map(g => g.time)),sum:guides[0].time+guides[1].time };
}

export function betterShift(a,b) {
  if (!a?.complete || a.missed) return false;
  if (!b?.complete || b.missed) return true;
  return a.slack > b.slack || (a.slack === b.slack &&
    (a.finish < b.finish || (a.finish === b.finish && a.sum < b.sum)));
}

// At a fixed minimum margin, keep the earliest finish for each set
// and platform. Waiting at a gate is always legal, and an earlier guide
// can therefore match every continuation of a slower guide.
function schedules(board,prefix,guide,margin,travel) {
  const start = prefix.guides[guide];
  const n = board.jobs.length;
  const layers = new Map([[0,new Map([[start.at,{ at:start.at,time:start.time,path:[] }]])]]);
  const finals = new Map();
  for (let mask = 0; mask < 1<<n; mask++) {
    const layer = layers.get(mask);
    if (!layer) continue;
    for (const here of layer.values()) {
      if (!finals.has(mask) || here.time < finals.get(mask).time) finals.set(mask,here);
      for (let i = 0; i < n; i++) {
        const bit = 1<<i;
        if ((mask|prefix.used) & bit) continue;
        const leg = travel(guide,here,i);
        if (leg.slack < margin) continue;
        const next = mask|bit;
        if (!layers.has(next)) layers.set(next,new Map());
        const bucket = layers.get(next);
        if ((bucket.get(leg.at)?.time ?? Infinity) <= leg.time) continue;
        bucket.set(leg.at,{ at:leg.at,time:leg.time,path:[...here.path,2*i+guide] });
      }
    }
  }
  return finals;
}

export function shiftPlanner(board) {
  const cache = new Map();
  function travel(g,position,id) {
    const key = [g,position.at,position.time,id].join('/');
    if (!cache.has(key)) cache.set(key,escort(board,g,position,board.jobs[id]));
    return cache.get(key);
  }
  function complete(moves = []) {
    const prefix = followShift(board,moves);
    if (!prefix || prefix.missed) return null;
    if (prefix.complete) return { moves:moves.slice(),state:prefix };
    const remaining = ((1<<board.jobs.length)-1)^prefix.used;
    function join(margin) {
      const left = schedules(board,prefix,0,margin,travel);
      const right = schedules(board,prefix,1,margin,travel);
      let best = null;
      for (const [part,a] of left) {
        const b = right.get(remaining^part);
        if (!b) continue;
        const finish = Math.max(a.time,b.time), sum = a.time+b.time;
        if (best && (best.finish < finish || (best.finish === finish && best.sum <= sum))) continue;
        best = { finish,sum,path:[...a.path,...b.path] };
      }
      return best;
    }
    let lo = 0, hi = Math.min(prefix.slack,...board.jobs.map(j => j.due-j.ready)), best = null;
    while (lo <= hi) {
      const mid = (lo+hi)>>1;
      const pair = join(mid);
      if (pair) {
        best = pair;
        lo = mid+1;
      } else hi = mid-1;
    }
    if (!best) return null;
    // Interleave independent queues for a chronological suggestion.
    const final = followShift(board,moves.concat(best.path));
    const next = final.guides.flatMap((g,i) => g.legs.slice(prefix.guides[i].legs.length))
      .sort((a,b) => a.meet-b.meet || a.guide-b.guide)
      .map(leg => 2*leg.id+leg.guide);
    const order = moves.concat(next);
    return { moves:order,state:followShift(board,order) };
  }
  return {
    complete,
    repair(moves) {
      if (!followShift(board,moves)) return null;
      // Feasibility is monotone in the number of decisions retained.
      let low = 0, high = moves.length, answer = null;
      while (low <= high) {
        const keep = (low+high)>>1;
        const plan = complete(moves.slice(0,keep));
        if (plan) {
          answer = { keep,next:plan.moves[keep] ?? null,plan };
          low = keep+1;
        } else high = keep-1;
      }
      return answer;
    },
  };
}

export function shiftBook(board,start = []) {
  if (!followShift(board,start)) return null;
  let actions = start.slice(), cursor = actions.length;
  let hints = 0, version = 0;
  const planner = shiftPlanner(board);
  const moves = () => actions.slice(0,cursor);
  function seek(token,to) {
    if (token !== version || !Number.isInteger(to) || to < 0 || to > actions.length || to === cursor) return false;
    cursor = to;
    version++;
    return true;
  }
  return {
    view() {
      const path = moves();
      return { moves:path,state:followShift(board,path),hints,version,redo:actions.length-cursor };
    },
    seek,
    append(token,move) {
      if (version !== token) return false;
      const next = moves().concat([move]);
      if (!followShift(board,next)) return false;
      actions = next;
      cursor++;
      version++;
      return true;
    },
    hint(token) {
      if (token !== version) return null;
      const tip = planner.repair(moves());
      hints++;
      version++;
      return tip;
    },
  };
}

import { escort } from './platform-hall.js';

// A roster such as 02.3 sends passenger 0 then 2 to guide one,
// passenger 3 to guide two and passenger 1 to a waiting contact.
// The empty queue on either side of the dot is intentional.
export function roster(text) {
  if (typeof text !== 'string' || !/^[0-3]{0,4}\.[0-3]{0,4}$/.test(text)) return null;
  const groups = text.split('.').map(part => [...part].map(Number));
  const check = groups.flat().sort().join('');
  if (check !== '0123' && check !== '023') return null;
  return { groups,help:check === '023' };
}

function permutations(pool,prefix = '') {
  if (!pool.length) return Array.from({length:prefix.length+1},(_,i) => prefix.slice(0,i)+'.'+prefix.slice(i));
  return pool.flatMap(id => permutations(pool.filter(k => k !== id),prefix+id));
}

const ordinary = permutations([0,1,2,3]);
const withContact = permutations([0,2,3]);

export function rosters(canCall) {
  return canCall ? ordinary.concat(withContact) : ordinary.slice();
}

export function dispatcher(board,delay) {
  const jobs = board.jobs.map((job,id) => id ? job : { ...job,ready:job.ready+delay });
  const cache = new Map();
  function serve(g,id,here) {
    const key = [g,id,here.time,here.at].join('/');
    if (!cache.has(key)) {
      const leg = escort(board,g,here,jobs[id]);
      cache.set(key,{ ...leg,guide:g,id,hold:Math.max(0,-leg.slack) });
    }
    return cache.get(key);
  }
  return function run(text) {
    const parsed = roster(text);
    if (!parsed) return null;
    const { groups,help } = parsed;
    const legs = [];
    for (const [g,queue] of groups.entries()) {
      let here = board.starts[g];
      for (const id of queue) {
        const leg = serve(g,id,here);
        legs[id] = leg;
        here = leg;
      }
    }
    if (help) legs[1] = serve(2,1,{ at:jobs[1].from,time:0 });
    const hold = legs.reduce((sum,leg) => sum+leg.hold,0);
    const late = legs.filter(leg => leg.hold > 0).length;
    const carry = legs[0].hold;
    return { text,delay,help,hold,late,carry,legs };
  };
}

export function nightDispatch(board,delay,text) {
  if (!board || !Number.isSafeInteger(delay) || delay < 0 || delay > 256) return null;
  return dispatcher(board,delay)(text);
}

export function rankNight(a,b) {
  return a.hold-b.hold || a.late-b.late || a.carry-b.carry || Number(a.help)-Number(b.help);
}

// For a fixed outgoing delay and use of the contact, all later
// decisions see the same state. Retain the cheapest local outcome.
export function alternatives(board,delay,canCall) {
  const run = dispatcher(board,delay);
  const rows = new Map();
  for (const text of rosters(canCall)) {
    const plan = run(text);
    const key = plan.carry*2+Number(plan.help);
    if (!rows.has(key) || rankNight(plan,rows.get(key)) < 0) rows.set(key,plan);
  }
  // An earlier passenger can wait, so a slower, costlier plan using
  // the same resource can never help. Do not compare different uses
  // of the contact: a later station may need it more.
  const plans = [...rows.values()].sort(rankNight);
  return plans.filter(p => !plans.some(q => q !== p && q.help === p.help &&
    q.carry < p.carry && (q.hold < p.hold || (q.hold === p.hold && q.late <= p.late))));
}

function total(legs) {
  return { legs,hold:legs.reduce((sum,r) => sum+r.hold,0),late:legs.reduce((sum,r) => sum+r.late,0),
    carry:legs.at(-1)?.carry ?? 0,help:legs.some(r => r.help) };
}

export function replayNight(trip,orders) {
  if (!trip || !Array.isArray(orders) || orders.length > trip.boards.length) return null;
  const legs = [];
  let delay = trip.delay, available = true;
  for (const [i,text] of orders.entries()) {
    const row = nightDispatch(trip.boards[i],delay,text);
    if (!row || (row.help && !available)) return null;
    if (row.help) available = false;
    delay = row.carry;
    legs.push(row);
  }
  return { ...total(legs),delay,available,done:orders.length === trip.boards.length };
}

export function nightPlanner(trip) {
  const answers = new Map(), menus = new Map();
  function list(stage,delay,available) {
    const key = [stage,delay,available].join('/');
    if (!menus.has(key)) menus.set(key,alternatives(trip.boards[stage],delay,available));
    return menus.get(key);
  }
  function optimal(stage,delay,available) {
    if (stage === trip.boards.length) return total([]);
    const key = [stage,delay,available].join('/');
    if (!answers.has(key)) {
      let best;
      for (const plan of list(stage,delay,available)) {
        const tail = optimal(stage+1,plan.carry,available && !plan.help);
        const result = total([plan,...tail.legs]);
        if (!best || rankNight(result,best) < 0) best = result;
      }
      answers.set(key,best);
    }
    return answers.get(key);
  }
  function inspect(orders) {
    const state = replayNight(trip,orders);
    if (!state) return null;
    if (state.done) return { state,choices:[],best:state };
    const { delay,available } = state;
    const choices = list(orders.length,delay,available);
    const suffix = optimal(orders.length,delay,available);
    return { state,choices,best:total([...state.legs,...suffix.legs]) };
  }
  function review(orders) {
    const state = replayNight(trip,orders);
    if (!state?.done) return null;
    return state.legs.map((actual,i) => {
      const before = inspect(orders.slice(0,i));
      const after = inspect(orders.slice(0,i+1));
      return { actual,offer:before.best.legs[i],before:before.best,after:after.best,
        excess:after.best.hold-before.best.hold };
    });
  }
  return { inspect,review };
}

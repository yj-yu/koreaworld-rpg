import { company, orderOf, companySeed, validIds } from './company.js';

// A prop change takes the stagehands two minutes. A cast vacating the
// entrance needed by the following act adds one minute to the reset.
// Stage right and left are from the actors' side, facing the audience.
export function runningTimes(sequence) {
  let current = 0;
  return sequence.map((id,i) => {
    const act = company[id];
    const last = i > 0 ? company[sequence[i-1]] : null;
    const prop = last && last.prop !== act.prop ? 2 : 0;
    const wing = last && last.wing === act.wing ? 1 : 0;
    const start = current + prop + wing;
    current = start + act.minutes;
    return {id, prop, wing, start, end:current};
  });
}

function schedules(ids, first, last, level) {
  const options = [];
  function add(path) {
    if (path.length === ids.length) {
      const reps = runningTimes(path);
      const finish = reps.at(-1).end;
      options.push({path, finish});
      return;
    }
    for (const id of ids) {
      if (path.includes(id)) continue;
      if (level > 1 && id === last && !path.includes(first)) continue;
      add([...path,id]);
    }
  }
  add([]);
  return options;
}

export function cueSheet(ids, seed, level) {
  const order = orderOf(ids, companySeed(seed,ids) ^ 0x217d9);
  const [first, last] = order;
  const rows = schedules(ids,first,last,level);
  const deadline = Math.min(...rows.map(row => row.finish));
  const fastest = rows.filter(row => row.finish === deadline).map(row => row.path);
  return {deadline, fastest, order, first, last, linked:level > 1};
}

export function inspectCues(plan, ids) {
  if (!validIds(ids) || ids.some(id => !plan.order.includes(id))) return null;
  const reps = runningTimes(ids);
  const clock = reps.at(-1)?.end || 0;
  const badOrder = plan.linked && ids.includes(plan.last) &&
    (!ids.includes(plan.first) || ids.indexOf(plan.last) < ids.indexOf(plan.first));
  const candidates = plan.fastest.filter(path => ids.every((id,i) => id === path[i]));
  const complete = ids.length === plan.order.length;
  return {reps, clock, complete, badOrder, possible:candidates.length > 0,
    clear:complete && clock <= plan.deadline && !badOrder};
}

// Preserve a maximal viable prefix, even when the user needs to undo
// several decisions to recover from a costly opening move.
export function cueHint(plan, ids) {
  const status = inspectCues(plan,ids);
  if (!status || status.clear) return null;
  if (!status.possible) return {id:ids.at(-1), undo:true};
  const path = plan.fastest.find(path => ids.every((id,i) => id === path[i]));
  return {id:path[ids.length], undo:false};
}

// Small finite horizon. Keep team selection and the assignment of the two
// simultaneous visitors separate. A volunteer can only handle one visitor.
export function begin() {
  return { turn:0, counts:[0,0,0,0,0], previous:0, twice:0 };
}

export function unavailable(schedule, state, member) {
  const worker = schedule.crew[member];
  if (worker.away.includes(state.turn)) return 'away';
  if (state.counts[member] >= worker.capacity) return 'limit';
  if ((1 << member) & state.twice) return 'break';
  return null;
}

function evaluate(schedule, call, workers) {
  const matched = workers.map((n,i)=>schedule.crew[n].skills.includes(call.tasks[i].skill));
  return { workers, matched, count:matched.filter(Boolean).length };
}

export function team(schedule,state,a,b) {
  const call = schedule.calls[state.turn];
  if (!call || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b <= a ||
      b >= schedule.crew.length || unavailable(schedule,state,a) || unavailable(schedule,state,b)) return null;
  const direct = evaluate(schedule,call,[a,b]);
  const swapped = evaluate(schedule,call,[b,a]);
  const pairing = swapped.count > direct.count ? swapped : direct;
  const mask = (1 << a) | (1 << b);
  const carry = !!(mask & state.previous);
  const counts = [...state.counts];
  counts[a]++;
  counts[b]++;
  const next = {
    turn:state.turn+1, counts, previous:mask, twice:mask & state.previous,
  };
  const points = pairing.count * 2 + Number(call.repeat && carry);
  return { a, b, ...pairing, carry, next, points };
}

export const target = call => 4 + Number(call.repeat);

// The counts and previous two team masks are all that can affect the
// remaining duty periods. No local names or visitor records enter this key.
function signature(state) {
  return [state.turn,state.previous,state.twice,...state.counts].join('/');
}

export function planner(schedule) {
  const memo = new Map();
  function solve(state) {
    if (state.turn === schedule.calls.length) return { best:0, choices:[] };
    const key = signature(state);
    if (memo.has(key)) return memo.get(key);
    const choices = [];
    let best = -Infinity;
    for (let a=0; a<schedule.crew.length; a++) {
      for (let b=a+1; b<schedule.crew.length; b++) {
        const option = team(schedule,state,a,b);
        if (!option) continue;
        const later = solve(option.next).best;
        if (!Number.isFinite(later)) continue;
        const value = option.points + later;
        choices.push({ ...option, value });
        best = Math.max(best,value);
      }
    }
    const result = { best, choices };
    memo.set(key,result);
    return result;
  }

  function inspect(plan) {
    let state = begin();
    const log = [];
    let score = 0;
    if (!Array.isArray(plan) || plan.length > schedule.calls.length) return null;
    for (const pair of plan) {
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      const options = solve(state);
      const step = options.choices.find(c=>c.a === pair[0] && c.b === pair[1]);
      if (!step) return null;
      log.push({ step, lost:options.best-step.value });
      score += step.points;
      state = step.next;
    }
    const { choices, best } = solve(state);
    return {
      state, log, score, choices, best,
      done:state.turn === schedule.calls.length,
      maximum:solve(begin()).best,
    };
  }
  return { inspect };
}

export function scorecard(results) {
  let score = 0, maximum = 0, visits = 0, carries = 0, delayed = 0;
  for (const { game, report } of results) {
    score += report.score;
    maximum += report.maximum;
    for (const [i, { step }] of report.log.entries()) {
      visits += step.count;
      delayed += 2 - step.count;
      if (game.calls[i].repeat && step.carry) carries++;
    }
  }
  return {
    score, maximum, visits, carries, delayed,
    percent:maximum > 0 ? Math.round(100*score/maximum) : 0,
  };
}

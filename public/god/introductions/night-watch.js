import { dispatcher,rosters,roster } from './night-plan.js';

// A single inbound delay is revealed after the guides have agreed
// on their queues. Only the through traveller's outgoing hold follows
// them to the next interchange. All times are game ticks.
export function disruptions(board) {
  return [
    { rider:0,ticks:3 },
    { rider:1,ticks:5 },
    { rider:board.edition%2 ? 3 : 2,ticks:6 },
  ];
}

export function delayedBoard(board,incident) {
  const problem = disruptions(board)[incident];
  if (!problem || !Number.isInteger(incident)) return null;
  const jobs = board.jobs.map((job,id) => id === problem.rider ? { ...job,ready:job.ready+problem.ticks } : job);
  return { ...board,jobs };
}

// Minimize the largest total hold against an opponent who sees the
// confirmed queues. If two decisions guarantee the same cap, prefer
// the lower total across all equally weighted incident sequences,
// assuming the same rule again at every later decision.
export function watchRank(a,b) {
  return a.cap-b.cap || a.total-b.total || Number(a.help)-Number(b.help) ||
    (a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
}

export function watchPlanner(trip) {
  const calendars = trip.boards.map(board => disruptions(board).map((_,i) => delayedBoard(board,i)));
  const memo = new Map();
  const empty = { cap:0,total:0,count:1 };
  const options = [rosters(false),rosters(true)];
  function* evaluate(stage,delay,available,full) {
    if (stage === calendars.length) return empty;
    const key = [stage,delay,available].join('/');
    if (!full && memo.has(key)) return memo.get(key);
    yield key;
    const branches = calendars[stage].map(board => dispatcher(board,delay));
    const records = [];
    let best = null;
    for (const [number,text] of options[Number(available)].entries()) {
      if (number && number%24 === 0) yield key;
      const help = !text.includes('1');
      let cap = -1, total = 0, count = 0, worst = 0;
      const outcomes = [];
      for (const [i,run] of branches.entries()) {
        const result = run(text);
        const tail = yield* evaluate(stage+1,result.carry,available && !help,false);
        const cost = result.hold+tail.cap;
        if (cost > cap) {
          cap = cost;
          worst = i;
        }
        total += result.hold*tail.count+tail.total;
        count += tail.count;
        if (full) outcomes.push({ hold:result.hold,carry:result.carry,cost,next:tail.text ?? null });
      }
      const item = { cap,total,count,text,help,worst };
      if (full) records.push({ ...item,outcomes });
      if (!best || watchRank(item,best) < 0) best = item;
    }
    memo.set(key,best);
    if (full) return records.sort(watchRank);
    return best;
  }
  function rank(...args) {
    const iterator = evaluate(...args);
    let step = iterator.next();
    while (!step.done) step = iterator.next();
    return step.value;
  }
  async function prepare(active,pause = () => new Promise(resolve => setTimeout(resolve,0))) {
    const iterator = evaluate(0,trip.delay,true,false);
    let start = performance.now(), chunks = 0;
    while (active()) {
      const step = iterator.next();
      if (step.done) return true;
      if (++chunks >= 24 || performance.now()-start >= 7) {
        await pause();
        start = performance.now();
        chunks = 0;
      }
    }
    iterator.return();
    return false;
  }
  const initial = () => ({ stage:0,delay:trip.delay,available:true });
  function menu(position) {
    const { stage,delay,available } = position;
    return rank(stage,delay,available,true);
  }
  function advance(position,card,incident) {
    const outcome = card.outcomes[incident];
    return { stage:position.stage+1,delay:outcome.carry,available:position.available && !card.help };
  }
  // A human opponent may choose any of the three responses. For a
  // computer match recalculate the maximizing response at every turn.
  function replay(moves,paired) {
    if (typeof paired !== 'boolean' || !Array.isArray(moves) || moves.length > calendars.length) return null;
    let position = initial();
    const history = [];
    let hold = 0, missed = 0, spared = 0;
    for (const move of moves) {
      if (!Array.isArray(move) || move.length !== 2) return null;
      const [text,incident] = move;
      const placement = roster(text);
      if (!placement || (placement.help && !position.available) ||
          !Number.isInteger(incident) || incident < 0 || incident >= calendars[position.stage].length) return null;
      const records = menu(position);
      const card = records.find(row => row.text === text);
      if (!card || (!paired && card.worst !== incident)) return null;
      const outcome = card.outcomes[incident];
      const loss = card.cap-records[0].cap;
      const mercy = card.cap-outcome.cost;
      history.push({ ...position,card,incident,best:records[0],loss,mercy });
      hold += outcome.hold;
      missed += loss;
      spared += mercy;
      position = advance(position,card,incident);
    }
    return { ...position,history,hold,missed,spared,done:position.stage === calendars.length };
  }
  return {
    replay,prepare,
    choices(moves,paired) {
      const state = replay(moves,paired);
      return !state || state.done ? [] : menu(state);
    },
    optimum() { return { ...rank(0,trip.delay,true,false) }; },
  };
}

// Give players a small set of distinct starting points. All 144
// rosters remain reachable from the editor. The recommendations use
// only the immediate outcome of each possible delay.
export function watchOffers(choices) {
  const offers = new Map();
  for (const help of [false,true]) {
    const pool = choices.filter(c => c.help === help);
    for (const [i,first] of (pool[0]?.outcomes ?? []).entries()) {
      let best = pool[0], low = first;
      for (const entry of pool) {
        const row = entry.outcomes[i];
        if (row.hold < low.hold || (row.hold === low.hold && (row.carry < low.carry ||
            (row.carry === low.carry && entry.text < best.text)))) {
          best = entry;
          low = row;
        }
      }
      if (!offers.has(best.text)) offers.set(best.text,{ text:best.text,help,incidents:[] });
      offers.get(best.text).incidents.push(i);
    }
  }
  return [...offers.values()];
}

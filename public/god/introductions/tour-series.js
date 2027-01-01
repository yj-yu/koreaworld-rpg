import { encores } from './tour-booking.js';
import { routePlanner, stops } from './tour-circuit.js';
import { dates } from './tour-dates.js';

function contract(title, base, slots, required, allowed, cushion, budget, limit) {
  return { title, base, slots, required, allowed, cushion, budget, limit };
}

export const series = [
  contract(['첫 녹음 여행', 'First recording trip'], 'gwangju', 2, [2], [0, 2, 5, 6], 10, 200000, 350),
  contract(['호수에서 만나요', 'Meet by the lake'], 'jeonju', 3, [1], [0, 1, 2, 3, 4, 9], 15, 400000, 720),
  contract(['진도행 마이크', 'Microphone to Jindo'], 'mokpo', 3, [7], [0, 2, 5, 7, 10, 11], 5, 360000, 380),
  contract(['서울의 커튼콜', 'Seoul curtain call'], 'east', 3, [9], [0, 1, 3, 4, 8, 9], 30, 580000, 850),
  contract(['항구와 숲 사이', 'Harbour to forest'], 'suncheon', 4, [8, 6], [0, 2, 5, 6, 8, 10, 11], 20, 655000, 450),
  contract(['두 섬의 합주', 'Two islands'], 'haenam', 4, [10, 7], [0, 2, 5, 6, 7, 8, 10, 11], 5, 808000, 650),
  contract(['전주와 유성의 약속', 'Jeonju and Yuseong'], 'daejeon', 5, [3, 4], [0, 1, 2, 3, 4, 5, 8, 9, 11], 15, 899000, 1100),
  contract(['여섯 밤의 방송', 'Six nights on air'], 'central', 6, [9, 11], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 10, 975000, 840),
  contract(['열두 무대 전곡집', 'All twelve stages'], 'gwangju', 12, [], dates.map((_, i) => i), 0, 2335000, 1710),
];

export function seriesDesk(network, index) {
  const job = series[index];
  const planner = routePlanner(network, job);
  let order = [];
  const history = [], future = [];
  function set(next) {
    if (!Array.isArray(next) || next.length > job.slots || next.some(i => !job.allowed.includes(i)) ||
        new Set(next).size !== next.length || next.join() === order.join()) return false;
    history.push(order);
    if (history.length > 40) history.shift();
    future.length = 0;
    order = next.slice();
    return true;
  }
  function move(pos, change) {
    const target = pos + change;
    if (!Number.isInteger(pos) || ![1, -1].includes(change) || !(pos in order) || !(target in order)) return false;
    const next = order.slice();
    [next[pos], next[target]] = [next[target], next[pos]];
    return set(next);
  }
  function revert(source, to) {
    if (!source.length) return false;
    to.push(order);
    order = source.pop();
    return true;
  }
  return {
    index, job, set, move,
    get order() { return order.slice(); },
    get canUndo() { return !!history.length; },
    get canRedo() { return !!future.length; },
    add: i => set([...order, i]),
    drop: pos => set(order.filter((_, i) => pos !== i)),
    undo: () => revert(history, future),
    redo: () => revert(future, history),
    inspect: () => planner.inspect(order),
    suggest: (reset, live, progress) => planner.suggest(reset ? [] : order, live, progress),
  };
}

// The selected Pareto point is identified by its ordered venues, total
// fare and equipment minutes. Rebuild all coach IDs before accepting taps.
export const seriesLimit = 12000;
export function concertRun(db, index, plan) {
  const job = series[index];
  if (!job || !plan || plan.rows.length !== job.slots + 1 || plan.rows.at(-1).team ||
      plan.cost > job.budget || plan.minutes > job.limit) return null;
  const shows = [];
  function record(taps) {
    const day = plan.rows[shows.length];
    if (!day?.team) return false;
    const gig = encores(db, day.index, day.team.ids, taps);
    if (!gig || gig.group.margin < job.cushion) return false;
    shows.push(gig);
    return true;
  }
  return {
    plan, index, record,
    get shows() { return shows.slice(); },
    get day() { return plan.rows[shows.length]; },
    get complete() { return shows.length === job.slots; },
    get total() {
      return shows.reduce((sum, gig) => ({
        points: sum.points + gig.stats.points,
        listeners: sum.listeners + gig.stats.listeners,
        perfect: sum.perfect + Number(gig.stats.points === 32),
      }), { points: 0, listeners: 0, perfect: 0 });
    },
    get code() {
      return 'SET1' + JSON.stringify([db.sample, db.hash, index, stops(plan), plan.cost, plan.minutes, shows.map(s => s.taps)]);
    },
  };
}

export function readSeries(db, network, input) {
  if (typeof input !== 'string' || input.length > seriesLimit) return null;
  const code = input.trim();
  if (!code.startsWith('SET1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(data) || data.length !== 7) return null;
  const [sample, hash, index, order, cost, minutes, taps] = data;
  const job = series[index];
  if (sample !== db.sample || hash !== db.hash || !Number.isInteger(index) || !job ||
      !Array.isArray(order) || order.length !== job.slots || order.some(i => !job.allowed.includes(i)) ||
      new Set(order).size !== job.slots || !Array.isArray(taps) || taps.length > job.slots) return null;
  const result = routePlanner(network, job).solve(order);
  const plan = result.feasible.find(p => p.cost === cost && p.minutes === minutes);
  const run = concertRun(db, index, plan);
  if (!run || !taps.every(t => run.record(t)) || run.code !== code) return null;
  return run;
}

export function compareSeries(a, b) {
  if (!a.complete || !b.complete || a.index !== b.index) return null;
  const x = a.total, y = b.total;
  return y.points - x.points || y.perfect - x.perfect || y.listeners - x.listeners ||
    a.plan.cost - b.plan.cost || a.plan.minutes - b.plan.minutes;
}

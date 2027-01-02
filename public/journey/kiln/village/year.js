import { settle } from '../trade/round.js';

export const months = 12, shifts = 3;
export const projects = {
  roof: { cost: 3, wood: 1, name: ['처마', 'Eaves'], benefit: ['비에도 달이 끝나면 건조', 'Dry at month end even in rain'] },
  well: { cost: 3, wood: 1, name: ['두레우물', 'Shared well'], benefit: ['매달 물 1 보충', 'Refill 1 water monthly'] },
  flue: { cost: 4, wood: 2, name: ['축열 굴뚝', 'Heat store'], benefit: ['소성마다 장작 1 절약', 'Save 1 wood on every firing'] },
  hall: { cost: 5, wood: 2, name: ['공동 작업장', 'Shared shed'], benefit: ['한 번에 4개 빚기, 소성 한도 6개', 'Shape 4 per batch and fire up to 6'] },
};
export const resources = {
  clay: ['찰흙', 'Clay'], water: ['물', 'Water'], wood: ['장작', 'Wood'], coins: ['엽전', 'Coins'],
};
export const kinds = [0, 1, 2];
export const actions = [
  'clay', 'water', 'wood', 'market', 'dry', 'deliver',
  ...kinds.map(i => 'shape' + i), ...kinds.map(i => 'fire' + i), ...kinds.map(i => 'sell' + i),
  ...Object.keys(projects), 'rest',
];
const empty = () => [0, 0, 0];
export const total = values => values.reduce((a, b) => a + b, 0);

export function initial(plan) {
  return {
    ...plan.village.start, month: 0, shift: 0,
    wet: empty(), dry: empty(), finished: empty(), built: [],
    receipts: [], trades: [], fired: 0, sold: 0, woodSaved: 0, rested: 0,
  };
}

export function outstanding(state) {
  return Array.from({ length: Math.min(4, Math.floor(state.month / 3) + 1) }, (_, i) => i)
    .filter(i => !state.receipts.some(r => r.season === i));
}

function kilnLoad(state, priority) {
  let space = state.built.includes('hall') ? 6 : 4;
  const load = empty();
  for (const i of kinds) {
    const slot = (i + priority) % 3;
    load[slot] = Math.min(space, state.dry[slot]);
    space -= load[slot];
  }
  return load;
}

function fits(state, request) {
  return request.every((count, i) => state.finished[i] >= count);
}

function dryBatch(state) {
  state.dry = state.dry.map((n, i) => n + state.wet[i]);
  state.wet = empty();
}

// Every action is quoted on a copy. UI previews, undo, saved replays,
// recommendations and the actual turn all take this exact path.
export function quote(plan, state, action) {
  if (typeof action !== 'string' || state.month >= months) return { reason: 'closed' };
  const trip = action.startsWith('trip-') && settle(plan, state, action);
  if (!trip && !actions.includes(action)) return { reason: 'closed' };
  const sky = plan.weather[state.month];
  const next = { ...state };
  const slot = Number(action.at(-1));
  const report = { next, action };
  const has = key => state.built.includes(key);
  if (trip) {
    Object.assign(next, trip.next);
    report.trade = trip.receipt;
  } else if (action === 'clay') next.clay += 4;
  else if (action === 'water') next.water += sky === 'rain' ? 5 : 3;
  else if (action === 'wood') next.wood += sky === 'snow' ? 2 : 4;
  else if (action === 'market') {
    if (next.coins < 2) return { reason: 'coins' };
    next.coins -= 2;
    next.clay += 2;
    next.wood += 2;
    next.water++;
  } else if (action.startsWith('shape')) {
    if (next.clay < 2) return { reason: 'clay' };
    if (next.water < 1) return { reason: 'water' };
    next.clay -= 2;
    next.water--;
    next.wet = state.wet.slice();
    next.wet[slot] += has('hall') ? 4 : 3;
  } else if (action === 'dry') {
    if (!total(next.wet)) return { reason: 'wet' };
    if (!next.wood) return { reason: 'wood' };
    next.wood--;
    dryBatch(next);
  } else if (action.startsWith('fire')) {
    if (!state.dry[slot]) return { reason: 'dry' };
    const cost = 2 + Number(sky === 'wind') - Number(has('flue'));
    if (next.wood < cost) return { reason: 'wood' };
    next.wood -= cost;
    if (has('flue')) next.woodSaved++;
    const load = kilnLoad(state, slot);
    next.dry = state.dry.map((n, i) => n - load[i]);
    next.finished = state.finished.map((n, i) => n + load[i]);
    next.fired += total(load);
    report.load = load;
  } else if (action.startsWith('sell')) {
    if (!state.finished[slot]) return { reason: 'finished' };
    next.finished = state.finished.slice();
    next.finished[slot]--;
    next.coins += 2 + Number((state.month + plan.offset) % 3 === slot);
    next.sold++;
  } else if (action === 'deliver') {
    const pending = outstanding(state);
    if (!pending.length) return { reason: 'sent' };
    const season = pending.find(i => fits(state, plan.requests[i]));
    if (season === undefined) return { reason: 'short' };
    next.finished = state.finished.map((n, i) => n - plan.requests[season][i]);
    const timely = state.month < 3 * (season + 1);
    const coins = timely ? 4 : 2;
    next.coins += coins;
    report.delivery = { season, month: state.month, timely, coins };
    next.receipts = state.receipts.concat(report.delivery);
  } else if (action === 'rest') {
    next.rested++;
    next.coins++;
  } else {
    const project = projects[action];
    if (has(action)) return { reason: 'built' };
    if (next.coins < project.cost) return { reason: 'coins' };
    if (next.wood < project.wood) return { reason: 'wood' };
    next.coins -= project.cost;
    next.wood -= project.wood;
    next.built = state.built.concat(action);
  }
  if (++next.shift === shifts) {
    next.month++;
    next.shift = 0;
    report.dried = (sky !== 'rain' || has('roof') || action === 'roof') ? total(next.wet) : 0;
    if (report.dried) dryBatch(next);
    if (next.month < months && next.built.includes('well')) next.water++;
  }
  return report;
}

export function replay(plan, moves) {
  if (!Array.isArray(moves) || moves.length > months * shifts) return null;
  const frames = [initial(plan)], reports = [];
  for (const action of moves) {
    const result = quote(plan, frames.at(-1), action);
    if (!result.next) return null;
    reports.push(result);
    frames.push(result.next);
  }
  return { state: frames.at(-1), frames, reports };
}

// A late order can still be rescued. All four orders, on-time delivery
// and the village's chosen building are separate ribbons.
export function ribbons(plan, state) {
  const complete = state.receipts.length === 4;
  const timely = complete && state.receipts.every(r => r.timely);
  const project = state.built.includes(plan.village.project);
  const mastered = timely && project && state.built.length === 4;
  return { complete, timely, project, mastered };
}

export function compareYears(plan, a, b) {
  function rank(year) {
    const s = replay(plan, year).state;
    const awards = ribbons(plan, s);
    return [s.receipts.length, s.receipts.filter(r => r.timely).length,
      Number(awards.project), s.built.length, s.coins, -s.rested];
  }
  const left = rank(a), right = rank(b);
  for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return left[i] - right[i];
  return 0;
}

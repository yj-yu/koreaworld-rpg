// Two simultaneous decisions per turn. Preview, execution, undo, saved games
// and the end-of-run journal all use the same transition.
import { crops, weather, calendar } from './seasons.js';

export const capacity = 6;
export const full = 6;
export const actions = {
  wait:{ name:'그대로 두기' },
  water:{ name:'물 주기', water:1 },
  empty:{ name:'물 빼기' },
  catch:{ name:'벌레 잡기', event:'insects' },
  screen:{ name:'바람 막기', event:'wind' },
  wrap:{ name:'보온하기', event:'cold' },
  drain:{ name:'물길 내기', kit:1 },
  cover:{ name:'밭에 덮개 씌우기', kit:1 },
  pole:{ name:'지주 세우기', kit:1 },
  mulch:{ name:'흙 덮기', kit:1 },
};

export function available(bed, crop, event) {
  return Object.keys(actions).filter(key => {
    const action = actions[key];
    if (action.kit && bed.gear.includes(key)) return false;
    if (key === 'wrap') return ['cold','frost'].includes(event) && !bed.gear.includes('cover');
    if (action.event && event !== action.event) return false;
    if (key === 'screen') return crops[crop].tall && !bed.gear.includes('pole');
    if (key === 'catch') return !bed.gear.includes('cover');
    if (key === 'water') return bed.moisture < 4;
    if (key === 'empty') return bed.moisture > 0;
    return true;
  });
}

export function start(route, z) {
  return {
    route, days:calendar(route, z), turn:0,
    water:route.supply, kit:route.kit,
    beds:[0,1].map(() => ({ moisture:3, remaining:full, gear:[] })),
    history:[], produce:[],
  };
}

function visit(bed, crop, event, choice) {
  const plant = crops[crop];
  const gear = actions[choice].kit ? [...bed.gear, choice] : bed.gear;
  let moisture = bed.moisture;
  if (choice === 'water') moisture = Math.min(4, moisture + 2);
  if (choice === 'empty') moisture = Math.max(0, moisture - 2);
  let change = weather[event].water;
  if (event === 'dry') {
    if (plant.hardy) change++;
    if (gear.includes('mulch')) change++;
  }
  moisture += change;
  if (gear.includes('drain')) moisture = Math.min(3, moisture);
  const losses = [];
  function lose(reason, severity) {
    const count = Math.min(severity, remaining);
    if (count > 0) losses.push({ reason, count });
    remaining -= count;
  }
  let remaining = bed.remaining;
  if (moisture < 1) lose('물 부족', 1);
  if (moisture > 4) lose('물 고임', plant.root ? 2 : 1);
  if (event === 'insects' && choice !== 'catch' && !gear.includes('cover')) {
    lose('벌레 피해', plant.tender ? 2 : 1);
  }
  if (event === 'wind' && plant.tall && choice !== 'screen' && !gear.includes('pole')) {
    lose('쓰러짐', 2);
  }
  if ((event === 'cold' || event === 'frost') && choice !== 'wrap' && !gear.includes('cover')) {
    lose('냉해', 1);
  }
  return {
    bed:{ gear, moisture:Math.max(0, Math.min(4, moisture)), remaining },
    losses,
  };
}

export function preview(state, choices) {
  const day = state.days[state.turn];
  if (!day || !Array.isArray(choices) || choices.length !== 2) return null;
  let { water, kit } = state;
  for (const i of [0,1]) {
    const key = choices[i];
    if (!available(state.beds[i], day.crops[i], day.event).includes(key)) return null;
    water -= actions[key].water || 0;
    kit -= actions[key].kit || 0;
  }
  if (water < 0) return { error:'물통에 물이 부족해요.' };
  if (kit < 0) return { error:'남은 자재가 부족해요.' };
  const refill = day.event === 'downpour' ? 2 : day.event === 'drizzle' ? 1 : 0;
  const results = state.beds.map((bed, i) => visit(bed, day.crops[i], day.event, choices[i]));
  return {
    water:Math.min(capacity, water + refill), kit,
    beds:results.map(r => r.bed),
    losses:results.map(r => r.losses),
  };
}

export function advance(state, choices) {
  const result = preview(state, choices);
  if (!result || result.error) return null;
  const { beds, water, kit } = result;
  const day = state.days[state.turn];
  const history = state.history.concat({ choices:[...choices], ...result });
  const produce = day.harvest ? state.produce.concat(
    beds.map((bed, i) => ({ crop:day.crops[i], count:bed.remaining }))
  ) : state.produce;
  const replant = day.harvest && state.turn + 1 < state.days.length;
  return {
    ...state, turn:state.turn + 1, history, water, kit, produce,
    beds:replant ? beds.map(b => ({ ...b, remaining:full })) : beds,
  };
}

export function replay(route, z, moves) {
  if (!Array.isArray(moves)) return null;
  let state = start(route, z);
  if (moves.length > state.days.length) return null;
  for (const pair of moves) {
    state = advance(state, pair);
    if (!state) return null;
  }
  return state;
}

export function report(state) {
  const { route, produce, water, kit } = state;
  const counts = produce.map(p => p.count);
  const total = counts.reduce((a,b) => a + b, 0);
  const values = {
    total, each:counts.length ? Math.min(...counts) : 0,
    perfect:counts.filter(c => c === full).length,
    reserve:water, spare:kit,
  };
  const criteria = Object.entries(route.goal).map(([key, need]) => ({
    key, need, have:values[key], met:values[key] >= need,
  }));
  const done = state.days.length === state.turn;
  const won = done && criteria.every(g => g.met);
  // Pack a bounded lexicographic record, bundles first, then leftover
  // materials, then water. A failed order never beats a completed order.
  const rank = won ? total * 100 + kit * 10 + water : 0;
  return { criteria, total, done, won, rank };
}

import { schedule, LATE, WEEKEND, WORK } from '../../npc/population-clock.js';
import { season, shift } from './products.js';

// Sample one production team leader and one load clerk using the NPC clock.
// No census lookup, resident creation or background timer. The code encodes
// a representative worker, not the identity of a specific resident.
function workPeriods(site, farm, day) {
  let seed = 0;
  for (const char of site) seed = (31 * seed + char.charCodeAt(0)) & 63;
  const code = farm ? (LATE << 8) | (2 << 6) | seed : (WEEKEND << 6) | seed;
  const date = new Date(day * 86400000);
  const annual = day - Date.UTC(date.getUTCFullYear(), 0, 1) / 86400000;
  const dow = date.getUTCDay();
  const periods = schedule(code, annual, dow === 0 || dow === 6, false, dow);
  const result = [];
  let start = 0;
  for (const [end, kind] of periods) {
    if (kind === WORK && end > start) result.push([start, end]);
    start = end;
  }
  return result;
}

const role = { field: '농장 작업반장', cattle: '축사 관리인', sea: '어촌 작업반장' };
const active = (periods, slot) => periods.some(([start, end]) => start <= slot && slot < end);

export function crew(region, product, env) {
  const { day, month, hour, minute = 0 } = env;
  const slot = hour * 4 + Math.floor(minute / 15);
  const field = product.sector === 'field';
  const fresh = season(product, month) > 0;
  const work = shift(product, month, hour);
  const clerk = workPeriods(region + '/shipping', false, day);
  // The shared clock models farmers and handling staff. A dedicated seafood
  // or livestock rotation covers the jobs that do not follow a field day.
  const periods = !fresh ? workPeriods(region + '/warehouse', false, day)
    : field ? workPeriods(region, true, day)
    : product.sector === 'sea' ? [[16, 40], [52, 64]] : [[20, 40], [52, 72]];
  const leadOn = active(periods, slot);
  const loading = active(clerk, slot);
  return {
    role: fresh ? role[product.sector] : '저장고 관리인',
    periods, clerk, leadOn, loading,
    task: leadOn ? work.task : '근무 종료 또는 휴식',
    limit: loading ? work.limit : Math.min(work.limit, leadOn ? 4 : 2),
    harvest: !!(fresh && field && leadOn && hour !== 12),
  };
}

function time(slot) {
  return Math.floor(slot / 4) + ':' + String(slot % 4 * 15).padStart(2, '0');
}

export function hours(periods, rest) {
  return periods.map(([a, b]) => time(a) + '~' + time(b)).join(', ') || rest;
}

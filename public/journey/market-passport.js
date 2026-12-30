// Calendar stamps are independent of the stall, trading and weekly reward systems.
import { TOAST_R } from './market-core.js';
import { STALLS } from './market-directory-core.js';

export const REACH = 180;
export const VISIT = 1, MARKET_DAY = 2;

// Do not offer another game inside an existing stall notification radius.
// Estimated legacy pins can be a few km from the official address, so keep a
// wider gap when the two markets also share a five-day cycle.
function overlapsStall(row, market) {
  const gap = market.ds.includes(row.digit) ? 5000 : TOAST_R + REACH;
  const dx = row.x - market.x, dz = row.z - market.z;
  return Math.abs(dx) <= gap && dx * dx + dz * dz <= gap * gap;
}

// Identically named markets exist in different counties. The source district
// and township stay in the key, independent of translation, projection and sort.
export function passportKeys(rows, markets) {
  const keys = new Map();
  const candidates = [];
  for (const row of rows) {
    if (row.flags & STALLS || markets.some(m => overlapsStall(row, m))) continue;
    candidates.push(row);
  }
  // Co-located, same-cycle listings (e.g. Jindong) offer just one stamp.
  // Sweep west to east, breaking exact coordinate ties by the source name.
  candidates.sort((a, b) => a.x - b.x || a.z - b.z || a.name.localeCompare(b.name, 'ko'));
  for (const [i, row] of candidates.entries()) {
    let duplicate = false;
    for (let k = i - 1; k >= 0 && row.x - candidates[k].x <= 2 * REACH; k--) {
      const other = candidates[k];
      if (other.digit === row.digit && keys.has(other) &&
          Math.hypot(other.x - row.x, other.z - row.z) <= 2 * REACH) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) keys.set(row, row.place + '/' + row.name);
  }
  return keys;
}

export function stampLevel(saved, id) {
  const level = saved?.marketPassport?.[id];
  return level === MARKET_DAY || level === VISIT ? level : 0;
}

export function canPlay(row, game) {
  const st = game?.st;
  if (!st?.pos || (st.mode !== 'walk' && st.mode !== 'run')) return false;
  if (!(Math.hypot(st.pos.x - row.x, st.pos.z - row.z) <= REACH)) return false;
  try {
    const traffic = typeof game.traffic === 'function' ? game.traffic() : game.traffic;
    return !traffic?.riding;
  } catch { return false; }
}

// Tomorrow or later. Adding five to today's date would be wrong for the
// 29th, 30th or 31st, so use the same civil days as the directory.
export function calendarQuiz(row, calendar) {
  const { dates, midnight } = calendar;
  const next = dates.findIndex((d, i) => i > 0 && d.digit === row.digit);
  const today = dates[0];
  const answer = dates[next].label;
  const offset = (Math.floor(midnight / 864e5) + row.digit + row.name.length) % 3;
  // A short February can put the answer eight days away.
  const first = Math.min(dates.length - 3, Math.max(1, next - offset));
  return {
    today: today.label, midnight, answer,
    choices: dates.slice(first, first + 3).map(d => d.label),
    level: today.digit === row.digit ? MARKET_DAY : VISIT,
  };
}

import { gameNow } from '../../lib/game-day.js';
// SEMAS days use the last KST date digit, resetting each month.
const DAY = 86400000;
const OFFSET = 9 * 3600000;

function koreanDay(ms) {
  if (!Number.isFinite(ms)) return NaN;
  const day = Math.floor((ms + OFFSET) / DAY);
  return Math.abs(day) <= 100000000 ? day : NaN;
}

export function dateString(day) {
  const date = new Date(day * DAY);
  return Number.isFinite(date.getTime()) ? date.toISOString().split('T')[0] : null;
}

function valid(day) {
  return Number.isInteger(day) && day >= 1 && day <= 5;
}

// One table per listing.
export function marketCalendar(now = gameNow()) {
  const start = koreanDay(now);
  if (!Number.isFinite(start)) return null;
  const days = [null, [], [], [], [], []];
  for (let i = 0; i < 16; i++) {
    const local = new Date((start + i) * DAY);
    const day = local.getUTCDate();
    if (!Number.isFinite(day)) return null;
    days[day % 5 || 5].push(i);
  }
  return { start, days };
}

export function serviceDate(first, now = gameNow()) {
  if (!valid(first)) return null;
  const calendar = marketCalendar(now);
  return calendar ? dateString(calendar.start + calendar.days[first][0]) : null;
}

// Regular dates only, without closures or transit times.
export function deliveryWindow(first, second, calendar) {
  if (!valid(first) || !valid(second) || !calendar) return null;
  const pickup = calendar.days[first][0];
  const delivery = calendar.days[second].find(n => n >= pickup);
  if (delivery === undefined) return null;
  return {
    pickup: dateString(calendar.start + pickup),
    delivery: dateString(calendar.start + delivery),
    wait: pickup,
    elapsed: delivery - pickup,
  };
}

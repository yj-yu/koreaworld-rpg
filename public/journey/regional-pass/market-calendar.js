import { gameNow } from '../../lib/game-day.js';
// The two dates in a SEMAS pair refer to the last decimal digit of a Korean civil day.
// Months restart at 1. Adding five days to a timestamp would drift in February.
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

// Calculate all five cycles together once per listing, independently of market count.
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

// These are the next regular market dates. They make no assumptions about closures,
// daily opening hours or how long a real delivery could take.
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

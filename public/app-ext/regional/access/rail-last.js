// Bongyang and rural interchange late-train recovery.
// Pure timetable logic: no DOM, no clock, and no persistent store dependencies.
// Times are service-day minutes; values >= 1440 are after midnight.
const DAY = 1440;
export const MIN_TRANSFER = 10;
export const MAX_TRANSFER = 120;
const WEEK = 7;

function validDay(day) {
  if (!Number.isInteger(day) || day < 0 || day >= WEEK) throw Error('잘못된 요일');
}
function validTrip(trip) {
  return Array.isArray(trip) && trip.length >= 6 && trip.length % 2 === 0;
}
function calls(trip) {
  if (!validTrip(trip)) throw Error('잘못된 열차 행');
  const out = [];
  for (let i = 4; i < trip.length; i += 2) out.push({ id: trip[i], at: trip[i + 1] });
  return out;
}
function runs(mask, day) {
  return Number.isInteger(mask) && mask >= 1 && mask <= 127 && !!(mask & (1 << day));
}
function nextDay(day, offset) {
  return (day + offset + WEEK) % WEEK;
}

/** Return direct services to a board destination, including the next service day. */
export function lateDepartures(page, day, to, after = -1, horizon = 2) {
  validDay(day);
  if (!page || page.v !== 1 || !Array.isArray(page.trips) ||
      !Array.isArray(page.places) || !Number.isInteger(to) ||
      to < 0 || to >= page.places.length) throw Error('잘못된 막차 목적지');
  if (!Number.isInteger(after) || after < -1 || after >= DAY * 2) throw Error('잘못된 현재 시각');
  if (!Number.isInteger(horizon) || horizon < 0 || horizon > 7) throw Error('잘못된 운행일 범위');
  const result = [];
  for (let offset = 0; offset <= horizon; offset++) {
    const serviceDay = nextDay(day, offset);
    for (const trip of page.trips) {
      if (!runs(trip[0], serviceDay)) continue;
      const stop = calls(trip).find(row => row.id === to);
      if (!stop) continue;
      const departure = trip[3] + offset * DAY;
      const arrival = stop.at + offset * DAY;
      if (departure <= after) continue;
      result.push({
        serviceDay, dayOffset: offset, mask: trip[0], type: trip[1], number: trip[2],
        departure, arrival, to, missed: false,
      });
    }
    if (result.some(row => row.dayOffset === offset) && offset > 0) break;
  }
  return result.sort((a, b) => a.departure - b.departure || a.number - b.number);
}

/** Mark the last boardable direct service and give a missed-train recovery. */
export function recoverMissed(page, day, to, missedAt, buffer = MIN_TRANSFER) {
  validDay(day);
  if (!Number.isFinite(missedAt) || missedAt < 0 || missedAt >= DAY * 2) throw Error('잘못된 놓친 시각');
  if (!Number.isInteger(buffer) || buffer < MIN_TRANSFER || buffer > MAX_TRANSFER) throw Error('잘못된 환승 여유');
  const all = lateDepartures(page, day, to, missedAt - 1, 2);
  if (!all.length) return Object.freeze({ missedAt, buffer, next: [], last: null, status: 'unserved' });
  const next = all.map(row => ({ ...row, missed: row.departure < missedAt + buffer }));
  const boardable = next.filter(row => !row.missed);
  const last = boardable.at(-1) || null;
  return Object.freeze({
    missedAt, buffer, next: boardable.slice(0, 4), last,
    status: last ? 'recovered' : 'unserved',
  });
}

/**
 * Compute the actual connection window. Platform movement is part of the
 * minimum, so a nominal 10-minute wait is unsafe when the game says the
 * platforms are farther apart. walkMinutes is intentionally bounded to
 * keep malformed saved rows from creating an unplayable delay.
 */
export function transferWindow(item, buffer = MIN_TRANSFER) {
  if (!item || !Number.isFinite(Number(item.arrive)) || !Number.isFinite(Number(item.change)) ||
      Number(item.change) < Number(item.arrive)) throw Error('잘못된 환승 시간');
  if (!Number.isInteger(buffer) || buffer < MIN_TRANSFER || buffer > MAX_TRANSFER) throw Error('잘못된 환승 여유');
  const walkMinutes = Number.isFinite(Number(item.walkMinutes))
    ? Math.max(0, Math.min(60, Math.trunc(Number(item.walkMinutes)))) : 0;
  const fromPlatform = typeof item.fromPlatform === 'string' ? item.fromPlatform.slice(0, 24) : '';
  const toPlatform = typeof item.toPlatform === 'string' ? item.toPlatform.slice(0, 24) : '';
  const wait = Number(item.change) - Number(item.arrive);
  const required = Math.max(buffer, walkMinutes + 2);
  return Object.freeze({
    wait, required, walkMinutes, fromPlatform, toPlatform,
    safe: wait >= required,
    late: wait < required,
    label: wait >= required
      ? '환승 여유 확보' + (walkMinutes ? ' · 승강장 이동 ' + walkMinutes + '분' : '')
      : '환승 여유 부족' + (walkMinutes ? ' · 승강장 이동 ' + walkMinutes + '분' : ''),
  });
}

/** Rank a set of transfer options by platform-aware safety and arrival time. */
export function rankLateTransfers(options, now = -1, buffer = MIN_TRANSFER) {
  if (!Array.isArray(options) || options.length > 256) throw Error('잘못된 환승 선택지');
  return options.map((item, index) => {
    const window = transferWindow(item, buffer);
    const safe = window.safe && (now < 0 || Number(item.change) > now);
    return { ...item, index, ...window, safe, late: !safe };
  }).sort((a, b) => Number(b.safe) - Number(a.safe) ||
    Number(a.change) - Number(b.change) || Number(a.arrive) - Number(b.arrive));
}

/** Stable JSON payload suitable for the existing itinerary/session save boundary. */
export function encodeLatePlan(plan) {
  if (!plan || !['recovered', 'unserved'].includes(plan.status) || !Array.isArray(plan.next)) {
    throw Error('잘못된 막차 일정');
  }
  return JSON.stringify({
    v: 2, status: plan.status, missedAt: plan.missedAt, buffer: plan.buffer,
    next: plan.next.slice(0, 4).map(row => ({
      serviceDay: row.serviceDay, dayOffset: row.dayOffset, type: row.type,
      number: row.number, departure: row.departure, arrival: row.arrival, to: row.to,
      fromPlatform: typeof row.fromPlatform === 'string' ? row.fromPlatform.slice(0, 24) : undefined,
      toPlatform: typeof row.toPlatform === 'string' ? row.toPlatform.slice(0, 24) : undefined,
      walkMinutes: Number.isFinite(Number(row.walkMinutes)) ? Math.max(0, Math.min(60, Math.trunc(Number(row.walkMinutes)))) : undefined,
    })),
  });
}
export function decodeLatePlan(value) {
  if (typeof value !== 'string' || value.length > 4096) throw Error('잘못된 저장 막차 일정');
  const plan = JSON.parse(value);
  if ((plan?.v !== 1 && plan?.v !== 2) || !['recovered', 'unserved'].includes(plan.status) ||
      !Number.isFinite(plan.missedAt) || !Number.isInteger(plan.buffer) ||
      !Array.isArray(plan.next) || plan.next.length > 4) throw Error('잘못된 저장 막차 일정');
  return Object.freeze({
    ...plan,
    next: plan.next.map(row => Object.freeze({ ...row })),
  });
}

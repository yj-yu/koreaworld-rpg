// KW08: deterministic recovery for rural transfer hubs and midnight-boundary trips.
// The normal planner remains authoritative; this module only asks it for additional
// service-day windows after a missed/ended connection and never mutates timetable data.
const DAY = 1440;
const WINDOWS = Object.freeze([0, 5, 15, 30]);
const TRANSFERS = Object.freeze([0, 1, 2, 4]);

export function clockLabel(minute) {
  if (!Number.isFinite(minute) || minute < 0) return '';
  const day = Math.floor(minute / DAY);
  const hour = Math.floor(minute % DAY / 60);
  const min = minute % 60;
  return (day ? '+'.repeat(Math.min(day, 2)) + ' ' : '') + String(hour).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}

function signature(journey) {
  return (journey?.legs || []).map(leg => [leg.type, leg.route, leg.from, leg.to, leg.depart, leg.arrive].join(':')).join('|');
}

function isUsable(journey, startMinute) {
  return journey?.status === 'ok' && Array.isArray(journey.legs) && journey.legs.length > 0 &&
    Number.isFinite(journey.arrive) && journey.arrive >= startMinute;
}

function label(startMinute, now) {
  const day = Math.floor(startMinute / DAY) - Math.floor(now / DAY);
  if (day <= 0) return '다음 가능한 연결';
  if (day === 1) return '다음 운행일 연결';
  return day + '일 뒤 연결';
}

/**
 * Query the existing planner at the current service minute, small wait offsets,
 * and the next service-day boundary. The returned candidates are immutable UI
 * data; selecting one simply installs its already validated journey.
 */
export async function recoverConnections(plan, { now, maxTransfers = 4, maxResults = 4 } = {}) {
  if (typeof plan !== 'function' || !Number.isFinite(now)) return [];
  const day = Math.floor(now / DAY);
  const nextDay = (day + 1) * DAY;
  const starts = [...WINDOWS.map(offset => now + offset), nextDay + 180, nextDay + 360];
  const seen = new Set(), found = [];
  for (const startMinute of starts) {
    for (const transfers of TRANSFERS) {
      if (transfers > maxTransfers) continue;
      let journey;
      try { journey = await plan(startMinute, { maxTransfers: transfers }); } catch { continue; }
      if (!isUsable(journey, startMinute)) continue;
      const key = signature(journey);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      found.push(Object.freeze({
        journey,
        startMinute,
        transfers,
        label: label(startMinute, now),
        clock: clockLabel(startMinute),
        arrival: clockLabel(journey.arrive),
        overnight: Math.floor(journey.arrive / DAY) > day
      }));
    }
  }
  found.sort((a, b) => a.startMinute - b.startMinute || a.transfers - b.transfers || a.journey.arrive - b.journey.arrive);
  return found.slice(0, Math.max(0, maxResults));
}

export function recoveryHint(candidate) {
  if (!candidate) return '';
  return [candidate.label, candidate.clock, candidate.overnight ? '자정 경계' : ''].filter(Boolean).join(' · ');
}

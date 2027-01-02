// Regional last-train recovery for the existing rail-links page format.
// Times are minutes from the service-day midnight. A +1 arrival stays on the
// same service record; a missed departure rolls to the next service day.
export const RECOVERY_KEY = 'koop:regional-rail-recovery:1';
const DAY = 1440;
const defaultStorage = () => globalThis.localStorage || globalThis.sessionStorage;
const stationSignature = page => Array.isArray(page?.from) ? page.from.slice(0, 3).join('|') : '';
const validDay = day => Number.isInteger(day) && day >= 0 && day < 7;
const maskHas = (trip, day) => validDay(day) && Number.isInteger(trip?.[0]) && !!(trip[0] & (1 << day));
const nextServiceDay = day => (day + 1) % 7;
const clock = minute => {
  const m = ((Math.round(minute) % DAY) + DAY) % DAY;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
const stopAt = (trip, id) => {
  for (let i = 4; i + 1 < trip.length; i += 2) if (trip[i] === id) return { index: i, arrival: trip[i + 1] };
  return null;
};
const tripDeparture = trip => trip[3];
const tripName = trip => String(trip[2]);

function candidates(page, day, destination, now) {
  const out = [];
  for (const trip of page.trips) {
    if (!maskHas(trip, day)) continue;
    const stop = stopAt(trip, destination);
    if (!stop || tripDeparture(trip) < now) continue;
    out.push({ trip, destination, departure: tripDeparture(trip), arrival: stop.arrival,
      via: (() => { const ids = []; for (let i = 4; i < stop.index; i += 2) ids.push(trip[i]); return ids; })(), day, rolled: false });
  }
  return out.sort((a, b) => a.departure - b.departure || Number(a.trip[2]) - Number(b.trip[2]));
}

function firstNextDay(page, day, destination, now) {
  const next = nextServiceDay(day);
  return candidates(page, next, destination, 0)
    .map(item => ({ ...item, departure: item.departure + DAY, arrival: item.arrival + DAY, day: next, rolled: true }))
    .filter(item => item.departure >= now);
}

/** Return a direct timetable choice, preserving +1 arrival and service-day masks. */
export function planRecovery(page, { day = 1, now = 21 * 60, destination, transferMinutes = 10 } = {}) {
  if (!page || page.v !== 1 || !Array.isArray(page.trips)) throw Error('Invalid rail page');
  if (!validDay(day) || !Number.isInteger(destination) || destination < 0 || !Number.isInteger(now) || now < 0 || now >= DAY * 2) throw Error('Invalid recovery input');
  const direct = candidates(page, day, destination, now);
  const primary = direct[0] || firstNextDay(page, day, destination, now)[0] || null;
  const alternatives = [];
  if (primary) alternatives.push({ key: primary.rolled ? 'next-service' : 'next-train', kind: primary.rolled ? 'overnight' : 'direct', ...primary });
  const tomorrow = firstNextDay(page, day, destination, now)[0] || null;
  if (tomorrow && (!primary || tomorrow.trip !== primary.trip || tomorrow.day !== primary.day)) {
    alternatives.push({ key: 'tomorrow-first', kind: 'tomorrow', ...tomorrow });
  }
  if (primary) {
    // Expose real intermediate stops as selectable via points, never synthetic stations.
    const via = [];
    for (let i = 4; i < stopAt(primary.trip, destination).index; i += 2) {
      const id = primary.trip[i], arrival = primary.trip[i + 1];
      via.push({ id, arrival, name: page.places?.[id]?.[0] ?? String(id), key: 'via:' + id });
    }
    for (const stop of via) alternatives.push({
      key: stop.key, kind: 'via', via: stop.id, viaName: stop.name,
      departure: primary.departure, arrival: primary.arrival, trip: primary.trip,
      destination, day: primary.day, rolled: primary.rolled, transferMinutes
    });
  }
  return {
    day, now, destination, transferMinutes, from: stationSignature(page),
    missed: !direct.length,
    options: alternatives,
    selected: alternatives[0] || null,
    source: primary ? { departure: primary.departure, arrival: primary.arrival, clock: clock(primary.departure), trip: primary.trip[2] } : null
  };
}

export function formatRecovery(option) {
  if (!option) return '';
  const suffix = option.rolled ? ' (+1)' : '';
  if (option.kind === 'via') return '경유지 ' + option.viaName + ' / ' + clock(option.departure) + ' → ' + clock(option.arrival) + suffix;
  if (option.kind === 'tomorrow') return '다음 서비스일 첫 연결 / ' + clock(option.departure) + ' → ' + clock(option.arrival) + suffix;
  return (option.kind === 'overnight' ? '다음 서비스일 대체' : '다음 열차') + ' / ' + clock(option.departure) + ' → ' + clock(option.arrival) + suffix;
}

export function saveRecovery(plan, storage) {
  if (!plan?.selected || !Number.isInteger(plan.destination)) return false;
  try {
    const target = storage || defaultStorage();
    target.setItem(RECOVERY_KEY, JSON.stringify({
      version: 2, from: plan.from || '', day: plan.day, now: plan.now,
      destination: plan.destination, key: plan.selected.key,
      trip: plan.selected.trip?.[2] ?? null
    }));
    return true;
  } catch { return false; }
}

export function readRecovery(page, storage) {
  try {
    const target = storage || defaultStorage();
    const raw = target.getItem(RECOVERY_KEY);
    if (!raw || raw.length > 512) return null;
    const saved = JSON.parse(raw);
    if (saved.version !== 2 || typeof saved.from !== 'string' || saved.from !== stationSignature(page) ||
        !Number.isInteger(saved.day) || !validDay(saved.day) || !Number.isInteger(saved.now) ||
        saved.now < 0 || saved.now >= DAY * 2 || !Number.isInteger(saved.destination) ||
        typeof saved.key !== 'string') return null;
    if (!page?.trips?.some(trip => String(trip[2]) === String(saved.trip))) return null;
    return saved;
  } catch { return null; }
}

export function clearRecovery(storage) {
  try { (storage || defaultStorage()).removeItem(RECOVERY_KEY); return true; } catch { return false; }
}

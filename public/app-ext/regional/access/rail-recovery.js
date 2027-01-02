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

function futureServices(page, day, destination, now, limit = 7) {
  const out = [];
  for (let offset = 1; offset <= limit && out.length < 3; offset++) {
    const serviceDay = (day + offset) % 7;
    const shift = offset * DAY;
    for (const item of candidates(page, serviceDay, destination, 0)) {
      const rolled = { ...item, departure: item.departure + shift, arrival: item.arrival + shift,
        day: serviceDay, rolled: true, serviceDaysAhead: offset };
      if (rolled.departure >= now) out.push(rolled);
      if (out.length >= 3) break;
    }
  }
  return out.sort((a, b) => a.departure - b.departure || Number(a.trip[2]) - Number(b.trip[2]));
}

/** Return a direct timetable choice, preserving +1 arrival and service-day masks. */
export function planRecovery(page, { day = 1, now = 21 * 60, destination, transferMinutes = 10 } = {}) {
  if (!page || page.v !== 1 || !Array.isArray(page.trips)) throw Error('Invalid rail page');
  if (!validDay(day) || !Number.isInteger(destination) || destination < 0 ||
      !Number.isInteger(now) || now < 0 || now >= DAY * 7 ||
      !Number.isInteger(transferMinutes) || transferMinutes < 10 || transferMinutes > 120) {
    throw Error('Invalid recovery input');
  }
  const direct = candidates(page, day, destination, now);
  const future = futureServices(page, day, destination, now);
  const services = [...direct.slice(0, 3), ...future].sort((a, b) =>
    a.departure - b.departure || Number(a.trip[2]) - Number(b.trip[2]));
  const primary = services[0] || null;
  const alternatives = [];
  const seen = new Set();
  const add = option => {
    const key = option.key + '|' + String(option.trip?.[2]);
    if (!seen.has(key)) { seen.add(key); alternatives.push(option); }
  };
  for (const item of services) {
    add({
      key: item.rolled ? 'service:' + item.day + ':' + item.trip[2] : 'train:' + item.trip[2],
      kind: item.rolled ? 'overnight' : 'direct', ...item, transferMinutes
    });
    if (alternatives.length >= 6) break;
  }
  if (primary) {
    const stop = stopAt(primary.trip, destination);
    for (let i = 4; i < stop.index && alternatives.length < 10; i += 2) {
      const id = primary.trip[i], arrival = primary.trip[i + 1];
      add({
        key: 'via:' + id, kind: 'via', via: id,
        viaName: page.places?.[id]?.[0] ?? String(id),
        departure: primary.departure, arrival, trip: primary.trip,
        destination, day: primary.day, rolled: primary.rolled, transferMinutes
      });
    }
  }
  return {
    day, now, destination, transferMinutes, from: stationSignature(page),
    missed: !direct.length, options: alternatives,
    selected: alternatives[0] || null,
    source: primary ? { departure: primary.departure, arrival: primary.arrival,
      clock: clock(primary.departure), trip: primary.trip[2] } : null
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

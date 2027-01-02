// Regional rail late-service planner. This module is deliberately DOM-free so the same
// rules can drive the journey card, a phone-sized picker and save/reload tests.
// Times are minutes from the service-day midnight. A time >= 1440 belongs to
// the following clock date, which keeps 00:xx departures attached to the
// previous service day.

export const NIGHT_PLAN_KEY = 'koop:rail-night-plan:1';
export const DEFAULT_BUFFER = 8;
export const DEFAULT_ACCESS = 30;
export const SERVICE_DAY_CUTOFF = 4;

export const REGIONAL_LATE_SERVICES = Object.freeze({
  chungbuk: Object.freeze({ weekday: [340, 430, 570, 720, 900, 1080, 1200, 1320, 1410, 1448], weekend: [360, 510, 690, 870, 1050, 1230, 1380, 1442] }),
  taebaek: Object.freeze({ weekday: [360, 480, 660, 840, 1020, 1200, 1320, 1410], weekend: [390, 570, 750, 930, 1110, 1290, 1425] }),
  gyeongbu: Object.freeze({ weekday: [330, 390, 450, 540, 660, 780, 900, 1020, 1140, 1260, 1380, 1440], weekend: [360, 450, 570, 690, 810, 930, 1050, 1170, 1290, 1410, 1445] }),
  honam: Object.freeze({ weekday: [360, 480, 600, 720, 870, 1020, 1170, 1320, 1415], weekend: [390, 540, 690, 840, 990, 1140, 1290, 1410] }),
  'ktx-jungbunaeryuk': Object.freeze({ weekday: [390, 570, 750, 930, 1110, 1290, 1410], weekend: [420, 600, 780, 960, 1140, 1320, 1410] }),
});

const asNumber = n => Number.isFinite(Number(n)) ? Number(n) : null;
const routeLine = leg => leg?.line?.id || leg?.line?.key || leg?.line;
const stationName = value => typeof value === 'string' ? value : value?.name;
const daySet = day => day === 0 || day === 6 ? 'weekend' : 'weekday';

export function serviceDay(hour, weekday = new Date().getDay()) {
  const h = ((Number(hour) % 24) + 24) % 24;
  const previous = h < SERVICE_DAY_CUTOFF;
  const day = (Number(weekday) + (previous ? 6 : 0)) % 7;
  return { weekday: day, kind: daySet(day), previous, label: day === 0 || day === 6 ? '주말·공휴일' : '평일' };
}

export function clockMinutes(hour, minute = 0) {
  const h = asNumber(hour), m = asNumber(minute);
  if (h === null) return null;
  return h * 60 + (m ?? 0);
}

function wrapAfter(now, departure) {
  if (departure >= now) return { minute: departure, rollover: false };
  return { minute: departure + 1440, rollover: true };
}

function serviceTimes(line, kind, schedule = REGIONAL_LATE_SERVICES) {
  const row = schedule[routeLine({ line })] || schedule[line];
  if (!row) return [];
  return [...(row[kind] || row.weekday || [])].map(asNumber).filter(n => n !== null).sort((a, b) => a - b);
}

export function departureRows(leg, now, day, schedule = REGIONAL_LATE_SERVICES) {
  const line = routeLine(leg);
  const from = stationName(leg?.from), to = stationName(leg?.to);
  const duration = Math.max(1, Math.round(asNumber(leg?.seconds) ?? 0));
  const rows = serviceTimes(line, day.kind, schedule);
  return rows.map(base => {
    const picked = wrapAfter(now, base);
    return {
      id: line + ':' + from + ':' + to + ':' + base,
      line, from, to, departure: picked.minute, arrival: picked.minute + duration / 60,
      duration, rollover: picked.rollover || base >= 1440, serviceDay: day.weekday,
    };
  }).sort((a, b) => a.departure - b.departure);
}

function choose(rows, ready, buffer) {
  return rows.find(row => row.departure >= ready + buffer) || null;
}

function scheduleRoute(route, now, options) {
  const buffer = Math.max(0, asNumber(options.buffer) ?? DEFAULT_BUFFER);
  const access = Math.max(0, asNumber(options.access) ?? DEFAULT_ACCESS);
  const day = options.day || serviceDay(Math.floor(now / 60), options.weekday);
  const legs = [];
  let ready = now + access;
  let missed = null;
  for (let i = 0; i < (route?.legs?.length || 0); i++) {
    const leg = route.legs[i];
    const row = choose(departureRows(leg, now, day, options.schedule), ready, buffer);
    if (!row) { missed = { leg: i, station: stationName(leg.from), line: routeLine(leg) }; break; }
    legs.push(row);
    ready = row.arrival;
  }
  return { route, legs, ready, missed, buffer, access, day, now, schedule: options.schedule || REGIONAL_LATE_SERVICES };
}

export function planNightAlternatives(routes, nowMinutes, options = {}) {
  const now = Math.max(0, asNumber(nowMinutes) ?? 0);
  const all = (Array.isArray(routes) ? routes : [routes]).filter(Boolean)
    .map(route => scheduleRoute(route, now, options));
  const viable = all.filter(plan => !plan.missed);
  viable.sort((a, b) => a.ready - b.ready || a.legs.length - b.legs.length);
  const missed = all.filter(plan => plan.missed);
  return { now, day: options.day || serviceDay(Math.floor(now / 60), options.weekday), viable, missed, best: viable[0] || missed[0] || null };
}

export function missedTrain(plan) {
  if (!plan?.missed) return null;
  const leg = plan.route?.legs?.[plan.missed.leg];
  const next = departureRows(leg, plan.now ?? 0, plan.day, plan.schedule || REGIONAL_LATE_SERVICES)
    .find(row => row.departure >= (plan.now ?? 0) + (plan.access ?? DEFAULT_ACCESS));
  return { ...plan.missed, next: next || null, replacementRequired: !next };
}

export function saveNightPlan(plan, storage = globalThis.sessionStorage) {
  if (!plan?.best || plan.best.missed) return false;
  try {
    storage.setItem(NIGHT_PLAN_KEY, JSON.stringify({
      route: { start: stationName(plan.best.route.start), end: stationName(plan.best.route.end), fast: !!plan.best.route.fast },
      legs: plan.best.legs.map(row => ({ id: row.id, line: row.line, from: row.from, to: row.to, departure: row.departure, arrival: row.arrival })),
      serviceDay: plan.best.day.weekday, savedAt: Date.now(), buffer: plan.best.buffer,
    }));
    return true;
  } catch { return false; }
}

export function restoreNightPlan(storage = globalThis.sessionStorage, now = 0, maxAge = 36 * 60 * 60 * 1000) {
  try {
    const raw = storage.getItem(NIGHT_PLAN_KEY);
    if (!raw || raw.length > 8192) return null;
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.legs) || !saved.legs.length || !Number.isInteger(saved.serviceDay)) return null;
    if (Number.isFinite(saved.savedAt) && Date.now() - saved.savedAt > maxAge) return null;
    const current = saved.legs.find(row => row.departure >= now);
    return current ? { ...saved, next: current, stale: false } : { ...saved, next: null, stale: true };
  } catch { return null; }
}

export function clearNightPlan(storage = globalThis.sessionStorage) {
  try { storage.removeItem(NIGHT_PLAN_KEY); return true; } catch { return false; }
}

// Time-dependent regional/intercity transfer planning for provincial hubs.
// Keeps clock arithmetic, transfer slack, missed-train recovery and save/restore
// independent from the 3D station renderer so phone and walking views share it.

const DAY = 24 * 60;
const DEFAULTS = Object.freeze({
  weekday: { first: 5 * 60 + 30, last: 24 * 60 + 20, headway: 20 },
  weekend: { first: 5 * 60 + 30, last: 24 * 60 - 10, headway: 25 },
});
const clampInt = (n, fallback) => Number.isFinite(Number(n)) ? Math.round(Number(n)) : fallback;
const asId = value => typeof value === 'string' ? value : value?.id;
const asStops = service => (service.stops || []).map(asId).filter(Boolean);
const dayKind = weekend => weekend ? 'weekend' : 'weekday';

function minuteOfDay(value) {
  if (value instanceof Date) return value.getHours() * 60 + value.getMinutes() + value.getSeconds() / 60;
  if (typeof value === 'string') {
    const match = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) return Number(match[1]) * 60 + Number(match[2]) + Number(match[3] || 0) / 60;
  }
  return Number(value);
}

function absoluteMinute(value, fallback = 0) {
  if (value instanceof Date) {
    const start = new Date(value); start.setHours(0, 0, 0, 0);
    return (value - start) / 60000;
  }
  const n = minuteOfDay(value);
  return Number.isFinite(n) ? n : fallback;
}

// A clock string is normally a minute within the current operating day.
// When a journey already crossed midnight, a smaller HH:MM is the following
// day; without this normalization recovery could jump back before the train
// that was just missed.
function relativeMinute(value, reference = 0) {
  const minute = absoluteMinute(value, reference);
  if (typeof value === 'string' && /^\d{1,2}:/.test(value) &&
      reference >= DAY && minute < DAY && reference - minute > 6 * 60) {
    return minute + DAY;
  }
  return minute;
}

function normalize(service, index) {
  const stops = asStops(service);
  const policy = service.schedule || {};
  const weekday = { ...DEFAULTS.weekday, ...(policy.weekday || {}) };
  const weekend = { ...DEFAULTS.weekend, ...(policy.weekend || {}) };
  return {
    id: service.id || service.line || 'service-' + index,
    line: service.line || service.id || 'regional',
    stops,
    segmentMin: Math.max(1, clampInt(service.segmentMin, 4)),
    transferMin: Math.max(0, clampInt(service.transferMin, 6)),
    weekday: { first: clampInt(weekday.first, DEFAULTS.weekday.first), last: clampInt(weekday.last, DEFAULTS.weekday.last), headway: Math.max(1, clampInt(weekday.headway, DEFAULTS.weekday.headway)) },
    weekend: { first: clampInt(weekend.first, DEFAULTS.weekend.first), last: clampInt(weekend.last, DEFAULTS.weekend.last), headway: Math.max(1, clampInt(weekend.headway, DEFAULTS.weekend.headway)) },
  };
}

function nextDeparture(service, fromIndex, arrival, weekend, minimumTransfer) {
  const policy = service[dayKind(weekend)];
  const offset = fromIndex * service.segmentMin;
  const first = policy.first + offset;
  const last = policy.last + offset;
  const required = Math.max(arrival + minimumTransfer, first);
  const day = Math.floor(required / DAY);
  const local = required - day * DAY;
  let departure = first + Math.ceil(Math.max(0, local - first) / policy.headway) * policy.headway;
  if (departure > last) {
    // A service after midnight belongs to the next operating day. This keeps
    // 00:05 and 24:05 distinct instead of sorting them at the start of day.
    departure = first + DAY;
    if (departure < required) departure += Math.ceil((required - departure) / policy.headway) * policy.headway;
  }
  const absolute = day * DAY + departure;
  if (absolute < required || absolute > day * DAY + last + DAY) return null;
  return { departure: absolute, arrival: absolute + service.segmentMin };
}

function legsFrom(label) {
  const legs = [];
  for (let p = label; p?.parent; p = p.parent) {
    legs.unshift({
      from: p.parent.station,
      to: p.station,
      serviceId: p.service.id,
      line: p.service.line,
      departure: p.departure,
      arrival: p.arrival,
      waitMin: p.waitMin,
      transferMin: p.transferMin,
      dayOffset: Math.floor(p.departure / DAY),
    });
  }
  return legs;
}

function routeKey(label) {
  return [label.station, label.service?.id || 'walk', Math.round(label.arrival * 10) / 10].join('|');
}

export function createRegionalTransferPlanner({ services = [], stations = [], transferMin = 6 } = {}) {
  const normalized = services.map(normalize).filter(s => s.stops.length > 1);
  const stationMap = new Map(stations.map(s => [asId(s), s]));
  const outgoing = new Map();
  for (const service of normalized) {
    for (let i = 0; i < service.stops.length; i++) {
      const from = service.stops[i];
      for (const direction of [1, -1]) {
        const toIndex = i + direction;
        if (toIndex < 0 || toIndex >= service.stops.length) continue;
        const key = from + '\\u0000' + toIndex;
        const list = outgoing.get(key) || [];
        list.push({ service, fromIndex: i, to: service.stops[toIndex], direction });
        outgoing.set(key, list);
      }
    }
  }

  function plan(from, to, options = {}) {
    const origin = asId(from), destination = asId(to);
    if (!origin || !destination) return { status: 'invalid', legs: [], alternatives: [] };
    if (origin === destination) return { status: 'already-there', legs: [], arrival: absoluteMinute(options.departAt), alternatives: [] };
    const weekend = !!options.weekend;
    const start = absoluteMinute(options.departAt, 0);
    const minimum = Math.max(0, clampInt(options.transferMin, transferMin));
    const queue = [{ station: origin, arrival: start, service: null, parent: null, departure: start, waitMin: 0, transferMin: 0 }];
    const best = new Map([[origin, start]]);
    const labels = new Map([[routeKey(queue[0]), queue[0]]]);
    let destinationLabel;
    while (queue.length) {
      queue.sort((a, b) => a.arrival - b.arrival || (a.parent ? 1 : 0) - (b.parent ? 1 : 0));
      const current = queue.shift();
      if (current.station === destination) { destinationLabel = current; break; }
      const stopIndexes = normalized.flatMap(service => service.stops.map((id, index) => id === current.station ? { service, index } : null).filter(Boolean));
      for (const { service, index } of stopIndexes) {
        for (const direction of [1, -1]) {
          const nextIndex = index + direction;
          if (nextIndex < 0 || nextIndex >= service.stops.length) continue;
          const transfer = current.service && current.service.id !== service.id ? Math.max(minimum, service.transferMin) : 0;
          const next = nextDeparture(service, index, current.arrival, weekend, transfer);
          if (!next) continue;
          const nextStation = service.stops[nextIndex];
          const arrival = next.arrival;
          const old = best.get(nextStation);
          if (old != null && old <= arrival + 0.01) continue;
          const label = { station: nextStation, arrival, departure: next.departure, service, parent: current,
            waitMin: Math.max(0, next.departure - current.arrival), transferMin: transfer };
          best.set(nextStation, arrival);
          labels.set(routeKey(label), label);
          queue.push(label);
        }
      }
    }
    if (!destinationLabel) {
      return { status: 'unreachable', origin, destination, departAt: start, weekend, legs: [], alternatives: [] };
    }
    const legs = legsFrom(destinationLabel);
    const first = legs[0], last = legs.at(-1);
    const result = {
      status: 'planned', origin, destination, departAt: start, arrival: destinationLabel.arrival,
      weekend, crossesMidnight: destinationLabel.arrival >= DAY,
      transfers: Math.max(0, legs.length - 1), legs,
      missedConnection: legs.some((leg, i) => i && leg.departure < legs[i - 1].arrival + legs[i].transferMin),
      alternatives: [],
    };
    const alternativeLimit = Math.max(0, clampInt(options.alternativeLimit, 3));
    const firstService = first && normalized.find(s => s.id === first.serviceId);
    if (firstService) {
      const base = first.departure;
      const policy = firstService[dayKind(weekend)];
      for (let i = 1; i <= alternativeLimit; i++) {
        const shifted = base + i * policy.headway;
        if (shifted > policy.last + DAY) break;
        const retry = plan(origin, destination, { ...options, departAt: shifted, alternativeLimit: 0 });
        if (retry.status === 'planned' && retry.arrival > result.arrival) result.alternatives.push({
          departure: shifted, arrival: retry.arrival, waitMin: shifted - start, transfers: retry.transfers,
          crossesMidnight: retry.arrival >= DAY, legs: retry.legs,
        });
      }
    }
    return result;
  }

  function recover(planResult, now, options = {}) {
    if (!planResult || !planResult.origin || !planResult.destination) return { status: 'invalid', alternatives: [] };
    const current = relativeMinute(now, planResult.departAt);
    const recovered = plan(planResult.origin, planResult.destination, { ...options, departAt: current, alternativeLimit: options.alternativeLimit ?? 3 });
    return { ...recovered, recovered: true, missedAt: current, replacedArrival: planResult.arrival };
  }

  function saveJourney(state) {
    const payload = { version: 2, origin: asId(state?.origin), destination: asId(state?.destination),
      departAt: absoluteMinute(state?.departAt, 0), weekend: !!state?.weekend,
      transferMin: Math.max(0, clampInt(state?.transferMin, transferMin)),
      selected: state?.selected || null, missedAt: state?.missedAt ?? null };
    if (!payload.origin || !payload.destination) throw new TypeError('journey endpoints required');
    return JSON.stringify(payload);
  }

  function restoreJourney(serialized) {
    let payload;
    try { payload = typeof serialized === 'string' ? JSON.parse(serialized) : serialized; } catch { return null; }
    if (!payload || ![1, 2].includes(payload.version) || !payload.origin || !payload.destination) return null;
    const options = { departAt: payload.departAt, weekend: !!payload.weekend,
      transferMin: payload.transferMin, alternativeLimit: 3 };
    const selected = payload.selected;
    const planResult = selected?.status === 'planned' &&
      selected.origin === payload.origin && selected.destination === payload.destination &&
      Array.isArray(selected.legs) ? selected : plan(payload.origin, payload.destination, options);
    return { ...payload, plan: planResult };
  }

  function connections(from, options = {}) {
    const origin = asId(from), start = absoluteMinute(options.departAt, 0), weekend = !!options.weekend;
    return normalized.flatMap(service => service.stops.map((id, index) => id !== origin ? null : [1, -1].map(direction => {
      const i = index + direction, to = service.stops[i];
      if (to == null) return null;
      const next = nextDeparture(service, index, start, weekend, 0);
      return next && { from: origin, to, line: service.line, serviceId: service.id, departure: next.departure, arrival: next.arrival, dayOffset: Math.floor(next.departure / DAY) };
    }).filter(Boolean)).filter(Boolean)).flat();
  }

  function journeyStatus(result, now) {
    if (!result?.legs?.length) return result?.status === 'already-there' ? 'arrived' : result?.status || 'invalid';
    const at = relativeMinute(now, result.departAt);
    if (at >= result.arrival) return 'arrived';
    const missed = result.legs.find(leg => at > leg.departure && at < leg.arrival);
    if (missed) return 'on-board';
    const next = result.legs.find(leg => leg.departure >= at);
    return next ? (next.departure - at < (next.transferMin || transferMin) ? 'tight' : 'waiting') : 'missed';
  }

  function formatJourney(result, locale = 'ko') {
    if (!result?.legs?.length) return locale === 'en' ? 'No transfer required.' : '환승이 필요하지 않습니다.';
    const labels = result.legs.map((leg, i) => {
      const minute = ((leg.departure % DAY) + DAY) % DAY;
      const hh = String(Math.floor(minute / 60)).padStart(2, '0');
      const mm = String(Math.floor(minute % 60)).padStart(2, '0');
      const day = leg.dayOffset ? (locale === 'en' ? ' next day' : ' 익일') : '';
      return (i ? '→ ' : '') + leg.from + ' ' + hh + ':' + mm + day + ' ' + leg.line + '→' + leg.to;
    }).join(locale === 'en' ? ' | ' : ' · ');
    return locale === 'en' ? labels + ' (' + result.transfers + ' transfer' + (result.transfers === 1 ? '' : 's') + ')' :
      labels + ' (' + result.transfers + '회 환승)';
  }

  return {
    plan, recover, saveJourney, restoreJourney, connections, journeyStatus, formatJourney,
    station: id => stationMap.get(asId(id)),
    services: normalized,
  };
}

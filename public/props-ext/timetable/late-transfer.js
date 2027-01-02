// Late regional-transfer planner. Times are service-day minutes: after
// midnight, 00:xx remains 1440+xx until the 03:00 service-day boundary.
export const TRANSFER_STORE_KEY = 'koop.late-transfer.v1';
export const DEFAULT_TRANSFER_MIN = 8;
export const formatTransferMinute = value => { const m = ((Math.round(Number(value)) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

const finite = n => Number.isFinite(Number(n));
const minute = value => {
  if (finite(value)) return Number(value);
  const m = String(value ?? '').match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
const serviceMinute = (h, dayStart = 3) => {
  const m = minute(h);
  if (!Number.isFinite(m)) return NaN;
  return m < dayStart * 60 ? m + 1440 : m;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function normalizeLegs(legs = []) {
  return legs.map((leg, i) => {
    const departure = serviceMinute(leg.departure);
    let arrival = serviceMinute(leg.arrival);
    if (Number.isFinite(arrival) && Number.isFinite(departure) && arrival < departure) arrival += 1440;
    return {
      id: String(leg.id ?? `${leg.from ?? ''}-${leg.to ?? ''}-${i}`),
      from: String(leg.from ?? ''), to: String(leg.to ?? ''),
      departure, arrival, type: String(leg.type ?? '열차'),
      service: String(leg.service ?? leg.id ?? ''),
      weekdayMask: leg.weekdayMask == null ? 127 : Number(leg.weekdayMask),
    };
  }).filter(x => x.from && x.to && Number.isFinite(x.departure) && Number.isFinite(x.arrival) && x.arrival >= x.departure);
}

function active(leg, weekday) { return (leg.weekdayMask >> ((weekday + 7) % 7) & 1) === 1; }

export function findTransferOptions({ legs = [], from, to, now = 0, weekday = 0, minTransfer = DEFAULT_TRANSFER_MIN, limit = 4 } = {}) {
  const all = normalizeLegs(legs).filter(x => active(x, weekday));
  const start = serviceMinute(now);
  const direct = all.filter(x => x.from === from && x.to === to && x.departure >= start)
    .map(x => ({ legs: [x], departure: x.departure, arrival: x.arrival, wait: 0, missed: false }));
  const first = all.filter(x => x.from === from && x.departure >= start);
  const second = all.filter(x => x.to === to);
  const transfers = [];
  for (const a of first) for (const b of second) {
    if (a.to !== b.from || b.departure < a.arrival + minTransfer) continue;
    transfers.push({ legs: [a, b], departure: a.departure, arrival: b.arrival, wait: b.departure - a.arrival, missed: false });
  }
  return [...direct, ...transfers].sort((a, b) => a.arrival - b.arrival || a.departure - b.departure)
    .filter((x, i, rows) => i === rows.findIndex(y => y.legs.map(q => q.id).join('|') === x.legs.map(q => q.id).join('|')))
    .slice(0, limit);
}

export function createLateTransferPlanner({ storage = globalThis.localStorage, now = () => globalThis.__game?.hour ?? 12, dayStart = 3 } = {}) {
  const read = () => { try { return JSON.parse(storage?.getItem(TRANSFER_STORE_KEY) || 'null'); } catch { return null; } };
  const write = value => { try { storage?.setItem(TRANSFER_STORE_KEY, JSON.stringify(value)); } catch {} return value; };
  let saved = read();
  return {
    plan(input = {}) { return findTransferOptions({ ...input, now: input.now ?? serviceMinute(now(), dayStart) }); },
    choose(option, context = {}) {
      if (!option?.legs?.length) return null;
      const next = { version: 1, from: context.from ?? option.legs[0].from, to: context.to ?? option.legs.at(-1).to, chosenAt: Date.now(), option };
      if (!same(saved, next)) saved = write(next);
      return saved;
    },
    restore() { return saved; },
    clear() { saved = null; try { storage?.removeItem(TRANSFER_STORE_KEY); } catch {} return null; },
  };
}

import { SCENARIOS } from './scenarios.js';

// A discrete, fictional dispatch exercise, not a live timetable or transport model.
// Seconds are relative to the scenario's scheduled departure at stop zero.
export const HOLD_OPTIONS = Object.freeze([0, 15, 30]);
export const STORE_KEY = 'koop.bus-hold.v1';
const VERSION = 1;
const LIMIT = 9999;
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const knownKeys = (value, keys) => object(value) && Object.keys(value).every(key => keys.includes(key));
const ids = new Map(SCENARIOS.map(scenario => [scenario.id, scenario]));

function validScenario(s) {
  if (!s || typeof s.id !== 'string' || !integer(s.startMinute, 0, 1439) || !Array.isArray(s.stops) || s.stops.length !== 4 || !Array.isArray(s.groups) || !s.groups.length) return false;
  if (s.stops.some((stop, i) => !integer(stop.at, 0, 7200) || !integer(stop.recover, 0, 30) || (i ? stop.at <= s.stops[i - 1].at : stop.at !== 0 || stop.recover !== 0))) return false;
  if (new Set(s.groups.map(g => g.id)).size !== s.groups.length) return false;
  return s.groups.every(g => typeof g.id === 'string' && integer(g.count, 1, 20) && integer(g.from, -1, 2) && integer(g.to, Math.max(1, g.from + 1), 3) && integer(g.ready, -3600, 7200) && (g.from !== -1 || g.ready === -1) && integer(g.walk, 0, 1800) && (g.connection === null ? g.headway === 0 && g.ride === 0 : integer(g.connection, 0, 14400) && integer(g.headway, 1, 7200) && integer(g.ride, 0, 7200)) && (g.deadline === null || integer(g.deadline, 0, 21600)) && integer(g.busHeadway, 1, 7200));
}

export function validateScenarios() {
  return ids.size === SCENARIOS.length && SCENARIOS.every(validScenario);
}

function validHolds(holds, complete = false) {
  return Array.isArray(holds) && (complete ? holds.length === 3 : holds.length <= 3) && Array.from(holds).every(hold => HOLD_OPTIONS.includes(hold));
}

export function formatTime(scenario, sec) {
  if (!Number.isSafeInteger(sec)) return '';
  const t = ((scenario.startMinute * 60 + sec) % 86400 + 86400) % 86400;
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(n => String(n).padStart(2, '0')).join(':');
}

// The initial vehicle is already at the first stop. Any deliberate hold there
// is an extra wait. Thereafter layover/running-time slack can absorb only the
// previous departure delay, never create time before the published schedule.
// Boarding/alighting is instantaneous in this educational exercise. Arrivals
// at precisely the departure second catch the bus; transfers have the same
// inclusive boundary. The final stop has no holding decision.
export function evaluate(scenario, decisions = []) {
  if (!validScenario(scenario) || !validHolds(decisions)) throw new RangeError('Invalid dispatch scenario or decisions');
  const holds = [0, 1, 2].map(i => decisions[i] ?? 0);
  const status = new Map();
  for (const group of scenario.groups) if (group.from === -1) status.set(group.id, { boarded: true, depart: 0, firstBusWait: 0 });
  let delay = 0;
  const stops = scenario.stops.map((stop, i) => {
    const arrival = stop.at + Math.max(0, delay - stop.recover);
    const hold = holds[i] ?? 0;
    const departure = arrival + hold;
    delay = departure - stop.at;
    let boarded = 0, onboard = 0, alighted = 0;
    for (const g of scenario.groups) {
      if (g.to === i && status.get(g.id)?.boarded) alighted += g.count;
      if (g.from === i) {
        const caught = g.ready <= departure;
        // An equally spaced following service is a deliberate simplification.
        // A group arriving even later catches the first service they can reach.
        const trips = caught ? 0 : Math.max(1, Math.ceil((g.ready - stop.at) / g.busHeadway), Math.floor((departure - stop.at) / g.busHeadway) + 1);
        const depart = caught ? departure : stop.at + trips * g.busHeadway;
        status.set(g.id, { boarded: caught, depart, firstBusWait: Math.max(0, depart - g.ready) });
        if (caught) boarded += g.count;
      }
      if (g.from <= i && g.to > i && status.get(g.id)?.boarded) onboard += g.count;
    }
    return { arrival, departure, delay, hold, boarded, onboard, alighted };
  });

  const metrics = { missedBoard: 0, missedConnection: 0, latePeople: 0, passengerSeconds: 0, worstLate: 0, terminalDelay: stops.at(-1).delay };
  const groups = scenario.groups.map(g => {
    const ride = status.get(g.id);
    // A missed initial bus uses the same published running times on the next
    // exercise service, with no hypothetical holds added to that later bus.
    const busArrival = ride.boarded ? stops[g.to].arrival : ride.depart + scenario.stops[g.to].at - scenario.stops[g.from].at;
    const transferReady = busArrival + g.walk;
    let connectionWait = 0, missedConnection = false, arrival = transferReady, onwardDeparture = null;
    if (g.connection !== null) {
      missedConnection = transferReady > g.connection;
      const n = missedConnection ? Math.ceil((transferReady - g.connection) / g.headway) : 0;
      onwardDeparture = g.connection + n * g.headway;
      connectionWait = onwardDeparture - transferReady;
      arrival = onwardDeparture + g.ride;
    }
    const lateBy = g.deadline === null ? 0 : Math.max(0, arrival - g.deadline);
    const late = lateBy > 0;
    if (!ride.boarded) metrics.missedBoard += g.count;
    if (missedConnection) metrics.missedConnection += g.count;
    if (late) metrics.latePeople += g.count;
    metrics.worstLate = Math.max(metrics.worstLate, lateBy);
    metrics.passengerSeconds += g.count * (arrival - (g.from === -1 ? 0 : g.ready));
    return { id: g.id, boarded: ride.boarded, missedConnection, connectionWait, arrival, late, lateBy, firstBusWait: ride.firstBusWait, busArrival, transferReady, onwardDeparture };
  });
  return { holds, stops, groups, metrics };
}

export function compareWithBaseline(scenario, holds) {
  const baseline = evaluate(scenario);
  const actual = evaluate(scenario, holds);
  return {
    baseline, actual,
    groups: actual.groups.map((g, i) => ({ id: g.id, delta: g.arrival - baseline.groups[i].arrival })),
    delta: Object.fromEntries(Object.keys(actual.metrics).map(key => [key, actual.metrics[key] - baseline.metrics[key]])),
  };
}

// This ranking is just one disclosed training rubric, not a judgement of
// whether a particular rider is more important than another person.
const ranking = ['latePeople', 'missedConnection', 'missedBoard', 'passengerSeconds', 'terminalDelay', 'worstLate'];
export function comparePlans(a, b) {
  for (const key of ranking) {
    const diff = a.metrics[key] - b.metrics[key];
    if (diff) return diff;
  }
  return a.holds.reduce((sum, v) => sum + v, 0) - b.holds.reduce((sum, v) => sum + v, 0);
}

export function allPlans(scenario) {
  return HOLD_OPTIONS.flatMap(a => HOLD_OPTIONS.flatMap(b => HOLD_OPTIONS.map(c => evaluate(scenario, [a, b, c]))));
}

export function frontier(scenario) {
  const all = allPlans(scenario);
  // A plan is dominated only if another is no worse on all measures and
  // strictly better on at least one. Keep one deterministic representative of
  // identical outcomes, preferring less holding and then route order.
  const unique = new Map();
  for (const plan of all) {
    const key = JSON.stringify(plan.metrics);
    if (!unique.has(key) || comparePlans(plan, unique.get(key)) < 0) unique.set(key, plan);
  }
  const plans = [...unique.values()];
  return plans.filter(plan => !plans.some(other => other !== plan && Object.keys(plan.metrics).every(key => other.metrics[key] <= plan.metrics[key]) && Object.keys(plan.metrics).some(key => other.metrics[key] < plan.metrics[key]))).sort(comparePlans).map(({ holds, metrics }) => ({ holds, metrics }));
}

export function choicesFor(scenario, prefix) {
  if (!validHolds(prefix) || prefix.length === 3) return [];
  return HOLD_OPTIONS.map(hold => ({ hold, result: evaluate(scenario, [...prefix, hold]) }));
}

const empty = () => ({ v: VERSION, current: null, records: {} });
const copy = value => JSON.parse(JSON.stringify(value));

// Never accept unknown keys, a future version, unrecognised scenarios or
// forged records. Every recorded plan is replayable under this version.
export function readBook(raw) {
  if (raw === null) return empty();
  let value;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!knownKeys(value, ['v', 'current', 'records']) || value.v !== VERSION || !object(value.records) || !own(value, 'current')) return null;
  const out = empty();
  if (value.current !== null) {
    const c = value.current;
    if (!knownKeys(c, ['id', 'holds']) || !ids.has(c.id) || !validHolds(c.holds)) return null;
    out.current = { id: c.id, holds: [...c.holds] };
  }
  for (const [id, rec] of Object.entries(value.records)) {
    const scenario = ids.get(id);
    if (!scenario || !knownKeys(rec, ['best', 'last', 'attempts']) || !validHolds(rec.best, true) || !validHolds(rec.last, true) || !integer(rec.attempts, 1, LIMIT)) return null;
    if (comparePlans(evaluate(scenario, rec.best), evaluate(scenario, rec.last)) > 0) return null;
    out.records[id] = { best: [...rec.best], last: [...rec.last], attempts: rec.attempts };
  }
  if (out.current?.holds.length === 3) {
    const rec = out.records[out.current.id];
    if (!rec || JSON.stringify(rec.last) !== JSON.stringify(out.current.holds)) return null;
  }
  return out;
}

// The notebook is deliberately isolated from wallet, citizen, map, rewards
// and existing SWJ1 saves. Storage is best effort. Unknown/corrupt or foreign
// newer data is never overwritten, even after starting a new exercise.
export function createBook(storage) {
  if (storage === undefined) {
    try { storage = globalThis.localStorage; } catch { storage = null; }
  }
  let expected = null, state = empty(), status = 'temporary';
  if (storage) {
    try {
      expected = storage.getItem(STORE_KEY);
      const parsed = readBook(expected);
      if (parsed) { state = parsed; status = 'saved'; }
      else status = 'incompatible';
    } catch { /* Keep the session playable. */ }
  }
  function persist() {
    if (status !== 'saved') return;
    try {
      if (storage.getItem(STORE_KEY) !== expected) { status = 'changed'; return; }
      const next = JSON.stringify(state);
      storage.setItem(STORE_KEY, next);
      expected = next;
    } catch { status = 'temporary'; }
  }
  function restart(id) {
    if (!ids.has(id)) return false;
    state.current = { id, holds: [] };
    persist();
    return true;
  }
  return {
    snapshot() { return copy(state); },
    get status() { return status; },
    begin(id) {
      if (!ids.has(id)) return false;
      if (state.current?.id === id) return true;
      state.current = { id, holds: [...(state.records[id]?.last ?? [])] };
      persist();
      return true;
    },
    restart,
    choose(hold) {
      const current = state.current;
      if (!current || current.holds.length >= 3 || !HOLD_OPTIONS.includes(hold)) return false;
      current.holds.push(hold);
      if (current.holds.length === 3) {
        const scenario = ids.get(current.id);
        const prior = state.records[current.id];
        const plan = [...current.holds];
        const best = !prior || comparePlans(evaluate(scenario, plan), evaluate(scenario, prior.best)) < 0 ? plan : prior.best;
        state.records[current.id] = { best: [...best], last: plan, attempts: Math.min(LIMIT, (prior?.attempts ?? 0) + 1) };
      }
      persist();
      return true;
    },
    undo() {
      const current = state.current;
      if (!current || !current.holds.length || current.holds.length === 3) return false;
      current.holds.pop();
      persist();
      return true;
    },
  };
}

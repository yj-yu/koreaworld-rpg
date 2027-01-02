// A small, deterministic trip coordinator for island returns.
// Ferry physics and the regional bus renderer stay independent; this module
// owns the player-facing journey across those systems.
export const RETURN_STATUS = Object.freeze({
  IDLE: 'idle',
  SELECTING: 'selecting',
  BOARDING: 'boarding',
  SAILING: 'sailing',
  PORT_WALK: 'port-walk',
  BUS_WAIT: 'bus-wait',
  BUS_RIDE: 'bus-ride',
  COMPLETE: 'complete',
  INTERRUPTED: 'interrupted',
});

const DAY = 24 * 60;
const finite = n => Number.isFinite(Number(n));
const minute = n => ((Number(n) % DAY) + DAY) % DAY;
const nextMinute = (from, at) => {
  const f = Number(from), a = Number(at);
  if (!finite(f) || !finite(a)) return Infinity;
  return f + ((a - minute(f) + DAY) % DAY);
};
const copy = x => JSON.parse(JSON.stringify(x));

function departures(service, from, day) {
  const values = service?.departures?.[from] ?? service?.departures ?? [];
  return values.map(Number).filter(finite).map(t => ({ time: minute(t), day: Number(day) + Math.floor(Number(t) / DAY) }));
}

function normalizeRoute(route) {
  if (!route?.id || !route.from || !route.to) throw Error('return route requires id, from and to');
  const services = route.services?.length ? route.services : [route];
  return {
    id: String(route.id), from: String(route.from), to: String(route.to),
    sailMinutes: Math.max(1, Number(route.sailMinutes || route.duration || 1)),
    boardingMinutes: Math.max(0, Number(route.boardingMinutes ?? 10)),
    services: services.map((s, i) => ({
      id: String(s.id || `${route.id}-${i}`), from: s.from || route.from,
      to: s.to || route.to, departures: s.departures || route.departures || [],
      cancelled: !!s.cancelled, delayMinutes: Math.max(0, Number(s.delayMinutes || 0)),
      sailMinutes: Math.max(1, Number(s.sailMinutes || route.sailMinutes || route.duration || 1)),
    })),
    alternatives: [...(route.alternatives || [])].map(String),
  };
}

function connectionOptions(buses, stop, readyAt, walkMinutes, day, to) {
  const choices = (buses?.[stop] || []).filter(b => !b.cancelled && (!to || !b.to || b.to === to));
  const options = [];
  for (const bus of choices) {
    const times = (bus.departures || []).map(Number).filter(finite);
    for (const raw of times) {
      const at = nextMinute(readyAt + walkMinutes, raw);
      if (at === Infinity) continue;
      options.push({ busId: String(bus.id), stop, departure: minute(raw), day: day + Math.floor(at / DAY), at, rideMinutes: Math.max(1, Number(bus.rideMinutes || 1)), to: bus.to });
    }
  }
  return options.sort((a, b) => a.at - b.at || a.busId.localeCompare(b.busId));
}
function chooseBus(buses, stop, readyAt, walkMinutes, day, to) {
  return connectionOptions(buses, stop, readyAt, walkMinutes, day, to)[0] || null;
}

function makePlan({ route, service, departure, day, port, walkMinutes, buses, finalStop }) {
  const arrival = departure + service.sailMinutes + service.delayMinutes;
  const connections = connectionOptions(buses, port.busStop, arrival, walkMinutes, day, finalStop);
  const bus = connections[0] || null;
  return {
    routeId: route.id, serviceId: service.id, from: service.from, to: service.to,
    // departure/arrival are minutes on the selected day timeline; baseDay is the
    // calendar day used to turn that timeline into a saved day number.
    baseDay: day, day, departure, scheduledArrival: departure + service.sailMinutes,
    arrival, delayMinutes: service.delayMinutes, portId: port.id,
    busStop: port.busStop, walkMinutes, bus, connections, finalStop: finalStop || null,
    sameDay: !!bus && bus.day === day + Math.floor(arrival / DAY),
  };
}

/**
 * Selects a ferry plus the first usable connection from its arrival port.
 * The returned plan is pure data and is safe to put in a save file.
 */
export function planReturn({ routes = [], ports = {}, buses = {}, routeId, now = 0, day = 0, finalStop }) {
  const all = routes.map(normalizeRoute);
  const wanted = routeId ? all.filter(r => r.id === routeId) : all;
  const candidates = [];
  for (const route of wanted) for (const service of route.services) {
    if (service.cancelled) continue;
    const port = ports[service.to] || ports[route.to];
    if (!port?.busStop) continue;
    const walkMinutes = Math.max(0, Number(port.walkMinutes || 0));
    for (const d of departures(service, service.from, day)) {
      const departure = nextMinute(now, d.time);
      if (departure === Infinity || departure < now + service.boardingMinutes) continue;
      const departureDay = day + Math.floor(departure / DAY);
      const plan = makePlan({ route, service, departure, day, port, walkMinutes, buses: buses, finalStop });
      plan.departureDay = departureDay;
      // plan.arrival is already on the same absolute minute timeline as
      // departure. Do not add departureDay a second time after midnight.
      plan.arrivalDay = day + Math.floor(plan.arrival / DAY);
      plan.sameDay = !!plan.bus && plan.bus.day === plan.arrivalDay;
      candidates.push(plan);
    }
  }
  candidates.sort((a, b) => a.departure - b.departure || a.routeId.localeCompare(b.routeId));
  const usable = candidates.find(x => x.bus);
  if (usable) return { ...usable, reason: usable.departureDay > day ? 'next-day-ferry' : (usable.sameDay ? 'connected' : 'next-day-connection'), candidates };
  const ferryOnly = candidates[0];
  if (ferryOnly) return { ...ferryOnly, reason: 'port-arrival-no-connection', bus: null, candidates };
  return { reason: 'next-day-ferry', candidates: [] };
}

function labels(status, en) {
  const ko = { selecting: '귀환 항로 선택', boarding: '여객선 승선', sailing: '항해 중', 'port-walk': '항구 정류장으로 이동', 'bus-wait': '연계버스 대기', 'bus-ride': '연계버스 탑승', complete: '귀환 완료', interrupted: '여정 중단' };
  const english = { selecting: 'Choose return route', boarding: 'Boarding ferry', sailing: 'At sea', 'port-walk': 'Walking to port stop', 'bus-wait': 'Waiting for connecting bus', 'bus-ride': 'Riding connecting bus', complete: 'Return complete', interrupted: 'Journey interrupted' };
  return (en ? english : ko)[status] || status;
}

/** Stateful adapter used by the game UI and save/restore hooks. */
export function createIslandReturn(config = {}) {
  const routes = config.routes || [], ports = config.ports || {}, buses = config.buses || {};
  let state = { version: 1, status: RETURN_STATUS.IDLE, history: [], completed: [] };
  const emit = (event, extra = {}) => {
    state.history = [...state.history.slice(-31), { event, at: state.now ?? null }];
    state = { ...state, rewardGranted: false, ...extra };
    config.onChange?.(snapshot());
    return snapshot();
  };
  const snapshot = () => copy(state);
  const fail = message => { state.rewardGranted = false; config.onToast?.(message, true); return snapshot(); };
  const hydratePlan = plan => {
    if (!plan) return plan;
    const baseDay = plan.baseDay ?? plan.day ?? 0;
    const arrivalDay = plan.arrivalDay ?? (baseDay + Math.floor(Number(plan.arrival || 0) / DAY));
    const connections = plan.connections || connectionOptions(buses, plan.busStop, Number(plan.arrival || 0), Number(plan.walkMinutes || 0), baseDay, plan.finalStop);
    return { ...plan, baseDay, arrivalDay, connections, bus: plan.bus || connections[0] || null };
  };
  const routePlan = input => planReturn({ routes, ports, buses, ...input });

  function select(input) {
    const plan = routePlan(input);
    if (plan.reason === 'next-day-ferry' && !plan.candidates?.length) return fail('오늘 귀환선이 없습니다. 다음 날 첫 배를 안내합니다.');
    return emit('selected', { status: RETURN_STATUS.BOARDING, now: input.now, day: plan.baseDay ?? (input.day || 0), plan, interruptedFrom: null });
  }
  function depart(at = state.plan?.departure) {
    if (state.status !== RETURN_STATUS.BOARDING || !state.plan) return fail('승선할 귀환 여정이 없습니다.');
    if (Number(at) < state.plan.departure) return fail('아직 승선 시간이 아닙니다.');
    return emit('depart', { status: RETURN_STATUS.SAILING, now: at });
  }
  function arrive(at = state.plan?.arrival, delayMinutes = 0) {
    if (state.status !== RETURN_STATUS.SAILING || !state.plan) return fail('항해 중인 여정이 없습니다.');
    const p = { ...state.plan, arrival: Number(at), delayMinutes: Math.max(0, Number(delayMinutes || state.plan.delayMinutes || 0)) };
    const baseDay = state.plan.baseDay ?? state.day ?? 0;
    const arrivalDay = p.arrivalDay ?? state.plan.arrivalDay ?? (baseDay + Math.floor(Number(p.arrival) / DAY));
    const bus = chooseBus(buses, p.busStop, p.arrival, p.walkMinutes, baseDay, p.finalStop);
    p.arrivalDay = arrivalDay;
    p.sameDay = !!bus && bus.day === arrivalDay;
    p.bus = bus;
    p.connections = connectionOptions(buses, p.busStop, p.arrival, p.walkMinutes, baseDay, p.finalStop);
    return emit('arrive', { status: RETURN_STATUS.PORT_WALK, now: at, plan: p });
  }
  function reachStop(at = state.now) {
    if (state.status !== RETURN_STATUS.PORT_WALK || !state.plan) return fail('항구 보행 중인 여정이 없습니다.');
    const bus = state.plan.bus || chooseBus(buses, state.plan.busStop, at, 0, state.plan.baseDay ?? state.day ?? 0, state.plan.finalStop);
    if (!bus) return emit('no-connection', { status: RETURN_STATUS.INTERRUPTED, now: at, reason: 'missed-last-bus' });
    if (bus.day > (state.plan.arrivalDay ?? (state.day || 0))) return emit('next-day-connection', { status: RETURN_STATUS.INTERRUPTED, now: at, reason: 'next-day-connection', plan: { ...state.plan, bus } });
    return emit('reach-stop', { status: RETURN_STATUS.BUS_WAIT, now: at, plan: { ...state.plan, bus, connections: state.plan.connections || [bus] } });
  }
  function boardBus(at = state.plan?.bus?.at) {
    if (state.status !== RETURN_STATUS.BUS_WAIT || !state.plan?.bus) return fail('탈 수 있는 연계버스가 없습니다.');
    if (Number(at) < state.plan.bus.at) return fail('연계버스가 아직 도착하지 않았습니다.');
    return emit('board-bus', { status: RETURN_STATUS.BUS_RIDE, now: at });
  }
  function chooseConnection(busId, at = state.now) {
    if (![RETURN_STATUS.PORT_WALK, RETURN_STATUS.BUS_WAIT, RETURN_STATUS.INTERRUPTED].includes(state.status) || !state.plan) return fail('선택할 연결편이 없습니다.');
    const baseDay = state.plan.baseDay ?? state.day ?? 0;
    const options = connectionOptions(buses, state.plan.busStop, Number(at), state.plan.walkMinutes || 0, baseDay, state.plan.finalStop);
    const bus = options.find(option => option.busId === String(busId));
    if (!bus) return fail('선택한 연결버스가 더 이상 운행하지 않습니다.');
    const arrivalDay = state.plan.arrivalDay ?? (baseDay + Math.floor(Number(state.plan.arrival || 0) / DAY));
    return emit('choose-connection', {
      status: RETURN_STATUS.BUS_WAIT, now: at, reason: bus.day > arrivalDay ? 'next-day-connection' : 'connected',
      plan: { ...state.plan, bus, connections: options, sameDay: bus.day === arrivalDay },
    });
  }
  function complete(at = state.now) {
    if (state.status !== RETURN_STATUS.BUS_RIDE || !state.plan?.bus) return fail('완료할 버스 여정이 없습니다.');
    const key = `${state.plan.routeId}/${state.plan.serviceId}/${state.plan.bus.busId}/${state.plan.bus.day ?? state.day}`;
    const alreadyCompleted = state.completed.includes(key);
    const completed = alreadyCompleted ? state.completed : [...state.completed, key];
    return emit('complete', { status: RETURN_STATUS.COMPLETE, now: at, completionKey: key, completed, rewardGranted: !alreadyCompleted });
  }
  function cancel(at = state.now, reason = 'cancelled') {
    if (state.status === RETURN_STATUS.COMPLETE) return fail('이미 완료된 귀환 여정은 취소할 수 없습니다.');
    if (!state.plan) return fail('취소할 여정이 없습니다.');
    const current = routes.map(normalizeRoute).find(r => r.id === state.plan.routeId);
    const ordered = current?.alternatives?.length ? current.alternatives : routes.map(r => r.id).filter(id => id !== state.plan.routeId);
    let alternative = null;
    for (const id of ordered) {
      const candidate = routePlan({ routeId: id, now: at, day: state.day || 0, finalStop: state.plan.finalStop });
      if (!['next-day-ferry', 'port-arrival-no-connection'].includes(candidate.reason)) { alternative = candidate; break; }
      alternative ||= candidate;
    }
    alternative ||= routePlan({ now: at, day: state.day || 0, finalStop: state.plan.finalStop });
    if (alternative.reason === 'next-day-ferry') return emit('cancel', { status: RETURN_STATUS.INTERRUPTED, now: at, reason: 'next-day-ferry', plan: null });
    return emit('cancel', { status: RETURN_STATUS.BOARDING, now: at, reason, plan: alternative, interruptedFrom: state.plan.routeId });
  }
  function interrupt(at = state.now, reason = 'manual') {
    if (![RETURN_STATUS.IDLE, RETURN_STATUS.COMPLETE].includes(state.status)) return emit('interrupt', { status: RETURN_STATUS.INTERRUPTED, now: at, reason, interruptedStatus: state.status });
    return snapshot();
  }
  function refreshConnection(at = state.now) {
    if (![RETURN_STATUS.PORT_WALK, RETURN_STATUS.INTERRUPTED].includes(state.status) || !state.plan) return fail('연결편을 다시 계산할 여정이 없습니다.');
    const baseDay = state.plan.baseDay ?? state.day ?? 0;
    const arrivalDay = state.plan.arrivalDay ?? (baseDay + Math.floor(Number(state.plan.arrival || 0) / DAY));
    const bus = chooseBus(buses, state.plan.busStop, Number(at), state.plan.walkMinutes || 0, baseDay, state.plan.finalStop);
    if (!bus) return emit('refresh-no-connection', { status: RETURN_STATUS.INTERRUPTED, now: at, reason: 'missed-last-bus', plan: { ...state.plan, bus: null } });
    const plan = { ...state.plan, bus, connections: connectionOptions(buses, state.plan.busStop, Number(at), state.plan.walkMinutes || 0, baseDay, state.plan.finalStop), sameDay: bus.day === arrivalDay };
    return emit('refresh-connection', { status: RETURN_STATUS.PORT_WALK, now: at, reason: bus.day > arrivalDay ? 'next-day-connection' : 'connected', plan });
  }
  function resume() {
    if (state.status !== RETURN_STATUS.INTERRUPTED || !state.plan) return snapshot();
    const next = state.interruptedStatus || (state.reason === 'next-day-connection' ? RETURN_STATUS.PORT_WALK : (state.plan.bus ? RETURN_STATUS.BUS_WAIT : RETURN_STATUS.BOARDING));
    return emit('resume', { status: next, interruptedFrom: null });
  }
  return { select, depart, arrive, reachStop, boardBus, chooseConnection, complete, cancel, interrupt, refreshConnection, resume, snapshot, label: en => labels(state.status, en), save: snapshot,
    restore(saved) { if (!saved || saved.version !== 1) return fail('저장된 귀환 여정을 읽을 수 없습니다.'); const restored = copy(saved); restored.plan = hydratePlan(restored.plan); state = { ...restored, rewardGranted: false, history: Array.isArray(restored.history) ? restored.history.slice(-32) : [], completed: Array.isArray(restored.completed) ? restored.completed : [] }; config.onChange?.(snapshot()); return snapshot(); } };
}

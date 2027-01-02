// 함평 장날 버스 운행 연속성: 임시 정류장, 보행 연결, 막차와 정상 복귀를 한 상태로 묶는다.
// Market-day traffic is deterministic and serializable so a reload cannot strand a rider
// at a temporary stop or award the same transfer twice.
const DAY = 1440;
const DEFAULT_DAYS = [2, 7, 12, 17, 22, 27];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const mod = (n, d) => ((n % d) + d) % d;

const DEFAULT_LAYOUT = {
  routeId: 'hampyeong:49',
  market: { id: 'hampyeong-market', name: '함평 오일장', x: 0, z: 0 },
  // Source stop ids may be supplied by the route tile; names are the stable fallback.
  closedStops: ['함평터미널', '함평시장', '문암'],
  replacementStops: [
    { id: 'hampyeong-market-east', name: '함평시장 동쪽 임시정류장', x: 260, z: 40, walkFrom: ['함평시장', '문암'], walkM: 180 },
    { id: 'hampyeong-terminal-west', name: '함평터미널 서편 임시정류장', x: -220, z: -20, walkFrom: ['함평터미널'], walkM: 140 }
  ],
  marketDays: DEFAULT_DAYS,
  closure: { start: 300, end: 900 },
  lastBus: { terminal: 1320, market: 1290, connectionM: 420 },
  walkSpeed: 1.25
};

function cloneLayout(input = {}) {
  const base = { ...DEFAULT_LAYOUT, ...input };
  return {
    ...base,
    market: { ...DEFAULT_LAYOUT.market, ...(input.market || {}) },
    closure: { ...DEFAULT_LAYOUT.closure, ...(input.closure || {}) },
    lastBus: { ...DEFAULT_LAYOUT.lastBus, ...(input.lastBus || {}) },
    marketDays: [...(input.marketDays || DEFAULT_DAYS)],
    closedStops: [...(input.closedStops || DEFAULT_LAYOUT.closedStops)],
    replacementStops: (input.replacementStops || DEFAULT_LAYOUT.replacementStops).map(s => ({ ...s, walkFrom: [...(s.walkFrom || [])] }))
  };
}

function dayNumber(value) {
  if (Number.isInteger(value)) return mod(value, 31) || 31;
  if (value instanceof Date) return value.getDate();
  return Number(value) || 0;
}

function isMarketDay(day, layout) {
  return layout.marketDays.includes(dayNumber(day));
}

function inClosure(minute, layout) {
  const m = mod(Number(minute) || 0, DAY);
  const { start, end } = layout.closure;
  return start <= end ? m >= start && m < end : m >= start || m < end;
}

function walkingMinutes(distance, speed) {
  return Math.max(1, Math.ceil(Math.max(0, distance) / Math.max(.1, speed) / 60));
}

function stopName(stop) {
  return typeof stop === 'string' ? stop : stop?.id || stop?.name || '';
}

function matches(stop, names) {
  const key = stopName(stop);
  return names.some(name => key === name || stop?.name === name);
}

export function createHampyeongMarketDay(options = {}) {
  const layout = cloneLayout(options.layout);
  const state = {
    version: 1,
    day: dayNumber(options.day || 1),
    minute: Number(options.minute) || 0,
    dateKey: typeof options.dateKey === 'string' ? options.dateKey : null,
    phase: 'normal',
    routeId: layout.routeId,
    selectedReplacement: null,
    connectedToLastBus: false,
    walkStarted: false,
    walkCompleted: false,
    boarded: false,
    fallbackReason: null,
    awarded: new Set()
  };
  const key = () => `${state.routeId}:${state.day}:${state.minute}`;

  function active(day = state.day, minute = state.minute) {
    return isMarketDay(day, layout) && inClosure(minute, layout);
  }

  function phase(day = state.day, minute = state.minute) {
    return active(day, minute) ? 'market-detour' : 'normal';
  }

  function tick({ day = state.day, minute = state.minute, dateKey = state.dateKey } = {}) {
    const nextDay = dayNumber(day);
    state.day = nextDay || state.day;
    state.dateKey = typeof dateKey === 'string' ? dateKey : state.dateKey;
    state.minute = mod(Number(minute) || 0, DAY);
    state.phase = phase();
    if (state.phase === 'normal') {
      state.selectedReplacement = null;
      state.connectedToLastBus = false;
      state.walkStarted = false;
      state.walkCompleted = false;
      state.boarded = false;
      state.fallbackReason = null;
    }
    return snapshot();
  }

  function detourStops(routeStops = []) {
    const detouring = active();
    if (!detouring) return routeStops.map(stop => ({ ...stop, service: 'normal', walkM: 0 }));
    return routeStops.map(stop => {
      if (!matches(stop, layout.closedStops)) return { ...stop, service: 'normal', walkM: 0 };
      const replacement = layout.replacementStops.find(s => s.walkFrom.some(name => matches(stop, [name])));
      return replacement
        ? { ...stop, service: 'temporary', replacedBy: replacement.id, walkM: replacement.walkM }
        : { ...stop, service: 'skipped', walkM: 0 };
    });
  }

  function replacements() {
    return active() ? layout.replacementStops.map(s => ({
      ...s,
      walkMinutes: walkingMinutes(s.walkM, layout.walkSpeed),
      available: true
    })) : [];
  }

  function selectReplacement(id) {
    const stop = replacements().find(s => s.id === id);
    if (!stop) return null;
    state.selectedReplacement = stop.id;
    state.walkStarted = false;
    state.walkCompleted = false;
    state.boarded = false;
    state.fallbackReason = null;
    return { ...stop, selected: true };
  }

  function cancelSelection() {
    state.selectedReplacement = null;
    state.connectedToLastBus = false;
    state.walkStarted = false;
    state.walkCompleted = false;
    state.boarded = false;
    state.fallbackReason = null;
    return snapshot();
  }

  // The route adapter consumes this single plan instead of guessing from the UI label.
  // It is intentionally serializable so the game can hand it to navigation and save/load.
  function routePlan(routeStops = []) {
    const stops = detourStops(routeStops);
    const detouring = active();
    const selected = state.selectedReplacement
      ? replacements().find(stop => stop.id === state.selectedReplacement) || null
      : null;
    const transfer = selected ? walkingTransfer(selected.id, layout.routeId) : null;
    const connection = selected ? lastBusConnection({ from: selected.id }) : null;
    return {
      routeId: layout.routeId,
      phase: detouring ? 'market-detour' : 'normal',
      active: detouring,
      stops,
      selectedReplacement: selected ? { ...selected } : null,
      walking: transfer,
      lastBus: connection,
      resumesAt: detouring ? layout.closure.end : state.minute,
      recovery: { normalizesAfterClosure: true, resumesAt: layout.closure.end }
    };
  }

  function walkingTransfer(from, to) {
    const replacement = replacements().find(s => s.id === to || s.id === from || s.walkFrom.includes(from));
    if (!replacement) return { available: false, distanceM: 0, minutes: 0 };
    return {
      available: true,
      from,
      to: replacement.id,
      distanceM: replacement.walkM,
      minutes: walkingMinutes(replacement.walkM, layout.walkSpeed),
      selected: state.selectedReplacement === replacement.id
    };
  }

  function lastBusConnection({ now = state.minute, arrivalMinute, from = 'hampyeong-market-east' } = {}) {
    const m = mod(Number(now) || 0, DAY);
    const arrival = Number.isFinite(arrivalMinute) ? arrivalMinute : m;
    const transfer = walkingTransfer(from, layout.routeId);
    const last = from === 'hampyeong-market-east' ? layout.lastBus.market : layout.lastBus.terminal;
    const leaves = last;
    const slack = leaves - arrival - transfer.minutes;
    const connected = transfer.available && slack >= 0;
    state.connectedToLastBus = connected;
    return {
      connected,
      lastBusMinute: last,
      arrivalMinute: arrival,
      walkMinutes: transfer.minutes,
      slackMinutes: slack,
      fallback: connected ? null : 'next-service-day',
      nextService: connected ? null : { day: mod(state.day + 1, 31) || 31, minute: layout.lastBus.terminal }
    };
  }

  // A single boarding decision keeps the UI and the bus service on the same branch.
  // It records why a rider can or cannot make the last connection without mutating selection.
  function boardingDecision({ arrivalMinute = state.minute, from = state.selectedReplacement } = {}) {
    const source = from || null;
    const connection = lastBusConnection({ now: state.minute, arrivalMinute, from: source || 'hampyeong-market-east' });
    return {
      ...connection,
      selected: !!source && source === state.selectedReplacement,
      requiresSelection: !source,
      canBoard: !!source && connection.connected && active(),
      reason: !source ? 'select-replacement' : !active() ? 'normal-service' : connection.connected ? 'connected' : 'missed-last-bus'
    };
  }

  function beginWalking() {
    if (!state.selectedReplacement || !active()) return { started: false, reason: 'select-replacement' };
    state.walkStarted = true;
    state.walkCompleted = false;
    return { started: true, destination: state.selectedReplacement, minutes: replacements().find(s => s.id === state.selectedReplacement)?.walkMinutes || 0 };
  }

  function completeWalking() {
    if (!state.walkStarted || !state.selectedReplacement) return { completed: false, reason: 'walking-not-started' };
    state.walkCompleted = true;
    return { completed: true, destination: state.selectedReplacement };
  }

  function confirmBoarding({ arrivalMinute = state.minute } = {}) {
    const decision = boardingDecision({ arrivalMinute });
    state.boarded = decision.canBoard;
    state.fallbackReason = decision.canBoard ? null : decision.reason;
    return { ...decision, boarded: state.boarded, fallbackReason: state.fallbackReason };
  }

  function journeyStatus() {
    return {
      selected: state.selectedReplacement,
      walking: state.walkStarted,
      arrivedAtReplacement: state.walkCompleted,
      boarded: state.boarded,
      fallbackReason: state.fallbackReason,
      nextAction: !state.selectedReplacement ? 'select-replacement' : !state.walkStarted ? 'start-walking' : !state.walkCompleted ? 'complete-walking' : !state.boarded ? 'confirm-boarding' : 'continue-route'
    };
  }

  function awardOnce(id, reward = {}) {
    const token = `${state.dateKey || state.day}:${id}`;
    if (state.awarded.has(token)) return { awarded: false, token, reward: null };
    state.awarded.add(token);
    return { awarded: true, token, reward: { ...reward } };
  }

  function snapshot() {
    return {
      version: state.version, routeId: state.routeId, day: state.day, dateKey: state.dateKey, minute: state.minute,
      phase: state.phase, selectedReplacement: state.selectedReplacement,
      connectedToLastBus: state.connectedToLastBus, walkStarted: state.walkStarted,
      walkCompleted: state.walkCompleted, boarded: state.boarded, fallbackReason: state.fallbackReason,
      replacements: replacements().map(({ id, name, walkM, walkMinutes, available }) => ({ id, name, walkM, walkMinutes, available }))
    };
  }

  function save() {
    return JSON.stringify({ ...snapshot(), awarded: [...state.awarded] });
  }

  function restore(serialized) {
    let data;
    try {
      data = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
    } catch {
      return false;
    }
    if (!data || data.version !== 1 || data.routeId !== layout.routeId) return false;
    state.day = dayNumber(data.day) || state.day;
    state.dateKey = typeof data.dateKey === 'string' ? data.dateKey : state.dateKey;
    state.minute = mod(Number(data.minute) || 0, DAY);
    state.phase = phase();
    state.selectedReplacement = replacements().some(s => s.id === data.selectedReplacement) ? data.selectedReplacement : null;
    state.connectedToLastBus = !!data.connectedToLastBus;
    state.walkStarted = !!data.walkStarted && !!state.selectedReplacement;
    state.walkCompleted = !!data.walkCompleted && state.walkStarted;
    state.boarded = !!data.boarded && state.walkCompleted;
    state.fallbackReason = typeof data.fallbackReason === 'string' ? data.fallbackReason : null;
    state.awarded = new Set(Array.isArray(data.awarded) ? data.awarded : []);
    return true;
  }

  return {
    layout, active, phase, tick, detourStops, replacements, selectReplacement,
    walkingTransfer, lastBusConnection, boardingDecision, beginWalking, completeWalking, confirmBoarding, journeyStatus,
    awardOnce, cancelSelection, routePlan, snapshot, save, restore,
    get state() { return snapshot(); },
    get key() { return key(); }
  };
}

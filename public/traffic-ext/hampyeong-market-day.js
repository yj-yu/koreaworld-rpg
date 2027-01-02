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
    phase: 'normal',
    routeId: layout.routeId,
    selectedReplacement: null,
    connectedToLastBus: false,
    awarded: new Set()
  };
  const key = () => `${state.routeId}:${state.day}:${state.minute}`;

  function active(day = state.day, minute = state.minute) {
    return isMarketDay(day, layout) && inClosure(minute, layout);
  }

  function phase(day = state.day, minute = state.minute) {
    return active(day, minute) ? 'market-detour' : 'normal';
  }

  function tick({ day = state.day, minute = state.minute } = {}) {
    const nextDay = dayNumber(day);
    state.day = nextDay || state.day;
    state.minute = mod(Number(minute) || 0, DAY);
    state.phase = phase();
    if (state.phase === 'normal') {
      state.selectedReplacement = null;
      state.connectedToLastBus = false;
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
    return { ...stop, selected: true };
  }

  function cancelSelection() {
    state.selectedReplacement = null;
    state.connectedToLastBus = false;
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
    return { connected, lastBusMinute: last, arrivalMinute: arrival, walkMinutes: transfer.minutes, slackMinutes: slack, fallback: connected ? null : 'next-service-day' };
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
      canBoard: !!source && connection.connected
    };
  }

  function awardOnce(id, reward = {}) {
    const token = `${state.day}:${id}`;
    if (state.awarded.has(token)) return { awarded: false, token, reward: null };
    state.awarded.add(token);
    return { awarded: true, token, reward: { ...reward } };
  }

  function snapshot() {
    return {
      version: state.version, routeId: state.routeId, day: state.day, minute: state.minute,
      phase: state.phase, selectedReplacement: state.selectedReplacement,
      connectedToLastBus: state.connectedToLastBus,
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
    state.minute = mod(Number(data.minute) || 0, DAY);
    state.phase = phase();
    state.selectedReplacement = replacements().some(s => s.id === data.selectedReplacement) ? data.selectedReplacement : null;
    state.connectedToLastBus = !!data.connectedToLastBus;
    state.awarded = new Set(Array.isArray(data.awarded) ? data.awarded : []);
    return true;
  }


  // Expose the exact walk-to-departure boundary so the HUD can warn before a
  // rider commits to a replacement stop. This is deliberately derived from
  // the same walkingTransfer/last-bus data used by boardingDecision.
  function walkingDeadline({ arrivalMinute = state.minute, from = state.selectedReplacement || 'hampyeong-market-east' } = {}) {
    const transfer = walkingTransfer(from, layout.routeId);
    const lastBusMinute = from === 'hampyeong-market-east' ? layout.lastBus.market : layout.lastBus.terminal;
    const deadlineMinute = lastBusMinute - transfer.minutes;
    const remainingMinutes = deadlineMinute - Number(arrivalMinute);
    const missed = !transfer.available || remainingMinutes < 0;
    return {
      from,
      available: transfer.available,
      walkMinutes: transfer.minutes,
      lastBusMinute,
      deadlineMinute,
      remainingMinutes,
      status: missed ? 'missed' : remainingMinutes <= 5 ? 'urgent' : 'on-time',
      canDepart: !missed
    };
  }

  // If the market stop is missed, try the terminal-side replacement before
  // falling back to the next service day. This makes failure recoverable and
  // gives the player a real choice instead of a dead-end message.
  function returnJourney({ arrivalMinute = state.minute, preferred = state.selectedReplacement || 'hampyeong-market-east' } = {}) {
    const primary = walkingDeadline({ arrivalMinute, from: preferred });
    if (primary.canDepart) {
      return {
        mode: 'market-last-bus',
        selectedStop: preferred,
        legs: [{ type: 'walk', to: preferred, minutes: primary.walkMinutes }, { type: 'bus', departureMinute: primary.lastBusMinute }],
        deadline: primary
      };
    }
    const terminal = walkingDeadline({ arrivalMinute, from: 'hampyeong-terminal-west' });
    if (terminal.canDepart) {
      return {
        mode: 'terminal-fallback',
        selectedStop: 'hampyeong-terminal-west',
        reason: 'market-last-bus-missed',
        legs: [{ type: 'walk', to: 'hampyeong-terminal-west', minutes: terminal.walkMinutes }, { type: 'bus', departureMinute: terminal.lastBusMinute }],
        deadline: terminal,
        primary
      };
    }
    return {
      mode: 'next-service-day',
      selectedStop: null,
      reason: 'all-last-buses-missed',
      legs: [],
      deadline: terminal,
      primary
    };
  }

  // The browser HUD consumes a small, stable view-model. It avoids DOM work in
  // the simulation and remains safe to render on mobile or after a reload.
  function hud({ arrivalMinute = state.minute } = {}) {
    const journey = returnJourney({ arrivalMinute });
    const deadline = journey.mode === 'market-last-bus' ? journey.deadline : journey.primary;
    const lines = journey.mode === 'market-last-bus'
      ? [
          `도보 출발 마감 ${deadline.deadlineMinute}분 (${deadline.remainingMinutes}분 남음)`,
          `막차 ${deadline.lastBusMinute}분 · ${deadline.status === 'urgent' ? '서두르세요' : '연결 가능'}`
        ]
      : journey.mode === 'terminal-fallback'
        ? [
            `함평시장 막차를 놓쳤습니다`,
            `터미널 서편으로 ${journey.deadline.walkMinutes}분 걸으면 ${journey.deadline.lastBusMinute}분 막차 연결`
          ]
        : [
            '오늘 귀가 막차가 모두 지났습니다',
            '다음 운행일 귀가를 선택하세요'
          ];
    return { mode: journey.mode, status: deadline.status, lines, journey };
  }

  return {
    layout, active, phase, tick, detourStops, replacements, selectReplacement,
    walkingTransfer, lastBusConnection, walkingDeadline, returnJourney, hud, boardingDecision, awardOnce, cancelSelection, routePlan, snapshot, save, restore,
    get state() { return snapshot(); },
    get key() { return key(); }
  };
}

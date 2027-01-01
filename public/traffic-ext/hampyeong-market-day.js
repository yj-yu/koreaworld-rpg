/**
 * 함평 농촌버스 장날 서비스 연속성.
 *
 * 장날에는 시장 앞 도로를 버스가 통과하지 않고, 가까운 큰길의 임시
 * 정류장에 세운다. 이 모듈은 승차 중 하차 판정을 하지 않는다. 노선
 * 계획기와 정류장 안내가 같은 상태를 읽도록 "어느 정류장을 닫고,
 * 어디로 걸어가며, 막차를 놓치지 않는가"만 계산한다.
 */
const MARKET_DAYS = new Set([2, 7, 12, 17, 22, 27]);
const DAY = 1440;
const DEFAULT_TRANSFER = 8;
const DEFAULT_LAST_BUS = 22 * 60 + 10;

const finite = n => Number.isFinite(n);
const mod = (n, d) => ((n % d) + d) % d;
const round = n => Math.round(n * 10) / 10;
const nameOf = stop => String(stop?.name ?? stop?.sn ?? '');

function localDay(input) {
  // Date-only and ISO strings are service-calendar dates, not UTC dates.
  // Reading getDate() on a UTC host would turn a Korean midnight into the
  // previous market day. Timestamps use the game's Asia/Seoul clock.
  if (typeof input === 'string') {
    const match = input.match(/^\\d{4}-(\\d{2})-(\\d{2})/);
    if (match) return Number(match[2] === undefined ? match[1] : match[2]) && Number(match[2]);
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', day: '2-digit' }).formatToParts(date);
  const day = parts.find(part => part.type === 'day')?.value;
  return day ? Number(day) : null;
}

function point(stop, fallback = 0) {
  const x = Number(stop?.x), z = Number(stop?.z);
  return finite(x) && finite(z) ? { x, z } : { x: fallback, z: 0 };
}

function walkingLink(from, to, speed = 1.25) {
  const a = point(from), b = point(to);
  const distance = Math.hypot(b.x - a.x, b.z - a.z);
  return {
    from: nameOf(from),
    to: nameOf(to),
    distance: round(distance),
    minutes: Math.max(1, Math.ceil(distance / Math.max(.25, speed) / 60)),
    mode: 'walk'
  };
}

function alternateFor(stop, index) {
  const a = point(stop, index * 17);
  // Keep the temporary bay on the same road corridor. The offset is
  // deterministic, so save/restore and a second visit produce the same stop.
  const dx = Number(stop?.tx), dz = Number(stop?.tz);
  const tx = finite(dx) ? dx : 1, tz = finite(dz) ? dz : 0;
  const length = Math.hypot(tx, tz) || 1;
  const side = 62 + (index % 2) * 8;
  return {
    ...stop,
    name: `${nameOf(stop)} 임시정류장`,
    sn: `${nameOf(stop)} 임시정류장`,
    x: a.x + tz / length * side,
    z: a.z - tx / length * side,
    marketTemporary: true,
    marketOriginalName: nameOf(stop),
    marketOriginalIndex: index
  };
}

function cloneStop(stop) {
  return stop && typeof stop === 'object' ? { ...stop } : stop;
}

export const HAMPYEONG_MARKET_DAYS = Object.freeze([...MARKET_DAYS].sort((a, b) => a - b));

export function isHampyeongMarketDay(date) {
  const day = localDay(date);
  return day !== null && MARKET_DAYS.has(day);
}

export function createHampyeongMarketService(options = {}) {
  const routeIds = new Set(options.routeIds || ['hampyeong:49']);
  const closedNames = options.closedNames || ['함평시장', '함평오일시장', '함평시장입구'];
  const transferMinutes = Math.max(1, Number(options.transferMinutes) || DEFAULT_TRANSFER);
  const lastBusMinute = Math.max(0, Number(options.lastBusMinute) || DEFAULT_LAST_BUS);
  const originals = new WeakMap();
  const applied = new WeakMap();
  let state = {
    date: null,
    minute: 0,
    active: false,
    generation: 0
  };

  function matches(stop) {
    const n = nameOf(stop);
    return closedNames.some(pattern => pattern instanceof RegExp ? pattern.test(n) : n === pattern);
  }

  function targetIndices(route) {
    const explicit = options.targetIndices?.[route?.id];
    if (Array.isArray(explicit)) return explicit.filter(Number.isInteger);
    const out = [];
    for (let i = 0; i < (route?.stops?.length || 0); i++) if (matches(route.stops[i])) out.push(i);
    return out;
  }

  function activeFor(input = {}) {
    const date = input.date ?? state.date;
    const active = input.active ?? isHampyeongMarketDay(date);
    return !!active;
  }

  function planFor(route, input = {}) {
    if (!route || !routeIds.has(route.id)) return {
      active: false, routeId: route?.id ?? null, closed: [], alternates: [],
      walk: [], nextNormalService: null
    };
    const active = activeFor(input);
    const indices = targetIndices(route);
    const closed = indices.map(i => ({ index: i, stop: cloneStop(route.stops[i]) }));
    const alternates = closed.map(({ index, stop }) => {
      const temporary = alternateFor(stop, index);
      return {
        index, original: stop, temporary,
        walk: walkingLink(stop, temporary, options.walkSpeed)
      };
    });
    const minute = finite(Number(input.minute)) ? mod(Number(input.minute), DAY) : state.minute;
    const remaining = lastBusMinute - minute;
    return {
      active,
      routeId: route.id,
      marketDate: input.date ?? state.date,
      closed,
      alternates,
      walk: alternates.map(a => a.walk),
      lastBus: {
        minute: lastBusMinute,
        remainingMinutes: remaining >= 0 ? remaining : remaining + DAY,
        connects: remaining >= transferMinutes
      },
      nextNormalService: active ? nextNormalDate(input.date ?? state.date) : null
    };
  }

  function nextNormalDate(date) {
    const d = localDay(date);
    if (d === null) return null;
    for (let i = 1; i <= 31; i++) {
      const candidate = new Date(date);
      candidate.setDate(candidate.getDate() + i);
      if (!MARKET_DAYS.has(candidate.getDate())) return candidate.toISOString();
    }
    return null;
  }

  function decorate(route, input = {}) {
    if (!route || !routeIds.has(route.id) || !Array.isArray(route.stops)) return route;
    if (!originals.has(route)) originals.set(route, route.stops.map(cloneStop));
    const original = originals.get(route);
    const plan = planFor({ ...route, stops: original }, input);
    const previous = applied.get(route);
    if (!plan.active || !plan.alternates.length) {
      if (previous) {
        route.stops = original.map(cloneStop);
        applied.delete(route);
        state.generation++;
      }
      delete route.marketDay;
      return route;
    }
    const next = original.map(cloneStop);
    for (const item of plan.alternates) next[item.index] = item.temporary;
    route.stops = next;
    route.marketDay = plan;
    applied.set(route, plan);
    state.generation++;
    return route;
  }

  function sync(input = {}) {
    const date = input.date ?? state.date;
    const minute = finite(Number(input.minute)) ? mod(Number(input.minute), DAY) : state.minute;
    const active = activeFor({ date, active: input.active });
    const serviceChanged = active !== state.active || String(date) !== String(state.date);
    if (serviceChanged) state = { date, minute, active, generation: state.generation + 1 };
    else state = { ...state, minute };
    return { ...state };
  }

  function connectLastBus(arrivalMinute, options2 = {}) {
    const arrival = mod(Number(arrivalMinute), DAY);
    const last = mod(Number(options2.lastBusMinute ?? lastBusMinute), DAY);
    const transfer = Math.max(1, Number(options2.transferMinutes ?? transferMinutes));
    const wait = mod(last - arrival, DAY);
    const connects = wait >= transfer && wait < DAY - transfer;
    return {
      arrivalMinute: arrival, lastBusMinute: last, transferMinutes: transfer,
      walkMinutes: transfer, waitMinutes: wait, connects,
      reason: connects ? 'temporary-stop-before-last-bus' : 'last-bus-connection-missed'
    };
  }

  function save() {
    return JSON.stringify({ version: 1, state });
  }

  function load(serialized) {
    const parsed = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
    if (!parsed || parsed.version !== 1 || !parsed.state) throw new Error('invalid Hampyeong market-day save');
    state = {
      date: parsed.state.date ?? null,
      minute: mod(Number(parsed.state.minute) || 0, DAY),
      active: !!parsed.state.active,
      generation: Number(parsed.state.generation) || 0
    };
    return { ...state };
  }

  function restore(route, input = {}) {
    if (route?.id && originals.has(route)) {
      route.stops = originals.get(route).map(cloneStop);
      applied.delete(route);
    } else if (Array.isArray(route?.stops)) {
      route.stops = route.stops.map(stop => {
        if (!stop?.marketTemporary) return stop;
        const restored = { ...stop };
        if (restored.marketOriginalName !== undefined) {
          restored.name = restored.marketOriginalName;
          restored.sn = restored.marketOriginalName;
        }
        delete restored.marketTemporary;
        delete restored.marketOriginalName;
        delete restored.marketOriginalIndex;
        return restored;
      });
    }
    delete route?.marketDay;
    return route;
  }

  return {
    routeIds,
    sync,
    plan: planFor,
    decorate,
    restore,
    connectLastBus,
    save,
    load,
    get state() { return { ...state }; }
  };
}

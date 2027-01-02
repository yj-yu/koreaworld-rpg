// 지방 공항 시외버스 결행 복구 정책.
// 운임은 airport-bus.js가 계산하고, 이 모듈은 승차 가능한 대체편의
// 식별·정렬·화면 상태만 책임진다. 따라서 청주/김해 노선의 재검색이
// 데이터가 늦게 도착해도 같은 목적지와 결행 제외 규칙을 유지한다.

const AIRPORTS = Object.freeze([
  Object.freeze({ key: 'CJJ', names: ['청주공항', '청주 국제공항', 'Cheongju Airport'] }),
  Object.freeze({ key: 'GMP', names: ['김포공항', '김포 국제공항', 'Gimpo Airport'] }),
  Object.freeze({ key: 'PUS', names: ['김해공항', '김해 국제공항', 'Gimhae Airport'] }),
  Object.freeze({ key: 'TAE', names: ['대구공항', '대구 국제공항', 'Daegu Airport'] }),
  Object.freeze({ key: 'KWJ', names: ['광주공항', '광주 국제공항', 'Gwangju Airport'] }),
  Object.freeze({ key: 'RSU', names: ['여수공항', '여수 공항', 'Yeosu Airport'] }),
]);

const clean = value => typeof value === 'string' ? value.trim() : '';
const keyOf = value => clean(value).replace(/\s+/g, '').toLowerCase();

export function airportProfile(name) {
  const key = keyOf(name);
  return AIRPORTS.find(profile => profile.names.some(alias => keyOf(alias) === key)) || null;
}

export function isRegionalAirport(name) {
  return !!airportProfile(name);
}

export function airportKey(name) {
  return airportProfile(name)?.key || '';
}

function candidateId(candidate) {
  return String(candidate?.bus ?? candidate?.id ?? candidate?.key ?? '');
}

function candidateTarget(candidate, fallback) {
  return clean(candidate?.target || candidate?.to || fallback);
}

function departureTime(candidate) {
  const value = candidate?.departure ?? candidate?.departAt ?? candidate?.min;
  return Number.isFinite(value) ? value : Infinity;
}

function stableIndex(candidate, index) {
  return Number.isFinite(candidate?.order) ? candidate.order : index;
}

/**
 * Filter and rank a refreshed board without mutating the service's rows.
 * The blocked set may contain either a vehicle id or a recovery key.
 */
export function rankAirportAlternatives(list = [], {
  target = '',
  blocked = new Set(),
  now = 0,
} = {}) {
  const wanted = clean(target);
  const seen = new Set();
  return list
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate, index }) => {
      const id = candidateId(candidate);
      const to = candidateTarget(candidate, wanted);
      const until = candidate?.blockedUntil;
      const key = String(candidate?.recoveryKey || id);
      if (!id || seen.has(id) || candidate?.available === false) return false;
      if (wanted && to && to !== wanted) return false;
      if (blocked.has(id) || blocked.has(key)) return false;
      if (Number.isFinite(until) && until > now) return false;
      seen.add(id);
      return true;
    })
    .sort((a, b) => departureTime(a.candidate) - departureTime(b.candidate)
      || (a.candidate.distance ?? Infinity) - (b.candidate.distance ?? Infinity)
      || stableIndex(a.candidate, a.index) - stableIndex(b.candidate, b.index))
    .map(({ candidate }) => candidate);
}

export function recoveryViewModel(status = {}, {
  now = 0,
  airport = '',
} = {}) {
  const transfer = status.transfer || null;
  const retryAt = Number.isFinite(status.retryAt) ? status.retryAt : null;
  const retrySeconds = retryAt == null ? 0 : Math.max(0, Math.ceil(retryAt - now));
  const state = transfer?.status || status.state || 'idle';
  return {
    airport: airportKey(airport),
    target: status.target || transfer?.target || '',
    state,
    actionable: state === 'missed' || state === 'rebooked',
    waiting: state === 'waiting' || (state === 'missed' && retrySeconds > 0),
    retrySeconds,
    replacement: transfer?.rebookedAs || '',
  };
}

export function canBoardReplacement(status = {}, bus = '') {
  const id = String(bus || '');
  if (!id) return false;
  const transfer = status.transfer;
  if (!transfer || !['planned', 'rebooked'].includes(transfer.status)) return false;
  return !transfer.rebookedAs || transfer.rebookedAs === id;
}

export function airportRecoverySummary(status = {}, options = {}) {
  const view = recoveryViewModel(status, options);
  const label = view.airport || 'regional-airport';
  if (view.actionable) {
    return view.replacement
      ? label + ': replacement ' + view.replacement
      : label + ': choose replacement';
  }
  if (view.waiting) return label + ': retry in ' + view.retrySeconds + 's';
  if (view.state === 'boarded') return label + ': replacement boarded';
  return label + ': no active recovery';
}

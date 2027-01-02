// 봉양 등 지방 환승역의 막차 복구 코어.
// 시간은 0:00 기준 누적 분으로 다뤄 자정을 넘는 도착(1440 이상)을 보존한다.
// DOM과 전역 저장소에 의존하지 않아 게임 UI와 Node 회귀 테스트가 같은 판정기를 쓴다.

export const RECOVERY_VERSION = 1;
export const DEFAULT_TRANSFER_MINUTES = 10;
const MAX_MINUTE = 2880;
const int = n => Number.isInteger(n);
const validMinute = n => int(n) && n >= 0 && n < MAX_MINUTE;
const validService = row => row && int(row.departure) && int(row.arrival) &&
  row.departure >= 0 && row.arrival >= row.departure && row.arrival < MAX_MINUTE;

export function clockMinute(value) {
  if (!validMinute(value)) throw Error('잘못된 누적 시각');
  return value;
}

export function formatRecoveryClock(value) {
  clockMinute(value);
  const day = value >= 1440 ? ' (+1)' : '';
  return String(Math.floor(value % 1440 / 60)).padStart(2, '0') + ':' +
    String(value % 60).padStart(2, '0') + day;
}

export function serviceFingerprint(row) {
  if (!validService(row)) throw Error('잘못된 열차 서비스');
  return [row.number, row.departure, row.arrival, row.destination || ''].join('|');
}

function choose(rows, after, limit) {
  if (!Array.isArray(rows) || rows.length > 640 || !validMinute(after)) throw Error('잘못된 시간표 복구 입력');
  const out = rows.filter(validService).filter(row => row.departure >= after)
    .sort((a, b) => a.departure - b.departure || a.number - b.number);
  return out.slice(0, limit);
}

// 각 leg는 {from, to, services}; services는 같은 rail-data row 형식이다.
// 매 leg의 출발은 이전 도착 + 환승 여유시간 이후여야 하며, (+1)도 그대로 전달한다.
export function recoverSchedules(legs, now, transferMinutes = DEFAULT_TRANSFER_MINUTES, limit = 4) {
  if (!Array.isArray(legs) || !legs.length || legs.length > 3 ||
      !validMinute(now) || !int(transferMinutes) || transferMinutes < 0 || transferMinutes > 180 ||
      !int(limit) || limit < 1 || limit > 12) throw Error('잘못된 대체 일정 입력');
  const found = [];
  function walk(index, ready, picked) {
    if (found.length >= limit) return;
    const leg = legs[index];
    if (!leg || typeof leg.from !== 'string' || typeof leg.to !== 'string' || !Array.isArray(leg.services)) {
      throw Error('잘못된 구간');
    }
    const options = choose(leg.services, ready, 12);
    for (const service of options) {
      const next = [...picked, { from: leg.from, to: leg.to, ...service }];
      if (index + 1 === legs.length) {
        found.push(Object.freeze({ legs: next, depart: next[0].departure, arrive: service.arrival,
          wait: next.slice(1).reduce((sum, row, i) => sum + row.departure - next[i].arrival, 0),
          missed: next[0].departure > now }));
      } else walk(index + 1, service.arrival + transferMinutes, next);
      if (found.length >= limit) return;
    }
  }
  walk(0, now, []);
  return found;
}

export function missedAlternatives(services, now, transferMinutes = DEFAULT_TRANSFER_MINUTES, limit = 4) {
  if (!Array.isArray(services) || !validMinute(now)) throw Error('잘못된 현재 시각');
  return recoverSchedules([{ from: '현재역', to: '목적지', services }], now, transferMinutes, limit);
}

function safePlan(plan) {
  if (!plan || plan.v !== RECOVERY_VERSION || typeof plan.station !== 'string' ||
      !int(plan.day) || plan.day < 0 || plan.day > 6 || typeof plan.fingerprint !== 'string' ||
      !Array.isArray(plan.legs) || plan.legs.length < 1 || plan.legs.length > 3) return null;
  return plan;
}

export function saveRecoveryPlan(storage, key, plan) {
  if (!storage || typeof storage.setItem !== 'function') throw Error('저장소를 사용할 수 없습니다');
  const clean = safePlan(plan);
  if (!clean) throw Error('저장할 일정이 잘못되었습니다');
  const value = JSON.stringify(clean);
  if (value.length > 12000) throw Error('저장할 일정이 너무 큽니다');
  storage.setItem(key, value);
  return clean;
}

export function loadRecoveryPlan(storage, key, fingerprint) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  const raw = storage.getItem(key);
  if (!raw || raw.length > 12000) return null;
  try {
    const plan = safePlan(JSON.parse(raw));
    return plan && plan.fingerprint === fingerprint ? plan : null;
  } catch { return null; }
}

export function recoveryKey(station, day) {
  if (typeof station !== 'string' || !station || !int(day) || day < 0 || day > 6) throw Error('잘못된 저장 키');
  return 'kw08:rail-recovery:v1:' + encodeURIComponent(station) + ':' + day;
}

export function makeRecoveryPlan({ station, day, legs, selected }) {
  const services = legs.flatMap(leg => leg.services || []).filter(validService);
  if (!services.length || !selected || !validService(selected)) throw Error('선택한 열차가 없습니다');
  return Object.freeze({
    v: RECOVERY_VERSION, station, day, fingerprint: services.map(serviceFingerprint).join(','),
    selected: { number: selected.number, departure: selected.departure, arrival: selected.arrival },
    legs: legs.map(leg => ({ from: leg.from, to: leg.to, services: leg.services.slice(0, 24).map(serviceFingerprint) }))
  });
}

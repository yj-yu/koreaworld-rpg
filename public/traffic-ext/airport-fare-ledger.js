// 지방 공항버스 교통카드 정산 원장.
// 시간대별 환승 유효기간, 재탑승/취소 반환, 내역 표시와 중복 차감을
// 결제 UI와 분리해 저장 가능한 순수 상태로 관리한다.
export const LEDGER_KEY = 'seoulworld.airportBusFare.v1';
export const DEFAULT_RULES = Object.freeze({
  min: 30,
  nightMin: 60,
  night: [21, 7],
  max: 4,
});

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const finiteWon = n => Number.isSafeInteger(n) && n >= 0;
const minuteOf = at => {
  const d = new Date(at);
  return d.getHours() * 60 + d.getMinutes();
};
const nightAt = (at, rules) => {
  const m = minuteOf(at), [start, end] = rules.night;
  return start > end ? m >= start || m < end : m >= start && m < end;
};
const cleanRules = rules => ({
  ...DEFAULT_RULES,
  ...rules,
  night: Array.isArray(rules?.night) && rules.night.length === 2 ? rules.night : DEFAULT_RULES.night,
});
const empty = () => ({ version: 1, seq: 0, active: null, legs: [], history: [] });

export function readAirportFareState(storage) {
  try {
    const v = JSON.parse(storage?.getItem?.(LEDGER_KEY) || 'null');
    if (!v || v.version !== 1 || !Array.isArray(v.legs) || !Array.isArray(v.history)) return empty();
    return {
      version: 1,
      seq: Number.isSafeInteger(v.seq) && v.seq >= 0 ? v.seq : 0,
      active: v.active && typeof v.active === 'object' ? v.active : null,
      legs: v.legs.filter(x => x && typeof x === 'object'),
      history: v.history.filter(x => x && typeof x === 'object').slice(-40),
    };
  } catch { return empty(); }
}

function save(storage, state) {
  try { storage?.setItem?.(LEDGER_KEY, JSON.stringify(state)); } catch {}
}

function makeId(state, now) {
  state.seq += 1;
  return `airport-${now}-${state.seq}`;
}

function lastTransfer(state, now, rules) {
  const leg = [...state.legs].reverse().find(x => x.status === 'alighted' && !x.cancelled);
  if (!leg?.alightedAt || now < leg.alightedAt) return null;
  const minutes = (now - leg.alightedAt) / 60000;
  const limit = (nightAt(leg.alightedAt, rules) ? rules.nightMin : rules.min);
  if (minutes > limit || leg.transfers >= rules.max) return null;
  return { leg, minutes: Math.floor(minutes), limit };
}

export function createAirportFareLedger({
  storage = globalThis.localStorage,
  now = () => Date.now(),
  rules = DEFAULT_RULES,
} = {}) {
  const R = cleanRules(rules);
  const state = readAirportFareState(storage);

  const persist = () => save(storage, state);
  const recent = () => state.history.slice(-12).map(x => ({ ...x }));
  const snapshot = () => ({
    balance: null,
    active: state.active ? { ...state.active } : null,
    transfer: lastTransfer(state, now(), R) ? {
      valid: true,
      minutes: lastTransfer(state, now(), R).minutes,
      limit: lastTransfer(state, now(), R).limit,
    } : { valid: false },
    history: recent(),
  });

  function begin({ fare = 0, at = now(), serviceKey = '', origin = '', destination = '' } = {}) {
    if (!finiteWon(fare) || !serviceKey || !finiteWon(at)) return { ok: false, reason: 'invalid' };
    if (state.active?.serviceKey === serviceKey && state.active.status === 'pending') {
      return { ok: true, duplicate: true, id: state.active.id, token: state.active.id, amount: 0, fare: state.active.fare };
    }
    const prior = state.legs.find(x => x.id === state.active?.id && x.status === 'committed');
    if (prior) return { ok: false, reason: 'pending-commit' };
    // A re-tap on the same airport service is a fresh full-fare ride, even when
    // it happens inside the transfer window. This prevents a cancelled/returned
    // or accidentally repeated boarding from consuming the previous transfer.
    const sameService = state.legs.some(x => x.serviceKey === serviceKey && x.status !== 'cancelled' && !x.cancelled &&
      (x.alightedAt == null || (x.alightedAt <= at && at - x.alightedAt <= (R.nightMin * 60000))));
    const xfer = !sameService ? lastTransfer(state, at, R) : null;
    const amount = xfer ? Math.max(0, fare - (xfer.leg.baseFare ?? xfer.leg.fare)) : fare;
    const token = { id: makeId(state, at), fare, amount, serviceKey, origin, destination,
      at, transferFrom: xfer?.leg.id || null, transferMinutes: xfer?.minutes || 0,
      transferLimit: xfer?.limit || 0, status: 'pending' };
    state.active = token;
    persist();
    return { ok: true, ...token, transfer: !!xfer, duplicate: false };
  }

  function commit(id, paidAt = now()) {
    const token = state.active?.id === id ? state.active : null;
    if (!token || token.status !== 'pending' || !finiteWon(paidAt)) return { ok: false, reason: 'missing' };
    token.status = 'committed'; token.paidAt = paidAt;
    state.legs.push({ ...token, status: 'committed', baseFare: token.fare });
    state.active = null;
    state.history.push({ type: 'board', id: token.id, at: paidAt, fare: token.fare,
      amount: token.amount, transfer: token.transfer, destination: token.destination });
    persist();
    return { ok: true, ...token };
  }

  function abort(id, reason = 'cancelled') {
    if (state.active?.id !== id) return { ok: false, reason: 'missing' };
    const token = state.active;
    state.active = null;
    persist();
    return { ok: true, id, reason, amount: 0 };
  }

  function alight(id, at = now()) {
    const leg = state.legs.find(x => x.id === id && x.status === 'committed' && !x.cancelled);
    if (!leg || !finiteWon(at)) return { ok: false, reason: 'missing' };
    if (leg.alightedAt != null) return { ok: true, duplicate: true, ...leg };
    leg.alightedAt = at; leg.status = 'alighted';
    state.history.push({ type: 'alight', id, at, destination: leg.destination });
    persist();
    return { ok: true, ...leg };
  }

  function cancel(id, at = now()) {
    const leg = state.legs.find(x => x.id === id && x.status !== 'cancelled');
    if (!leg || !finiteWon(at)) return { ok: false, reason: 'missing' };
    if (leg.status === 'alighted') return { ok: false, reason: 'already-alighted' };
    leg.status = 'cancelled'; leg.cancelled = true; leg.cancelledAt = at;
    const refund = leg.amount;
    state.history.push({ type: 'refund', id, at, amount: refund });
    persist();
    return { ok: true, refund, ...leg };
  }

  function history() { return recent(); }
  function transferStatus(at = now()) {
    const x = lastTransfer(state, at, R);
    return x ? { valid: true, minutes: x.minutes, limit: x.limit, from: x.leg.destination } : { valid: false };
  }
  return { begin, commit, abort, alight, cancel, history, snapshot, transferStatus };
}

// 지방 공항버스 운임 정산 원장.
// 승차 승인과 지갑 차감을 분리해 중복 차감·늦은 응답·저장 복원을 안전하게 처리한다.
// 실제 지갑은 호출자가 소유하고, 이 모듈은 정산 상태와 환승/반환 근거만 저장한다.
const KEY = 'seoulworld-rpg.airport-bus-settlement.v1';
const DAY = 24 * 60 * 60 * 1000;
const minutes = n => Math.max(0, Math.round(Number(n) || 0));
const localHour = ms => new Date(ms + 9 * 60 * 60 * 1000).getUTCHours();
const windowMinutes = (ms, rules) => {
  const h = localHour(ms);
  return (h >= rules.night[0] || h < rules.night[1]) ? rules.nightMin : rules.dayMin;
};
const clean = value => {
  try { return JSON.parse(JSON.stringify(value)); } catch { return null; }
};
const read = store => {
  try {
    const v = JSON.parse(store?.getItem(KEY) || '{}');
    return v?.version === 1 && Array.isArray(v.events) ? v : { version: 1, events: [] };
  } catch { return { version: 1, events: [] }; }
};
const write = (store, state) => { try { store?.setItem(KEY, JSON.stringify(state)); } catch {} };
const idOf = ({ attemptId, routeId, vehicleNo, at }) =>
  String(attemptId || `${routeId || ''}|${vehicleNo || ''}|${at}`);
const rulesOf = rules => ({
  dayMin: minutes(rules?.dayMin) || 30,
  nightMin: minutes(rules?.nightMin) || 60,
  night: Array.isArray(rules?.night) && rules.night.length === 2 ? rules.night : [21, 7],
  maxTransfers: Number.isInteger(rules?.maxTransfers) ? Math.max(0, rules.maxTransfers) : 4,
  refundMin: minutes(rules?.refundMin) || 5,
});
export const DEFAULT_RULES = Object.freeze({ dayMin: 30, nightMin: 60, night: [21, 7], maxTransfers: 4, refundMin: 5 });
export function transferWindow(at, rules = DEFAULT_RULES) {
  const R = rulesOf(rules);
  return windowMinutes(at, R) * 60 * 1000;
}
export function quoteAirportBus({ fare, at = Date.now(), routeId = '', vehicleNo = '', previous = null, externalTransfer = null, rules = DEFAULT_RULES } = {}) {
  const R = rulesOf(rules), gross = Math.max(0, Math.round(Number(fare) || 0));
  const p = previous?.status === 'alighted' ? previous : null;
  const elapsed = p ? Math.max(0, at - p.at) : Infinity;
  const sameRoute = !!p && p.routeId === routeId && routeId !== '';
  const ownTransfer = !!p && !sameRoute && elapsed <= transferWindow(at, R) && p.transfers < R.maxTransfers;
  const supplied = externalTransfer && externalTransfer.k > 0;
  const transfer = supplied || ownTransfer;
  const paidBefore = supplied ? Math.max(0, Math.round(externalTransfer.paid || 0)) : (ownTransfer ? p.paid : 0);
  const net = transfer ? Math.max(0, gross - paidBefore) : gross;
  return {
    gross, net, discount: gross - net, transfer, sameRoute,
    reason: transfer ? 'transfer' : sameRoute ? 'same-route' : 'base',
    elapsedMs: Number.isFinite(elapsed) ? elapsed : null,
    windowMin: windowMinutes(at, R),
    routeId, vehicleNo,
    transfers: transfer ? (supplied ? externalTransfer.k : p.transfers + 1) : 0,
  };
}
export function createAirportBusSettlement({ store = globalThis.localStorage, now = () => Date.now(), rules = DEFAULT_RULES } = {}) {
  const R = rulesOf(rules);
  let state = read(store);
  const save = () => { state.events = state.events.slice(-120); write(store, state); };
  const find = id => [...state.events].reverse().find(e => e.id === id);
  const lastAlight = () => [...state.events].reverse().find(e => e.type === 'alight' && !e.refunded);
  function begin(input = {}) {
    const at = Number.isFinite(input.at) ? input.at : now();
    const id = idOf({ ...input, at });
    const old = find(id);
    if (old) return { ...old, reused: true };
    const q = quoteAirportBus({ ...input, at, previous: lastAlight(), rules: R });
    const e = { type: 'pending', id, at, ...q, attemptId: input.attemptId || null, status: 'pending' };
    state.events.push(e); save(); return { ...e, reused: false };
  }
  function commit(id, charged = null) {
    const e = find(id);
    if (!e) return { status: 'missing', id };
    if (e.type === 'commit') return { ...e, reused: true };
    if (e.type !== 'pending') return { ...e, status: e.type };
    const c = charged == null ? e.net : Math.max(0, Math.round(Number(charged) || 0));
    Object.assign(e, { type: 'commit', status: 'committed', charged: c, committedAt: now() });
    save(); return { ...e, reused: false };
  }
  function cancel(id, reason = 'cancelled') {
    const e = find(id);
    if (!e) return { status: 'missing', id, refund: 0 };
    if (e.type === 'cancel') return { ...e, reused: true };
    if (e.type === 'commit') {
      const refund = now() - e.committedAt <= R.refundMin * 60 * 1000 ? e.charged : 0;
      const out = { type: 'cancel', status: 'cancelled', id, at: now(), refund, reason, source: e };
      state.events.push(out); save(); return { ...out, reused: false };
    }
    Object.assign(e, { type: 'cancel', status: 'cancelled', cancelledAt: now(), refund: 0, reason });
    save(); return { ...e, reused: false };
  }
  function alight(id, stop = '', at = now()) {
    const e = find(id);
    if (!e || e.type !== 'commit') return { status: 'missing', id };
    if (state.events.some(x => x.type === 'alight' && x.id === id)) return { ...state.events.find(x => x.type === 'alight' && x.id === id), reused: true };
    const out = { type: 'alight', id, at, routeId: e.routeId, vehicleNo: e.vehicleNo, paid: e.charged, transfers: e.transfers, stop, status: 'alighted' };
    state.events.push(out); save(); return { ...out, reused: false };
  }
  return {
    begin, commit, cancel, alight, quote: input => quoteAirportBus({ ...input, previous: input.previous || lastAlight(), rules: R }),
    history(limit = 8) { return state.events.filter(e => e.type !== 'pending').slice(-limit).reverse().map(clean); },
    snapshot() { return clean(state); },
    clear() { state = { version: 1, events: [] }; save(); },
  };
}

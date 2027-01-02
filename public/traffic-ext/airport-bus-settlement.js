// Airport-coach fare settlement shared by the real ride controller and transit phone.
// The ledger is deliberately small, serializable and idempotent: boarding is charged once,
// cancellation refunds the active ride, and alighting opens the next-transfer window.
export const TRANSFER_WINDOW_MIN = 90;
export const LATE_TRANSFER_WINDOW_MIN = 120;
const KST_OFFSET_MS = 9 * 3600000;
// Airport-coach connections remain usable longer during the late-night service gap.
// Keep the applied window on the transfer record so a save/reload cannot change its rule.
export function transferWindowMinutes(at) {
  const kstHour = new Date(at + KST_OFFSET_MS).getUTCHours();
  return kstHour >= 21 || kstHour < 4 ? LATE_TRANSFER_WINDOW_MIN : TRANSFER_WINDOW_MIN;
}
const storedTransferWindow = transfer => Number.isSafeInteger(transfer?.windowMin) && transfer.windowMin > 0
  ? transfer.windowMin : TRANSFER_WINDOW_MIN;
const MAX_LEDGER = 24;
const INITIAL_BALANCE = 50000;
const VERSION = 1;
const safeMoney = n => Number.isSafeInteger(n) && n >= 0;
const text = (v, max = 160) => typeof v === 'string' && v.length <= max ? v : '';
const validRow = r => r && text(r.id, 100) && text(r.route, 120) && text(r.from) && text(r.to) &&
  safeMoney(r.charged) && safeMoney(r.refunded ?? 0) && Number.isSafeInteger(r.at) && r.at >= 0 &&
  (!r.transferTo || text(r.transferTo)) && (!r.transferWindowMin || Number.isSafeInteger(r.transferWindowMin)) &&
  (!r.transferExpiresAt || (Number.isSafeInteger(r.transferExpiresAt) && r.transferExpiresAt >= r.at));
const copyRow = row => row ? { ...row } : null;
const refundLimit = row => row?.status === 'completed' && Number.isSafeInteger(row.at)
  ? row.at + 10 * 60000 : null;
function ledgerSummary(ledger) {
  return ledger.reduce((out, row) => {
    out.rides++;
    if (row.status === 'completed' || row.status === 'refunded') out.completed++;
    if (row.status === 'canceled') out.canceled++;
    if (row.transfer) out.transfers++;
    out.charged += row.charged;
    out.refunded += row.refunded ?? 0;
    return out;
  }, { rides: 0, completed: 0, canceled: 0, transfers: 0, charged: 0, refunded: 0 });
}
const empty = () => ({ version: VERSION, balance: INITIAL_BALANCE, ledger: [], transfer: null, active: null });
function read(value) {
  if (!value || value.version !== VERSION || !safeMoney(value.balance) || !Array.isArray(value.ledger)) return empty();
  const ledger = value.ledger.slice(0, MAX_LEDGER).filter(validRow).map(r => ({ ...r }));
  const transfer = value.transfer && Number.isSafeInteger(value.transfer.at) && text(value.transfer.to)
    ? { at: value.transfer.at, to: value.transfer.to, windowMin: storedTransferWindow(value.transfer) } : null;
  const active = value.active && validRow({ ...value.active, refunded: value.active.refunded ?? 0 })
    ? { ...value.active, refunded: value.active.refunded ?? 0 } : null;
  return { version: VERSION, balance: value.balance, ledger, transfer, active };
}
function isAirport(route) {
  return route?.kind === 'airport' || route?.airport === true || route?.type === 'airportBus';
}
export function createAirportBusSettlement(sv, save, now = () => Date.now()) {
  let state = read(sv.airportBusSettlement);
  const publish = () => { sv.airportBusSettlement = state; save?.(); };
  const clearExpired = at => {
    if (state.transfer && at - state.transfer.at > storedTransferWindow(state.transfer) * 60000) {
      state.transfer = null;
      return true;
    }
    return false;
  };
  sv.airportBusSettlement = state;
  const snapshot = () => {
    const at = now();
    if (clearExpired(at)) publish();
    const transferMin = storedTransferWindow(state.transfer);
    const transferValid = !!state.transfer && at - state.transfer.at <= transferMin * 60000;
    return {
      balance: state.balance,
      transfer: transferValid,
      transferTo: transferValid ? state.transfer.to : '',
      transferStartedAt: transferValid ? state.transfer.at : null,
      transferExpiresAt: transferValid ? state.transfer.at + transferMin * 60000 : null,
      transferWindowMin: transferValid ? transferMin : 0,
      transferRemainingMin: transferValid ? Math.max(0, Math.ceil((state.transfer.at + transferMin * 60000 - at) / 60000)) : 0,
      active: copyRow(state.active),
      ledger: state.ledger.slice(0, 8).map(copyRow),
      summary: ledgerSummary(state.ledger),
      canRefund: !!state.ledger[0] && state.ledger[0].status === 'completed' && at <= refundLimit(state.ledger[0]),
      refundUntil: refundLimit(state.ledger[0]),
    };
  };
  const history = () => state.ledger.slice(0, MAX_LEDGER).map(copyRow);
  const quote = ({ route, air }) => {
    if (!isAirport(route)) return 0;
    const listed = air?.fare?.(route.from, route.to);
    if (safeMoney(listed) && listed) return listed;
    if (safeMoney(route.fare) && route.fare) return route.fare;
    const km = Number.isFinite(route.km) ? Math.max(0, route.km) : 0;
    return 100 * Math.round((9000 + 90 * km) / 100);
  };
  const board = ({ route, from, to, air, at = now() }) => {
    if (!isAirport(route)) return { ok: true, airport: false, charged: 0, transfer: false };
    clearExpired(at);
    if (state.active) return { ok: false, reason: 'duplicate' };
    const fare = quote({ route, air });
    const transfer = !!state.transfer && at - state.transfer.at <= storedTransferWindow(state.transfer) * 60000;
    const charged = transfer ? 0 : fare;
    if (state.balance < charged) return { ok: false, reason: 'insufficient', fare, balance: state.balance };
    state.balance -= charged;
    state.active = { id: 'ab-' + at + '-' + state.ledger.length, route: String(route.name || route.no || ''),
      from: String(from || ''), to: String(to || ''), charged, refunded: 0, at, transfer,
      windowMin: transfer ? storedTransferWindow(state.transfer) : 0 };
    publish();
    return { ok: true, airport: true, charged, transfer, balance: state.balance, fare };
  };
  const alight = ({ to, at = now() } = {}) => {
    if (!state.active) return { ok: true, airport: false, charged: 0, balance: state.balance };
    const active = state.active;
    active.to = String(to || active.to);
    const windowMin = transferWindowMinutes(at);
    const transferExpiresAt = at + windowMin * 60000;
    state.ledger.unshift({ ...active, status: 'completed', transferTo: active.to,
      transferWindowMin: windowMin, transferExpiresAt });
    state.ledger = state.ledger.slice(0, MAX_LEDGER);
    state.transfer = { at, to: active.to, windowMin };
    state.active = null;
    publish();
    return { ok: true, airport: true, charged: active.charged, transfer: !!active.transfer,
      balance: state.balance, transferWindowMin: windowMin, transferExpiresAt };
  };
  const cancel = ({ at = now() } = {}) => {
    if (!state.active) return { ok: true, refunded: 0, balance: state.balance };
    const active = state.active;
    state.balance += active.charged;
    state.ledger.unshift({ ...active, status: 'canceled', refunded: active.charged, at,
      refundReason: 'ride-canceled' });
    state.ledger = state.ledger.slice(0, MAX_LEDGER);
    state.active = null;
    publish();
    return { ok: true, refunded: active.charged, balance: state.balance };
  };
  const refundLast = ({ at = now() } = {}) => {
    const last = state.ledger[0];
    if (!last || last.status !== 'completed' || at > refundLimit(last)) return { ok: false, reason: 'not-refundable' };
    state.balance += last.charged;
    last.status = 'refunded'; last.refunded = last.charged; last.refundAt = at;
    last.refundReason = 'fare-refund';
    state.transfer = null;
    publish();
    return { ok: true, refunded: last.charged, balance: state.balance };
  };
  return { snapshot, history, quote, board, alight, cancel, refundLast, transferWindow: TRANSFER_WINDOW_MIN,
    lateTransferWindow: LATE_TRANSFER_WINDOW_MIN, transferWindowMinutes };
}

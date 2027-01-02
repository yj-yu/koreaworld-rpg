// Airport-bus fare settlement: one small, save-safe ledger shared by the phone UI and the ride controller.
// It deliberately owns only airport coach money; municipal and rail rides keep their existing journal.
export const TRANSFER_WINDOW_MIN = 30;
export const NIGHT_TRANSFER_WINDOW_MIN = 60;
export const NIGHT_TRANSFER_START = 21;
export const NIGHT_TRANSFER_END = 7;
const MAX_LEDGER = 24;
const DISPUTE_WINDOW_MIN = 30;
const INITIAL_BALANCE = 50000;
const safeMoney = n => Number.isSafeInteger(n) && n >= 0;
const transferMinutesFor = (at, hour = null) => {
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : new Date(at).getHours();
  return h >= NIGHT_TRANSFER_START || h < NIGHT_TRANSFER_END ? NIGHT_TRANSFER_WINDOW_MIN : TRANSFER_WINDOW_MIN;
};
const transferExpiry = transfer => transfer ? transfer.at + transfer.minutes * 60000 : null;
const disputeDifference = (row, expectedFare) => {
  if (!row || row.status !== 'completed' || !safeMoney(expectedFare) || expectedFare >= row.charged)
    return 0;
  return row.charged - expectedFare;
};
const text = (v, max = 140) => typeof v === 'string' && v.length <= max ? v : '';
const validRow = r => r && text(r.id, 80) && text(r.route, 100) && text(r.from, 160) && text(r.to, 160) &&
  safeMoney(r.charged) && safeMoney(r.refunded) && Number.isSafeInteger(r.at) && r.at > 0;

function read(value) {
  if (value?.version !== 1 || !safeMoney(value.balance) || !Array.isArray(value.ledger))
    return { version: 1, balance: INITIAL_BALANCE, ledger: [], transfer: null, active: null };
  const ledger = value.ledger.slice(0, MAX_LEDGER).filter(validRow).map(r => ({ ...r }));
  const transfer = value.transfer && Number.isSafeInteger(value.transfer.at) && text(value.transfer.to, 160)
    ? { at: value.transfer.at, to: value.transfer.to,
      minutes: Number.isSafeInteger(value.transfer.minutes) && value.transfer.minutes > 0 ? value.transfer.minutes : TRANSFER_WINDOW_MIN } : null;
  const active = value.active && validRow({ ...value.active, refunded: value.active.refunded ?? 0 })
    ? { ...value.active, refunded: value.active.refunded ?? 0 } : null;
  return { version: 1, balance: value.balance, ledger, transfer, active };
}

function publish(sv, value, save) {
  sv.airportBusSettlement = value;
  save?.();
}

export function createAirportBusSettlement(sv, save, now = () => Date.now()) {
  let state = read(sv.airportBusSettlement);
  publish(sv, state);
  const snapshot = () => {
    const at = now();
    clearExpired(at);
    const transferValid = !!state.transfer && at <= transferExpiry(state.transfer);
    return {
      balance: state.balance,
      transfer: transferValid,
      transferTo: transferValid ? state.transfer.to : '',
      transferStartedAt: transferValid ? state.transfer.at : null,
      transferExpiresAt: transferValid ? transferExpiry(state.transfer) : null,
      transferRemainingMin: transferValid ? Math.max(0, Math.ceil((transferExpiry(state.transfer) - at) / 60000)) : 0,
      active: state.active ? {
        id: state.active.id,
        route: state.active.route,
        from: state.active.from,
        to: state.active.to,
        charged: state.active.charged,
        transfer: state.active.transfer,
        at: state.active.at,
        boardedAt: state.active.at,
      } : null,
      // The UI receives copies so an old render cannot mutate the ledger.
      ledger: state.ledger.slice(0, 8).map(r => ({ ...r })),
    };
  };
  let wallet = null;
  const persist = () => publish(sv, state, save);
  const walletBalance = async () => {
    if (!wallet?.balance) return state.balance;
    const value = await wallet.balance();
    if (safeMoney(value)) state.balance = value;
    return state.balance;
  };
  const bindWallet = adapter => { wallet = adapter || null; return api; };
  const refreshWallet = async () => {
    if (!wallet) return state.balance;
    const balance = await walletBalance();
    persist();
    return balance;
  };
  const clearExpired = at => {
    if (state.transfer && at > transferExpiry(state.transfer)) state.transfer = null;
  };
  const quote = ({ route, air }) => {
    if (!route || route.kind !== 'airport') return 0;
    const listed = air?.fare?.(route.from, route.to);
    if (safeMoney(listed) && listed) return listed;
    if (safeMoney(route.fare) && route.fare) return route.fare;
    const km = Number.isFinite(route.km) ? Math.max(0, route.km) : 0;
    return 100 * Math.round((9000 + 90 * km) / 100);
  };
  const board = ({ route, from, to, air, at = now() }) => {
    clearExpired(at);
    if (!route || route.kind !== 'airport') return { ok: true, airport: false, charged: 0, transfer: false };
    if (state.active) return { ok: false, reason: 'duplicate' };
    const fare = quote({ route, air });
    const transfer = !!state.transfer && at <= transferExpiry(state.transfer);
    const charged = transfer ? 0 : fare;
    if (state.balance < charged) return { ok: false, reason: 'insufficient', fare, balance: state.balance };
    state.balance -= charged;
    state.active = { id: 'ab-' + at + '-' + state.ledger.length, route: String(route.name || route.no || ''),
      from: String(from || ''), to: String(to || ''), charged, refunded: 0, at, transfer };
    persist();
    return { ok: true, airport: true, charged, transfer, balance: state.balance, fare };
  };
  const alight = ({ to, at = now(), hour = null }) => {
    const active = state.active;
    if (!active) return { ok: true, airport: false, charged: 0 };
    active.to = String(to || active.to);
    const minutes = transferMinutesFor(at, hour);
    state.ledger.unshift({ ...active, status: 'completed', alightAt: at,
      transferTo: active.to, transferExpiresAt: at + minutes * 60000, transferMinutes: minutes });
    state.ledger = state.ledger.slice(0, MAX_LEDGER);
    state.transfer = { at, to: active.to, minutes };
    state.active = null;
    persist();
    return { ok: true, airport: true, charged: active.charged, transfer: active.transfer,
      balance: state.balance, transferExpiresAt: at + minutes * 60000, transferMinutes: minutes };
  };
  const cancel = ({ at = now() } = {}) => {
    if (!state.active) return { ok: true, refunded: 0, balance: state.balance };
    const active = state.active;
    state.balance += active.charged;
    state.ledger.unshift({ ...active, status: 'canceled', refunded: active.charged, at,
      canceledAt: at, transferTo: '', transferExpiresAt: null });
    state.ledger = state.ledger.slice(0, MAX_LEDGER);
    state.active = null;
    persist();
    return { ok: true, refunded: active.charged, balance: state.balance };
  };
  const boardWallet = async args => {
    if (!wallet) return board(args);
    const { route, from, to, air, at = now() } = args || {};
    clearExpired(at);
    if (!route || route.kind !== 'airport') return { ok: true, airport: false, charged: 0, transfer: false };
    if (state.active) return { ok: false, reason: 'duplicate' };
    const fare = quote({ route, air });
    const transfer = !!state.transfer && at <= transferExpiry(state.transfer);
    const charged = transfer ? 0 : fare;
    const funds = await walletBalance();
    if (funds < charged) return { ok: false, reason: 'insufficient', fare, balance: funds };
    if (charged && wallet.charge && (await wallet.charge(charged)) === false)
      return { ok: false, reason: 'insufficient', fare, balance: await walletBalance() };
    state.balance = await walletBalance();
    state.active = { id: 'ab-' + at + '-' + state.ledger.length, route: String(route.name || route.no || ''),
      from: String(from || ''), to: String(to || ''), charged, refunded: 0, at, transfer };
    persist();
    return { ok: true, airport: true, charged, transfer, balance: state.balance, fare };
  };
  const cancelWallet = async ({ at = now() } = {}) => {
    if (!wallet) return cancel({ at });
    if (!state.active) return { ok: true, refunded: 0, balance: await walletBalance() };
    const active = state.active;
    if (active.charged && wallet.refund && (await wallet.refund(active.charged)) === false)
      return { ok: false, reason: 'refund-failed', balance: await walletBalance() };
    state.balance = await walletBalance();
    state.ledger.unshift({ ...active, status: 'canceled', refunded: active.charged, at,
      canceledAt: at, transferTo: '', transferExpiresAt: null });
    state.ledger = state.ledger.slice(0, MAX_LEDGER); state.active = null;
    persist();
    return { ok: true, refunded: active.charged, balance: state.balance };
  };
  const refundLastWallet = async ({ at = now() } = {}) => {
    if (!wallet) return refundLast({ at });
    const last = state.ledger[0];
    if (!last || last.status !== 'completed' || at - last.at > 10 * 60000) return { ok: false, reason: 'not-refundable' };
    if (last.charged && wallet.refund && (await wallet.refund(last.charged)) === false)
      return { ok: false, reason: 'refund-failed', balance: await walletBalance() };
    state.balance = await walletBalance();
    last.status = 'refunded'; last.refunded = last.charged; last.refundAt = at; state.transfer = null;
    persist();
    return { ok: true, refunded: last.charged, balance: state.balance };
  };
  const disputeLast = ({ expectedFare, reason = '', at = now() } = {}) => {
    const last = state.ledger[0];
    const base = last?.alightAt || last?.at;
    const difference = disputeDifference(last, expectedFare);
    if (!difference || !base || at - base > DISPUTE_WINDOW_MIN * 60000)
      return { ok: false, reason: !last || last.status !== 'completed' ? 'not-disputable' : at - base > DISPUTE_WINDOW_MIN * 60000 ? 'dispute-expired' : 'invalid-difference' };
    last.status = 'adjusted';
    last.refunded = (last.refunded || 0) + difference;
    last.disputeAmount = difference;
    last.disputeExpectedFare = expectedFare;
    last.disputeReason = text(reason, 160);
    last.disputeAt = at;
    state.balance += difference;
    persist();
    return { ok: true, refunded: difference, expectedFare, balance: state.balance };
  };
  const disputeLastWallet = async ({ expectedFare, reason = '', at = now() } = {}) => {
    const last = state.ledger[0];
    const base = last?.alightAt || last?.at;
    const difference = disputeDifference(last, expectedFare);
    if (!difference || !base || at - base > DISPUTE_WINDOW_MIN * 60000)
      return { ok: false, reason: !last || last.status !== 'completed' ? 'not-disputable' : at - base > DISPUTE_WINDOW_MIN * 60000 ? 'dispute-expired' : 'invalid-difference' };
    if (wallet?.refund && (await wallet.refund(difference)) === false)
      return { ok: false, reason: 'refund-failed', balance: await walletBalance() };
    state.balance = await walletBalance();
    last.status = 'adjusted';
    last.refunded = (last.refunded || 0) + difference;
    last.disputeAmount = difference;
    last.disputeExpectedFare = expectedFare;
    last.disputeReason = text(reason, 160);
    last.disputeAt = at;
    persist();
    return { ok: true, refunded: difference, expectedFare, balance: state.balance };
  };
  const refundLast = ({ at = now() } = {}) => {
    const last = state.ledger[0];
    if (!last || last.status !== 'completed' || at - last.at > 10 * 60000) return { ok: false, reason: 'not-refundable' };
    state.balance += last.charged;
    last.status = 'refunded'; last.refunded = last.charged; last.refundAt = at;
    state.transfer = null;
    persist();
    return { ok: true, refunded: last.charged, balance: state.balance };
  };
  const api = { snapshot, quote, board, boardWallet, alight, cancel, cancelWallet, refundLast, refundLastWallet, disputeLast, disputeLastWallet, bindWallet, refreshWallet, transferWindow: TRANSFER_WINDOW_MIN };
  return api;
}

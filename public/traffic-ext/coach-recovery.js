// 결행·환승 실패를 운임과 분리해 보존하는 지방 공항 코치 여정 상태.
// Departure selection remains the caller's responsibility; this module only
// quarantines failed vehicles, picks a compatible replacement and survives saves.
const VERSION = 1;
const LIMIT = 24;
const keyOf = (stop, bus) => `${stop?.id ?? stop?.sn ?? stop?.name ?? ''}:${bus?.spawnN ?? bus?.id ?? bus?.krt ?? ''}`;
const same = (a, b) => a != null && b != null && String(a) === String(b);
const cleanText = value => typeof value === 'string' ? value.slice(0, 120) : '';
const finite = (value, fallback = 0) => Number.isFinite(+value) ? +value : fallback;

export function createCoachRecovery({ now = () => 0, toast = () => {} } = {}) {
  let state = { version: VERSION, active: null, failed: [], transfer: null };

  const trim = () => {
    state.failed = state.failed.filter(row => row.until > now()).slice(-LIMIT);
  };
  const notify = message => { if (message) toast(message); };

  function rememberTrip({ destination = '', origin = '', serviceId = '', stopId = '', selectedAt = now(), passenger = null } = {}) {
    state.active = {
      destination: cleanText(destination), origin: cleanText(origin),
      serviceId: cleanText(serviceId), stopId: cleanText(stopId),
      selectedAt: finite(selectedAt, now()), passenger
    };
    return state.active;
  }

  function quarantine({ bus, stop, destination = state.active?.destination || '', reason = 'departure-failed', until = now() + 90 } = {}) {
    trim();
    const row = {
      key: keyOf(stop, bus), stopId: cleanText(stop?.id ?? stop?.sn ?? stop?.name),
      serviceId: cleanText(bus?.krt ?? bus?.id), destination: cleanText(destination),
      reason: cleanText(reason) || 'departure-failed', until: finite(until, now() + 90)
    };
    state.failed = [...state.failed.filter(x => x.key !== row.key), row].slice(-LIMIT);
    return row;
  }

  function isQuarantined(clock, stop, bus) {
    trim();
    const key = keyOf(stop, bus);
    return state.failed.some(row => row.key === key && row.until > finite(clock, now()));
  }

  function replacement(alternatives = [], { stop, destination = state.active?.destination || '' } = {}) {
    trim();
    const wanted = cleanText(destination);
    return alternatives.find(bus =>
      bus && !isQuarantined(now(), stop, bus) &&
      (!wanted || !bus.destination || same(bus.destination, wanted) || bus.krt != null)
    ) || null;
  }

  function markDepartureFailed({ bus, stop, destination, reason, alternatives = [] } = {}) {
    const failed = quarantine({ bus, stop, destination, reason });
    const next = replacement(alternatives, { stop, destination });
    if (next) {
      state.active = { ...(state.active || {}), destination: cleanText(destination), serviceId: cleanText(next.krt ?? next.id), stopId: failed.stopId };
      notify(`결행된 버스 대신 ${next.showName || next.krt || '다음 버스'}를 다시 찾고 있어요`);
    } else {
      notify('버스가 결행되어 같은 행선지의 다음 편을 찾고 있어요');
    }
    return { failed, next };
  }

  function setItinerary({ origin = '', destination = '', legs = [], selectedAt = now() } = {}) {
    const safe = Array.isArray(legs) ? legs.slice(0, 8).map((leg, index) => ({
      index, from: cleanText(leg?.from), to: cleanText(leg?.to),
      serviceId: cleanText(leg?.serviceId), departAt: finite(leg?.departAt),
      arriveAt: finite(leg?.arriveAt), status: leg?.status === 'done' ? 'done' : 'planned'
    })) : [];
    state.active = {
      ...(state.active || {}), origin: cleanText(origin || state.active?.origin),
      destination: cleanText(destination || state.active?.destination),
      selectedAt: finite(selectedAt, now()), legs: safe, legIndex: safe.findIndex(leg => leg.status !== 'done')
    };
    if (state.active.legIndex < 0 && safe.length) state.active.legIndex = safe.length - 1;
    return state.active;
  }

  function currentLeg() {
    const legs = state.active?.legs;
    return Array.isArray(legs) && legs.length ? legs[state.active.legIndex ?? 0] || null : null;
  }

  function completeLeg({ serviceId = '', at = now() } = {}) {
    const leg = currentLeg();
    if (!leg || serviceId && leg.serviceId && serviceId !== leg.serviceId) return false;
    leg.status = 'done'; leg.completedAt = finite(at, now());
    const next = state.active.legs.findIndex((item, index) => index > (state.active.legIndex ?? 0) && item.status !== 'done');
    state.active.legIndex = next < 0 ? state.active.legs.length - 1 : next;
    state.transfer = null;
    return true;
  }

  function rankAlternatives(alternatives = [], { stop, destination = state.active?.destination || '', clock = now() } = {}) {
    const wanted = cleanText(destination);
    return alternatives.filter(bus => bus && !isQuarantined(clock, stop, bus))
      .map((bus, index) => ({ bus, index, direct: !wanted || !bus.destination || same(bus.destination, wanted) ? 0 : 1,
        departAt: finite(bus.departAt, clock), eta: finite(bus.eta, Infinity) }))
      .sort((a, b) => a.direct - b.direct || a.departAt - b.departAt || a.eta - b.eta || a.index - b.index)
      .map(row => row.bus);
  }

  function beginTransfer({ connectionId = '', fromStop = '', toStop = '', departAt = 0, arriveAt = 0, destination = '' } = {}) {
    state.transfer = {
      connectionId: cleanText(connectionId), fromStop: cleanText(fromStop), toStop: cleanText(toStop),
      departAt: finite(departAt), arriveAt: finite(arriveAt),
      destination: cleanText(destination || state.active?.destination), status: 'planned'
    };
    return state.transfer;
  }

  function boardTransfer(connectionId = '') {
    if (!state.transfer || (connectionId && state.transfer.connectionId !== connectionId)) return false;
    state.transfer.status = 'boarded';
    return true;
  }

  function markTransferFailed({ clock = now(), reason = 'transfer-missed', alternatives = [] } = {}) {
    if (!state.transfer) return null;
    state.transfer.status = 'missed';
    state.transfer.reason = cleanText(reason) || 'transfer-missed';
    state.transfer.failedAt = finite(clock, now());
    const next = rankAlternatives(alternatives, { stop: state.transfer.toStop, destination: state.transfer.destination, clock })[0] || null;
    if (next) {
      state.transfer.rebookedAs = cleanText(next.krt ?? next.id ?? next.showName);
      state.transfer.status = 'rebooked';
      notify(`환승에 실패해 ${next.showName || next.krt || '대체편'}으로 재예약했어요`);
    } else notify('환승에 실패해 다음 가능한 편을 찾고 있어요');
    return { transfer: state.transfer, next };
  }

  function checkTransfer(clock = now()) {
    const t = state.transfer;
    if (!t || t.status !== 'planned' || !Number.isFinite(t.departAt) || clock <= t.departAt) return null;
    return markTransferFailed({ clock });
  }

  function snapshot() {
    trim();
    return JSON.stringify({ version: VERSION, active: state.active, failed: state.failed, transfer: state.transfer });
  }

  function restore(value) {
    let parsed;
    try { parsed = typeof value === 'string' ? JSON.parse(value) : value; } catch { return false; }
    if (!parsed || parsed.version !== VERSION || !Array.isArray(parsed.failed)) return false;
    state = {
      version: VERSION,
      active: parsed.active && typeof parsed.active === 'object' ? parsed.active : null,
      failed: parsed.failed.filter(x => x && typeof x.key === 'string' && Number.isFinite(+x.until)).slice(-LIMIT),
      transfer: parsed.transfer && typeof parsed.transfer === 'object' ? parsed.transfer : null
    };
    trim();
    return true;
  }

  return {
    rememberTrip, setItinerary, currentLeg, completeLeg, quarantine, isQuarantined, replacement, rankAlternatives, markDepartureFailed,
    beginTransfer, boardTransfer, markTransferFailed, checkTransfer, snapshot, restore,
    get state() { trim(); return { version: VERSION, active: state.active, failed: [...state.failed], transfer: state.transfer }; }
  };
}

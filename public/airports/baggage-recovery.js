// Baggage remains recoverable across a delayed handoff and a later terminal visit.
// The state machine is serializable so callers can persist it with the normal save slot.
export const BAGGAGE_STATES = Object.freeze({
  accepted: 'accepted',
  delayed: 'delayed',
  claimed: 'claimed',
  cancelled: 'cancelled',
});

const finite = value => Number.isFinite(value) ? value : 0;
const snapshot = record => record ? { ...record } : null;
const copy = record => record ? {
  ...record,
  flight: record.flight ? { ...record.flight } : null,
} : null;

export function createBaggageRecovery({ clock = () => Date.now(), delayMs = 0 } = {}) {
  const records = new Map();
  const at = value => finite(value ?? clock());

  function accepted({ tag, flight = null, acceptedAt = at(), availableAt = null } = {}) {
    if (!tag) return null;
    const old = records.get(tag);
    if (old?.state === BAGGAGE_STATES.claimed || old?.state === BAGGAGE_STATES.cancelled) {
      return copy(old);
    }
    const record = {
      tag,
      flight: flight ? { slot: flight.slot, number: flight.number, to: flight.dest?.code ?? flight.to } : null,
      acceptedAt: at(acceptedAt),
      availableAt: availableAt == null ? at(acceptedAt) + Math.max(0, delayMs) : at(availableAt),
      state: old?.state === BAGGAGE_STATES.delayed ? old.state : BAGGAGE_STATES.accepted,
      reason: old?.reason ?? null,
      claimedAt: null,
      cancelledAt: null,
    };
    records.set(tag, record);
    return copy(record);
  }

  function status(tag, now = at()) {
    const record = records.get(tag);
    if (!record) return null;
    if (record.state === BAGGAGE_STATES.delayed && at(now) >= record.availableAt) {
      record.state = BAGGAGE_STATES.accepted;
      record.reason = null;
    }
    return copy(record);
  }

  function delay(tag, { until = at(), reason = 'delayed' } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed || record.state === BAGGAGE_STATES.cancelled) return null;
    record.state = BAGGAGE_STATES.delayed;
    record.availableAt = Math.max(record.availableAt, at(until));
    record.reason = reason;
    return copy(record);
  }

  function cancel(tag, { at: cancelledAt = at(), reason = 'cancelled' } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed) return null;
    record.state = BAGGAGE_STATES.cancelled;
    record.cancelledAt = at(cancelledAt);
    record.reason = reason;
    return copy(record);
  }

  function claim(tag, now = at()) {
    const record = records.get(tag);
    if (!record) return { ok: false, reason: 'unknown' };
    const current = status(tag, now);
    if (current.state === BAGGAGE_STATES.delayed) return { ok: false, reason: 'delayed', record: current };
    if (current.state === BAGGAGE_STATES.cancelled) return { ok: false, reason: 'cancelled', record: current };
    if (current.state === BAGGAGE_STATES.claimed) return { ok: false, reason: 'already-claimed', record: current };
    record.state = BAGGAGE_STATES.claimed;
    record.claimedAt = at(now);
    return { ok: true, record: copy(record) };
  }

  function revisit(tag, now = at()) {
    const record = status(tag, now);
    if (!record) return { found: false, canClaim: false, claimed: false, cancelled: false };
    return {
      found: true,
      canClaim: record.state === BAGGAGE_STATES.accepted,
      claimed: record.state === BAGGAGE_STATES.claimed,
      cancelled: record.state === BAGGAGE_STATES.cancelled,
      delayed: record.state === BAGGAGE_STATES.delayed,
      record,
    };
  }

  function exportState() {
    return [...records.values()].map(copy);
  }

  function restoreState(saved) {
    const rows = typeof saved === 'string' ? JSON.parse(saved) : saved;
    if (!Array.isArray(rows)) return 0;
    let restored = 0;
    for (const row of rows) {
      if (!row?.tag || !Object.values(BAGGAGE_STATES).includes(row.state)) continue;
      records.set(row.tag, copy(row));
      restored++;
    }
    return restored;
  }

  return {
    accepted, status, delay, cancel, claim, revisit,
    exportState,
    restoreState,
    size: () => records.size,
  };
}

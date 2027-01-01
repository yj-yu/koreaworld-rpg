// Baggage stays claimable across a delayed handoff and a later terminal visit.
// This is deliberately a small state machine: callers own UI, storage and clocks.
export const BAGGAGE_STATES = Object.freeze({
  accepted: 'accepted',
  delayed: 'delayed',
  claimed: 'claimed',
});

const finite = value => Number.isFinite(value) ? value : 0;
const snapshot = record => record ? { ...record } : null;

export function createBaggageRecovery({ clock = () => Date.now(), delayMs = 0 } = {}) {
  const records = new Map();
  const at = value => finite(value ?? clock());

  function accepted({ tag, flight = null, acceptedAt = at(), availableAt = null } = {}) {
    if (!tag) return null;
    const old = records.get(tag);
    if (old?.state === BAGGAGE_STATES.claimed) return snapshot(old);
    const record = {
      tag,
      flight: flight ? { slot: flight.slot, number: flight.number, to: flight.dest?.code ?? flight.to } : null,
      acceptedAt: at(acceptedAt),
      availableAt: availableAt == null ? at(acceptedAt) + Math.max(0, delayMs) : at(availableAt),
      state: old?.state === BAGGAGE_STATES.delayed ? old.state : BAGGAGE_STATES.accepted,
      reason: old?.reason ?? null,
      claimedAt: null,
    };
    records.set(tag, record);
    return snapshot(record);
  }

  function status(tag, now = at()) {
    const record = records.get(tag);
    if (!record) return null;
    if (record.state === BAGGAGE_STATES.delayed && at(now) >= record.availableAt) {
      record.state = BAGGAGE_STATES.accepted;
      record.reason = null;
    }
    return snapshot(record);
  }

  function delay(tag, { until = at(), reason = 'delayed' } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed) return null;
    record.state = BAGGAGE_STATES.delayed;
    record.availableAt = Math.max(record.availableAt, at(until));
    record.reason = reason;
    return snapshot(record);
  }

  function claim(tag, now = at()) {
    const record = records.get(tag);
    if (!record) return { ok: false, reason: 'unknown' };
    const current = status(tag, now);
    if (current.state === BAGGAGE_STATES.delayed) return { ok: false, reason: 'delayed', record: current };
    if (current.state === BAGGAGE_STATES.claimed) return { ok: false, reason: 'already-claimed', record: current };
    record.state = BAGGAGE_STATES.claimed;
    record.claimedAt = at(now);
    return { ok: true, record: snapshot(record) };
  }

  function revisit(tag, now = at()) {
    const record = status(tag, now);
    if (!record) return { found: false, canClaim: false, claimed: false };
    return {
      found: true,
      canClaim: record.state === BAGGAGE_STATES.accepted,
      claimed: record.state === BAGGAGE_STATES.claimed,
      delayed: record.state === BAGGAGE_STATES.delayed,
      record,
    };
  }

  return { accepted, status, delay, claim, revisit, size: () => records.size };
}

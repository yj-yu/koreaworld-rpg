// Regional-airport baggage lifecycle shared by bag drop and the later recovery desk.
// Records are deliberately plain data so save/restore does not retain UI or scene objects.
export const BAGGAGE_STATES = Object.freeze({
  accepted: 'accepted',
  delayed: 'delayed',
  claimed: 'claimed',
  cancelled: 'cancelled',
});
export const BAGGAGE_LOCATIONS = Object.freeze({
  arrivalBelt: 'arrival-belt',
  recoveryDesk: 'baggage-desk',
  alternateTerminal: 'alternate-terminal',
});
const LOCATIONS = new Set(Object.values(BAGGAGE_LOCATIONS));
const finite = value => Number.isFinite(value) ? value : 0;
const copy = record => record ? {
  ...record,
  flight: record.flight ? { ...record.flight } : null,
  notice: record.notice ? { ...record.notice } : null,
} : null;
const validLocation = value => LOCATIONS.has(value) ? value : BAGGAGE_LOCATIONS.arrivalBelt;
const nowOf = (value, clock) => finite(value ?? clock());

export function createBaggageRecovery({ clock = () => Date.now(), delayMs = 0 } = {}) {
  const records = new Map();
  const at = value => nowOf(value, clock);

  function accepted({
    tag, flight = null, acceptedAt = at(), availableAt = null,
    ownerId = null, delegateCode = null, location = BAGGAGE_LOCATIONS.arrivalBelt,
  } = {}) {
    if (!tag) return null;
    const old = records.get(tag);
    if (old?.state === BAGGAGE_STATES.claimed || old?.state === BAGGAGE_STATES.cancelled) return copy(old);
    const record = {
      tag,
      flight: flight ? { slot: flight.slot, number: flight.number, to: flight.dest?.code ?? flight.to } : null,
      acceptedAt: at(acceptedAt),
      availableAt: availableAt == null ? at(acceptedAt) + Math.max(0, delayMs) : at(availableAt),
      state: old?.state === BAGGAGE_STATES.delayed ? old.state : BAGGAGE_STATES.accepted,
      reason: old?.reason ?? null,
      location: validLocation(old?.location ?? location),
      ownerId: old?.ownerId ?? ownerId,
      delegateCode: old?.delegateCode ?? delegateCode,
      claimedAt: old?.claimedAt ?? null,
      claimedBy: old?.claimedBy ?? null,
      payoutGranted: old?.payoutGranted === true,
      cancelledAt: old?.cancelledAt ?? null,
      notice: old?.notice ?? null,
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
      record.notice = null;
    }
    return copy(record);
  }

  function delay(tag, { until = at(), reason = 'delayed', location } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed || record.state === BAGGAGE_STATES.cancelled) return null;
    record.state = BAGGAGE_STATES.delayed;
    record.availableAt = Math.max(record.availableAt, at(until));
    if (location) record.location = validLocation(location);
    record.reason = reason;
    record.notice = { kind: 'delay', reason, until: record.availableAt, location: record.location };
    return copy(record);
  }

  function move(tag, { location, until = null, reason = 'handoff-location-changed' } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed || record.state === BAGGAGE_STATES.cancelled || !location) return null;
    record.location = validLocation(location);
    if (until != null && at(until) > at()) {
      record.state = BAGGAGE_STATES.delayed;
      record.availableAt = Math.max(record.availableAt, at(until));
      record.reason = reason;
      record.notice = { kind: 'location-change', reason, until: record.availableAt, location: record.location };
    } else {
      record.notice = { kind: 'location-change', reason, until: record.availableAt, location: record.location };
    }
    return copy(record);
  }

  function cancel(tag, { at: cancelledAt = at(), reason = 'cancelled' } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed) return null;
    record.state = BAGGAGE_STATES.cancelled;
    record.cancelledAt = at(cancelledAt);
    record.reason = reason;
    record.notice = { kind: 'cancelled', reason, location: record.location };
    return copy(record);
  }

  function claim(tag, options = at()) {
    const opts = typeof options === 'number' ? { now: options } : (options || {});
    const record = records.get(tag);
    if (!record) return { ok: false, reason: 'unknown', rewardGranted: false };
    const current = status(tag, opts.now);
    if (current.state === BAGGAGE_STATES.delayed) return { ok: false, reason: 'delayed', record: current, rewardGranted: false };
    if (current.state === BAGGAGE_STATES.cancelled) return { ok: false, reason: 'cancelled', record: current, rewardGranted: false };
    if (current.state === BAGGAGE_STATES.claimed) return { ok: false, reason: 'already-claimed', record: current, rewardGranted: false };
    if (opts.location && opts.location !== record.location) return { ok: false, reason: 'wrong-location', record: current, rewardGranted: false };
    const recipient = opts.recipient ?? 'owner';
    if (recipient === 'delegate') {
      if (!record.delegateCode || opts.delegateCode !== record.delegateCode) {
        return { ok: false, reason: 'delegate-not-authorized', record: current, rewardGranted: false };
      }
    } else if (record.ownerId != null && opts.ownerId != null && opts.ownerId !== record.ownerId) {
      return { ok: false, reason: 'owner-mismatch', record: current, rewardGranted: false };
    }
    record.state = BAGGAGE_STATES.claimed;
    record.claimedAt = at(opts.now);
    record.claimedBy = recipient;
    record.payoutGranted = true;
    record.notice = null;
    return { ok: true, record: copy(record), rewardGranted: true };
  }

  function revisit(tag, options = at()) {
    const opts = typeof options === 'number' ? { now: options } : (options || {});
    const record = status(tag, opts.now);
    if (!record) return { found: false, canClaim: false, claimed: false, cancelled: false, delayed: false };
    return {
      found: true,
      canClaim: record.state === BAGGAGE_STATES.accepted,
      claimed: record.state === BAGGAGE_STATES.claimed,
      cancelled: record.state === BAGGAGE_STATES.cancelled,
      delayed: record.state === BAGGAGE_STATES.delayed,
      location: record.location,
      notice: record.notice,
      record,
    };
  }

  function notice(tag, now = at()) {
    const record = status(tag, now);
    return record?.notice ? { ...record.notice, tag } : null;
  }

  function exportState() { return [...records.values()].map(copy); }

  function restoreState(saved) {
    let rows;
    try { rows = typeof saved === 'string' ? JSON.parse(saved) : saved; } catch { return 0; }
    if (!Array.isArray(rows)) return 0;
    let restored = 0;
    for (const row of rows) {
      if (!row?.tag || !Object.values(BAGGAGE_STATES).includes(row.state)) continue;
      records.set(row.tag, {
        ...row,
        location: validLocation(row.location),
        payoutGranted: row.payoutGranted === true,
        notice: row.notice ? { ...row.notice } : null,
        flight: row.flight ? { ...row.flight } : null,
      });
      restored++;
    }
    return restored;
  }

  return {
    accepted, status, delay, move, cancel, claim, revisit, notice,
    exportState, restoreState, size: () => records.size,
  };
}

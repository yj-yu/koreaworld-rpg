// Regional-airport baggage lifecycle shared by bag drop and the later recovery desk.
// Records are plain data so save and restore never retain UI or scene objects.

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

/**
 * Build a terminal-scoped baggage tag. A slot number alone is not a safe
 * identity because regional airports can reuse the same timetable slot in
 * separate terminals. Keep legacy tags readable; new intake tags are unique
 * within the airport save bucket and remain stable across reloads.
 */
export function baggageTag({ airport, terminal, slot } = {}) {
  const clean = value => String(value ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const airportPart = clean(airport).slice(0, 4) || 'KOR';
  const terminalPart = clean(terminal).slice(-8) || 'TERM';
  const slotNumber = Number.isFinite(Number(slot)) ? Math.max(0, Math.floor(Number(slot))) : 0;
  return 'KO-' + airportPart + '-' + terminalPart + '-' + String(slotNumber).padStart(4, '0');
}
const LOCATIONS = new Set(Object.values(BAGGAGE_LOCATIONS));
const STATES = new Set(Object.values(BAGGAGE_STATES));
const MAX_NOTIFICATIONS = 32;
const finite = value => Number.isFinite(value) ? value : 0;
const validLocation = value => LOCATIONS.has(value) ? value : BAGGAGE_LOCATIONS.arrivalBelt;
const nowOf = (value, clock) => finite(value ?? clock());

const copy = record => record ? {
  ...record,
  flight: record.flight ? { ...record.flight } : null,
  notice: record.notice ? { ...record.notice } : null,
  reward: record.reward ? { ...record.reward } : null,
  notifications: Array.isArray(record.notifications)
    ? record.notifications.map(item => ({ ...item }))
    : [],
} : null;

const result = (ok, reason, record = null, extra = {}) => ({
  ok, reason, record: copy(record), rewardGranted: false, ...extra,
});

export function createBaggageRecovery({
  clock = () => Date.now(),
  delayMs = 0,
  defaultReward = 0,
} = {}) {
  const records = new Map();
  let nextNoticeId = 1;
  // Accept both the runtime callback and the small { now() } clock adapter
  // used by save/re-entry harnesses. Keeping one normalized function avoids
  // a restore path crashing before the desk can render its state.
  const readClock = typeof clock === 'function' ? clock : clock?.now;
  const at = value => nowOf(value, typeof readClock === 'function' ? readClock : () => Date.now());
  const touch = record => { record.revision = Number.isInteger(record.revision) ? record.revision + 1 : 1; return record.revision; };

  function queue(record, kind, payload = {}) {
    const item = {
      id: nextNoticeId++,
      tag: record.tag,
      kind,
      ...payload,
      at: at(payload.at),
      location: record.location,
    };
    record.notice = { ...item };
    record.notifications = Array.isArray(record.notifications)
      ? record.notifications
      : [];
    record.notifications.push(item);
    if (record.notifications.length > MAX_NOTIFICATIONS) {
      record.notifications.splice(0, record.notifications.length - MAX_NOTIFICATIONS);
    }
    return item;
  }

  function normaliseReward(reward, rewardAmount) {
    if (reward && typeof reward === 'object') {
      return {
        amount: finite(reward.amount),
        id: reward.id || null,
        granted: reward.granted === true,
      };
    }
    return {
      amount: Math.max(0, finite(rewardAmount ?? defaultReward)),
      id: null,
      granted: false,
    };
  }

  function accepted({
    tag,
    flight = null,
    acceptedAt = at(),
    availableAt = null,
    checkInClosesAt = null,
    ownerId = null,
    delegateCode = null,
    delegateExpiresAt = null,
    location = BAGGAGE_LOCATIONS.arrivalBelt,
    rewardAmount = defaultReward,
    handoffAt = null,
  } = {}) {
    if (!tag) return null;
    const acceptedTime = at(acceptedAt);
    const closingTime = checkInClosesAt == null ? null : at(checkInClosesAt);
    if (closingTime != null && acceptedTime >= closingTime) {
      return result(false, 'intake-closed', null, {
        tag,
        acceptedAt: acceptedTime,
        checkInClosesAt: closingTime,
      });
    }

    const old = records.get(tag);
    // A repeated intake tap must be idempotent. Never reset an active record,
    // its delay notice, handoff location, or one-time reward state.
    if (old && (old.state === BAGGAGE_STATES.accepted || old.state === BAGGAGE_STATES.delayed)) {
      return copy(old);
    }
    if (old?.state === BAGGAGE_STATES.claimed || old?.state === BAGGAGE_STATES.cancelled) {
      return copy(old);
    }

    const record = {
      tag,
      flight: flight
        ? { slot: flight.slot, number: flight.number, to: flight.dest?.code ?? flight.to, terminal: flight.terminal ?? null }
        : null,
      acceptedAt: acceptedTime,
      revision: 1,
      checkInClosesAt: closingTime,
      availableAt: availableAt == null
        ? acceptedTime + Math.max(0, delayMs)
        : at(availableAt),
      state: old?.state === BAGGAGE_STATES.delayed
        ? old.state
        : BAGGAGE_STATES.accepted,
      reason: old?.reason ?? null,
      location: validLocation(old?.location ?? location),
      // Keep the physical handoff point with the record so a save/reload
      // cannot silently move an already-rerouted suitcase back to belt zero.
      handoffAt: Array.isArray(old?.handoffAt)
        ? [...old.handoffAt]
        : (Array.isArray(handoffAt) && handoffAt.length >= 2
          ? [finite(handoffAt[0]), finite(handoffAt[1])]
          : null),
      ownerId: old?.ownerId ?? ownerId,
      delegateCode: old?.delegateCode ?? delegateCode,
      delegateExpiresAt: old?.delegateExpiresAt ?? (
        delegateExpiresAt == null ? null : at(delegateExpiresAt)
      ),
      claimedAt: old?.claimedAt ?? null,
      claimedBy: old?.claimedBy ?? null,
      payoutGranted: old?.payoutGranted === true,
      cancelledAt: old?.cancelledAt ?? null,
      notice: old?.notice ?? null,
      notifications: Array.isArray(old?.notifications)
        ? old.notifications.map(item => ({ ...item }))
        : [],
      reward: normaliseReward(old?.reward, rewardAmount),
    };
    records.set(tag, record);
    return copy(record);
  }

  function status(tag, now = at()) {
    const record = records.get(tag);
    if (!record) return null;
    if (record.state === BAGGAGE_STATES.delayed && at(now) >= record.availableAt) {
      touch(record);
      record.state = BAGGAGE_STATES.accepted;
      record.reason = null;
      record.notice = null;
    }
    return copy(record);
  }

  function delay(tag, {
    until = at(),
    reason = 'delayed',
    location,
    handoffAt = null,
    at: noticeAt,
  } = {}) {
    // Normalize an elapsed delay before another desk action mutates the
    // record. Direct callers (including restored desk sessions) must observe
    // the same ready state as revisit()/claim(), even when no view was read
    // between the timer expiring and this mutation.
    const record = records.get(tag);
    if (record) status(tag, at());
    const current = records.get(tag);
    if (!current || current.state === BAGGAGE_STATES.claimed ||
        current.state === BAGGAGE_STATES.cancelled) return null;
    current.state = BAGGAGE_STATES.delayed;
    current.availableAt = Math.max(current.availableAt, at(until));
    if (location) current.location = validLocation(location);
    if (Array.isArray(handoffAt) && handoffAt.length >= 2) {
      current.handoffAt = [finite(handoffAt[0]), finite(handoffAt[1])];
    }
    current.reason = reason;
    touch(current);
    queue(current, 'delay', {
      reason,
      until: record.availableAt,
      at: noticeAt,
    });
    return copy(current);
  }

  function move(tag, {
    location,
    until = null,
    reason = 'handoff-location-changed',
    at: noticeAt,
    handoffAt = null,
  } = {}) {
    // A reroute may be the first action after the delay window elapsed.
    // Resolve that timer before checking terminal state, otherwise a direct
    // move() call can strand an already-available bag in delayed forever.
    const record = records.get(tag);
    if (record) status(tag, at());
    const current = records.get(tag);
    if (!current || current.state === BAGGAGE_STATES.claimed ||
        current.state === BAGGAGE_STATES.cancelled || !location) return null;
    const nextLocation = validLocation(location);
    if (current.location === nextLocation && until == null) return copy(current);
    current.location = nextLocation;
    if (Array.isArray(handoffAt) && handoffAt.length >= 2) {
      current.handoffAt = [finite(handoffAt[0]), finite(handoffAt[1])];
    }
    const readyAt = until == null ? null : at(until);
    if (readyAt != null && readyAt > at()) {
      current.state = BAGGAGE_STATES.delayed;
      current.availableAt = Math.max(current.availableAt, readyAt);
      current.reason = reason;
    }
    touch(current);
    queue(current, 'location-change', {
      reason,
      until: record.availableAt,
      at: noticeAt,
    });
    return copy(current);
  }

  function cancel(tag, {
    at: cancelledAt = at(),
    reason = 'cancelled',
  } = {}) {
    const record = records.get(tag);
    if (!record || record.state === BAGGAGE_STATES.claimed) return null;
    record.state = BAGGAGE_STATES.cancelled;
    record.cancelledAt = at(cancelledAt);
    record.reason = reason;
    touch(record);
    queue(record, 'cancelled', { reason, at: cancelledAt });
    return copy(record);
  }

  function grantReward(record, recipient) {
    if (!record || record.payoutGranted || record.reward?.granted) return false;
    record.payoutGranted = true;
    record.reward = {
      ...(record.reward || { amount: 0, id: null }),
      granted: true,
      id: record.reward?.id || `${record.tag}:${record.claimedAt}:${recipient}`,
    };
    return true;
  }

  function claim(tag, options = at()) {
    const opts = typeof options === 'number' ? { now: options } : (options || {});
    const record = records.get(tag);
    if (!record) return result(false, 'unknown');
    const current = status(tag, opts.now);
    if (current.state === BAGGAGE_STATES.delayed) {
      return result(false, 'delayed', current);
    }
    if (current.state === BAGGAGE_STATES.cancelled) {
      return result(false, 'cancelled', current);
    }
    if (current.state === BAGGAGE_STATES.claimed) {
      return result(false, 'already-claimed', current);
    }
    if (opts.location && opts.location !== record.location) {
      return result(false, 'wrong-location', current);
    }

    const recipient = opts.recipient ?? 'owner';
    if (recipient !== 'owner' && recipient !== 'delegate') {
      return result(false, 'invalid-recipient', current);
    }
    if (recipient === 'delegate') {
      const expired = record.delegateExpiresAt != null &&
        at(opts.now) >= record.delegateExpiresAt;
      if (!record.delegateCode || opts.delegateCode !== record.delegateCode || expired) {
        return result(false, expired ? 'delegate-expired' : 'delegate-not-authorized', current);
      }
    } else if (record.ownerId != null && opts.ownerId !== record.ownerId) {
      return result(false, 'owner-not-verified', current);
    }

    record.state = BAGGAGE_STATES.claimed;
    record.claimedAt = at(opts.now);
    record.claimedBy = recipient;
    record.notice = null;
    touch(record);
    const rewardGranted = grantReward(record, recipient);
    return {
      ok: true,
      reason: null,
      record: copy(record),
      rewardGranted,
      reward: record.reward ? { ...record.reward } : null,
    };
  }

  function revisit(tag, options = at()) {
    const opts = typeof options === 'number' ? { now: options } : (options || {});
    const record = status(tag, opts.now);
    if (!record) {
      return {
        found: false, canClaim: false, claimed: false, cancelled: false,
        delayed: false, nextAction: 'unknown',
      };
    }
    const nextAction = record.state === BAGGAGE_STATES.delayed
      ? 'return-after-delay'
      : record.state === BAGGAGE_STATES.accepted
        ? 'claim-at-location'
        : record.state === BAGGAGE_STATES.claimed
          ? 'complete'
          : 'contact-desk';
    return {
      found: true,
      canClaim: record.state === BAGGAGE_STATES.accepted,
      claimed: record.state === BAGGAGE_STATES.claimed,
      cancelled: record.state === BAGGAGE_STATES.cancelled,
      delayed: record.state === BAGGAGE_STATES.delayed,
      location: record.location,
      notice: record.notice,
      nextAction,
      record,
    };
  }

  function notice(tag, now = at()) {
    const record = status(tag, now);
    return record?.notice ? { ...record.notice, tag } : null;
  }

  function pollNotices({ afterId = 0, limit = 20 } = {}) {
    const max = Math.max(1, Math.min(100, Math.floor(limit)));
    const items = [];
    for (const record of records.values()) {
      for (const item of record.notifications || []) {
        if (item.id > afterId && !item.acknowledged) items.push({ ...item });
      }
    }
    items.sort((a, b) => a.id - b.id);
    const page = items.slice(0, max);
    return {
      items: page,
      nextId: page.length ? page[page.length - 1].id : afterId,
      hasMore: items.length > page.length,
    };
  }

  function acknowledgeNotice(id) {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId < 1) return false;
    for (const record of records.values()) {
      const index = (record.notifications || []).findIndex(item => item.id === numericId);
      if (index >= 0) {
        record.notifications[index] = {
          ...record.notifications[index],
          acknowledged: true,
        };
        return true;
      }
    }
    return false;
  }

  // Used when a player leaves the terminal and later re-enters. Only active
  // records for this owner and terminal can resurrect the physical baggage loop.
  function activeFor(ownerId, terminal = null) {
    // Re-entry is often the first read after a player was away from the
    // terminal. Normalize expired delay windows before choosing the record,
    // otherwise the physical restore path can resurrect an already-ready bag
    // as delayed and hide the claim desk until another frame advances it.
    const now = at();
    for (const record of records.values()) status(record.tag, now);
    const rows = [...records.values()].filter(record =>
      record.ownerId === ownerId &&
      (record.state === BAGGAGE_STATES.accepted || record.state === BAGGAGE_STATES.delayed) &&
      (!terminal || record.flight?.terminal === terminal));
    rows.sort((a, z) => z.acceptedAt - a.acceptedAt);
    return rows[0] ? copy(rows[0]) : null;
  }

  function rewardStatus(tag) {
    const record = records.get(tag);
    if (!record) return { found: false, granted: false, amount: 0, id: null };
    return {
      found: true,
      granted: record.payoutGranted === true || record.reward?.granted === true,
      amount: record.reward?.amount || 0,
      id: record.reward?.id || null,
    };
  }

  // A compact, save-safe manifest for the rendered recovery desk. It keeps
  // eligibility and the physical handoff together so a re-entry UI cannot
  // accidentally show a fresh claim while the record is still delayed.
  function manifest(tag, now = at()) {
    const record = status(tag, now);
    if (!record) return { found: false, tag, canClaim: false, canDelegate: false };
    const ready = record.state === BAGGAGE_STATES.accepted;
    const delegateExpired = record.delegateExpiresAt != null && at(now) >= record.delegateExpiresAt;
    return {
      found: true,
      tag: record.tag,
      state: record.state,
      flight: record.flight ? { ...record.flight } : null,
      location: record.location,
      acceptedAt: record.acceptedAt,
      checkInClosesAt: record.checkInClosesAt,
      availableAt: record.availableAt,
      remainingMs: record.state === BAGGAGE_STATES.delayed && record.availableAt != null
        ? Math.max(0, record.availableAt - at(now))
        : 0,
      handoffAt: Array.isArray(record.handoffAt) ? [...record.handoffAt] : null,
      ownerId: record.ownerId,
      delegateCode: record.delegateCode,
      delegateExpiresAt: record.delegateExpiresAt,
      delegateExpired,
      canClaim: ready,
      canDelegate: ready && !!record.delegateCode && !delegateExpired,
      claimedBy: record.claimedBy,
      claimedAt: record.claimedAt,
      reward: record.reward ? { ...record.reward } : null,
      payoutGranted: record.payoutGranted === true,
      revision: record.revision,
      notice: record.notice ? { ...record.notice } : null,
    };
  }

  function exportState() {
    // Saves are authoritative snapshots, so do not persist an elapsed delay
    // merely because no UI happened to read the record before autosave.
    const now = at();
    for (const record of records.values()) status(record.tag, now);
    return [...records.values()].map(copy);
  }

  function restoreState(saved) {
    let rows;
    try {
      rows = typeof saved === 'string' ? JSON.parse(saved) : saved;
    } catch {
      return 0;
    }
    if (!Array.isArray(rows)) return 0;
    let restored = 0;
    for (const row of rows) {
      if (!row?.tag || !STATES.has(row.state) || records.has(row.tag)) continue;
      const notifications = Array.isArray(row.notifications)
        ? row.notifications.map(item => ({ ...item }))
        : [];
      for (const item of notifications) {
        if (Number.isInteger(item.id)) nextNoticeId = Math.max(nextNoticeId, item.id + 1);
      }
      records.set(row.tag, {
        ...row,
        revision: Number.isInteger(row.revision) ? row.revision : 1,
        location: validLocation(row.location),
        payoutGranted: row.payoutGranted === true,
        notice: row.notice ? { ...row.notice } : null,
        notifications,
        reward: normaliseReward(row.reward, 0),
        flight: row.flight ? { ...row.flight } : null,
        handoffAt: Array.isArray(row.handoffAt) && row.handoffAt.length >= 2
          ? [finite(row.handoffAt[0]), finite(row.handoffAt[1])]
          : null,
      });
      restored++;
    }
    return restored;
  }

  return {
    accepted,
    status,
    delay,
    move,
    cancel,
    claim,
    revisit,
    notice,
    pollNotices,
    acknowledgeNotice,
    rewardStatus,
    manifest,
    activeFor,
    exportState,
    restoreState,
    size: () => records.size,
  };
}

import { BAGGAGE_STATES, createBaggageRecovery } from './baggage-recovery.js';

export const BAGGAGE_DELAY_NOTICE_MS = 45_000;

export const BAGGAGE_FLOW_STEPS = Object.freeze({
  choice: 'choice',
  waiting: 'waiting',
  complete: 'complete',
  blocked: 'blocked',
  cancelled: 'cancelled',
});

const LABELS = Object.freeze({
  owner: { ko: '본인이 수하물 찾기', en: 'Claim the bag yourself' },
  delegate: { ko: '대리 수령인 확인', en: 'Verify a delegate' },
  wait: { ko: '지연 안내 확인 후 재방문', en: 'Read the delay notice and return' },
  delay: { ko: '지연 수하물로 신고', en: 'Report delayed baggage' },
  move: { ko: '인수 장소 변경', en: 'Change the handoff location' },
  cancel: { ko: '수하물 인수 취소', en: 'Cancel baggage recovery' },
  retry: { ko: '다시 확인', en: 'Check again' },
});

const option = (id, enabled = true) => ({ id, enabled, label: LABELS[id] || LABELS.retry });

const result = (step, action, data = {}) => ({
  step,
  action,
  ...data,
});

const currentRecord = (recovery, tag, now) => recovery.revisit(tag, { now });
const LOCATION_LABELS = Object.freeze({
  'arrival-belt': { ko: '도착 수하물 벨트', en: 'arrival baggage belt' },
  'baggage-desk': { ko: '수하물 인수 데스크', en: 'baggage recovery desk' },
  'alternate-terminal': { ko: '대체 터미널', en: 'alternate terminal' },
});

/** Return a stable bilingual label instead of leaking save-format location keys into UI. */
export function baggageLocationLabel(location, english = false) {
  return LOCATION_LABELS[location]?.[english ? 'en' : 'ko'] || location || (english ? 'unknown location' : '알 수 없는 장소');
}

/** Human-facing route metadata for the active handoff; kept pure for save/reload and mobile UI. */
export function baggageHandoffTarget(record, fallback = null) {
  const point = record?.handoffAt;
  if (Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1])) {
    return { location: record.location, point: [point[0], point[1]], restored: true };
  }
  return fallback ? { location: fallback.location, point: [...fallback.point], restored: false } : null;
}


/**
 * A recovery record can only finish from the same physical handoff object.
 * The browser UI can outlive a scene reload, so this check deliberately
 * compares object identity as well as position before the reward path runs.
 */
export function canClaimAtScene({
  action,
  bag,
  sceneBag,
  x,
  z,
  radius = 3.2,
} = {}) {
  if (action !== 'owner' && action !== 'delegate') return true;
  if (!bag || sceneBag !== bag || !Array.isArray(bag.at) || bag.at.length < 2) return false;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const dx = bag.at[0] - x;
  const dz = bag.at[1] - z;
  const limit = Number.isFinite(radius) && radius > 0 ? radius : 3.2;
  return Math.hypot(dx, dz) < limit;
}

export function createBaggageRecoveryFlow({
  recovery = createBaggageRecovery(),
  clock = () => Date.now(),
  // A rendered desk is a short-lived capability. One live token per tag
  // prevents duplicate dialogs from racing, while the TTL rejects a stale
  // browser window that survived a save, scene unload, or long pause.
  deskTtlMs = 30_000,
} = {}) {
  const sessions = new Map();
  // A desk dialog can stay open while the belt, save, or another terminal
  // changes the authoritative record. Keep a short-lived capability tied to
  // the revision that was actually rendered, so a stale click cannot claim
  // or move the case through an old screen.
  const deskSessions = new Map();
  const activeDeskByTag = new Map();
  const deskLifetime = Number.isFinite(deskTtlMs) && deskTtlMs > 0 ? deskTtlMs : 30_000;
  let nextDeskSession = 1;

  function optionsFor(view, context = {}) {
    if (!view.found) return [];
    if (view.cancelled) return [option('retry', false)];
    if (view.claimed) return [option('retry', false)];
    if (view.delayed) return [option('wait'), option('move'), option('cancel')];
    return [
      ...(context.allowDelay ? [option('delay')] : []),
      option('owner'), option('delegate'), option('move'), option('cancel'),
    ];
  }

  function view(tag, now = clock(), returning = false, context = {}) {
    const current = currentRecord(recovery, tag, now);
    if (!current.found) {
      return result(BAGGAGE_FLOW_STEPS.blocked, 'unknown', {
        tag,
        returning,
        reason: 'unknown',
        options: [],
      });
    }
    const step = current.cancelled
      ? BAGGAGE_FLOW_STEPS.cancelled
      : current.claimed
        ? BAGGAGE_FLOW_STEPS.complete
        : current.delayed
          ? BAGGAGE_FLOW_STEPS.waiting
          : BAGGAGE_FLOW_STEPS.choice;
    return result(step, 'view', {
      tag,
      returning,
      state: current.record.state,
      location: current.location,
      nextAction: current.nextAction,
      notice: current.notice,
      options: optionsFor(current, context),
      record: current.record,
      manifest: recovery.manifest(tag, now),
      locationLabel: {\n        ko: baggageLocationLabel(current.location),\n        en: baggageLocationLabel(current.location, true),\n      },
      // Keep a bounded, immutable view of the notification trail on every
      // revisit. The UI can explain what happened while the passenger was
      // away, and save/restore keeps the explanation with the handoff.
      notifications: Array.isArray(current.record.notifications)
        ? current.record.notifications.slice(-6).map(item => ({ ...item }))
        : [],
      revision: current.record.revision,
      // Expose a live countdown to the desk UI without making the renderer
      // own any save state. This keeps delayed baggage understandable after
      // a reload and avoids a misleading fixed 45-second label.
      availableAt: current.record.availableAt ?? null,
      remainingMs: current.delayed && current.record.availableAt != null
        ? Math.max(0, current.record.availableAt - now)
        : 0,
    });
  }

  const remember = (tag, screen, now) => sessions.set(tag, {
    lastStep: screen.step,
    lastAt: now,
    revision: screen.record?.revision ?? null,
  });

  function begin({ tag, now = clock(), returning = false, context } = {}) {
    const screen = view(tag, now, returning, context);
    remember(tag, screen, now);
    return screen;
  }

  function choose(tag, action, {
    now = clock(),
    ownerId,
    delegateCode,
    location,
    newLocation,
    until,
    reason,
    handoffAt,
  } = {}) {
    const before = view(tag, now, sessions.has(tag));
    if (!before.record) return before;
    const session = sessions.get(tag);
    // A delayed record legitimately revises itself when its availability time
    // passes. Let the same open desk consume that time transition once; only
    // an external move/delay/cancel remains a stale-request conflict.
    const timedReady = session?.lastStep === BAGGAGE_FLOW_STEPS.waiting &&
      before.step === BAGGAGE_FLOW_STEPS.choice &&
      session.revision != null && before.record.revision === session.revision + 1;
    if (timedReady) sessions.set(tag, { ...session, lastStep: before.step, lastAt: now, revision: before.record.revision });
    if (session?.revision != null && before.record.revision !== session.revision && !timedReady) {
      return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag,
        reason: 'stale-request',
        record: before.record,
        revision: before.record.revision,
        rewardGranted: false,
      });
    }
    if (before.step === BAGGAGE_FLOW_STEPS.complete ||
        before.step === BAGGAGE_FLOW_STEPS.cancelled) {
      return result(before.step, 'no-op', {
        tag,
        reason: before.step === BAGGAGE_FLOW_STEPS.complete
          ? 'already-claimed'
          : 'cancelled',
        record: before.record,
        rewardGranted: false,
      });
    }

    if (action === 'wait' || action === 'retry') {
      const after = view(tag, now, true);
      remember(tag, after, now);
      return result(after.step, action, {
        tag,
        reason: after.notice?.reason || before.reason || 'return-later',
        notice: after.notice,
        location: after.location,
        record: after.record,
        notifications: after.notifications,
        remainingMs: after.remainingMs,
      });
    }

    if (action === 'delay') {
      const delayed = recovery.delay(tag, {
        // The desk action is a user-facing 45-second return window. Keep
        // the default here so the real game path cannot accidentally turn a
        // missing UI payload into an immediately-ready claim.
        until: until ?? now + BAGGAGE_DELAY_NOTICE_MS,
        location: location || 'baggage-desk',
        reason: reason || 'player-reported-delay',
        handoffAt,
        at: now,
      });
      if (!delayed) return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag, reason: 'delay-not-available', record: before.record,
      });
      const after = view(tag, now, true);
      remember(tag, after, now);
      return result(after.step, action, {
        tag,
        reason: after.notice?.reason || 'player-reported-delay',
        notice: after.notice,
        location: after.location,
        record: after.record,
        notifications: after.notifications,
        remainingMs: after.remainingMs,
      });
    }

    if (action === 'move') {
      const moved = recovery.move(tag, {
        location: newLocation,
        until,
        reason: reason || 'player-selected-handoff',
        handoffAt,
      });
      if (!moved) return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag, reason: 'move-not-available', record: before.record,
      });
      const after = view(tag, now, true);
      remember(tag, after, now);
      return result(after.step, action, {
        tag,
        location: after.location,
        notice: after.notice,
        record: after.record,
        notifications: after.notifications,
        remainingMs: after.remainingMs,
      });
    }

    if (action === 'cancel') {
      const cancelled = recovery.cancel(tag, { reason: reason || 'player-cancelled', at: now });
      const after = view(tag, now, true);
      remember(tag, after, now);
      return result(after.step, action, {
        tag,
        reason: cancelled?.reason || 'cancelled',
        record: after.record,
      });
    }

    if (action === 'owner' || action === 'delegate') {
      const claim = recovery.claim(tag, {
        now,
        location,
        ownerId,
        recipient: action === 'delegate' ? 'delegate' : 'owner',
        delegateCode,
      });
      if (!claim.ok) {
        const after = view(tag, now, true);
        remember(tag, after, now);
        return result(BAGGAGE_FLOW_STEPS.blocked, action, {
          tag,
          reason: claim.reason,
          notice: after.notice,
          location: after.location,
          record: claim.record || after.record,
          rewardGranted: false,
        });
      }
      sessions.set(tag, { lastStep: BAGGAGE_FLOW_STEPS.complete, lastAt: now });
      return result(BAGGAGE_FLOW_STEPS.complete, action, {
        tag,
        reason: null,
        location: claim.record.location,
        record: claim.record,
        rewardGranted: claim.rewardGranted === true,
        reward: claim.reward,
      });
    }

    return result(BAGGAGE_FLOW_STEPS.blocked, action, {
      tag, reason: 'unknown-action', record: before.record,
    });
  }

  function openDesk({ tag, now = clock(), context } = {}) {
    const screen = begin({ tag, now, returning: true, context });
    if (!screen.record) return { token: null, screen };
    const previous = activeDeskByTag.get(tag);
    if (previous) deskSessions.delete(previous);
    const token = `desk-${nextDeskSession++}-${String(tag)}-${screen.revision ?? 0}`;
    deskSessions.set(token, {
      tag,
      revision: screen.revision ?? null,
      location: screen.location,
      openedAt: now,
    });
    activeDeskByTag.set(tag, token);
    return { token, screen };
  }

  function closeDesk(token, tag) {
    deskSessions.delete(token);
    if (tag != null && activeDeskByTag.get(tag) === token) activeDeskByTag.delete(tag);
  }

  function submitDesk(token, action, payload = {}) {
    const session = deskSessions.get(token);
    const now = payload.now ?? clock();
    if (!session) {
      return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag: payload.tag,
        reason: 'unknown-desk-session',
        rewardGranted: false,
      });
    }
    if (now - session.openedAt > deskLifetime) {
      const current = view(session.tag, now, true);
      closeDesk(token, session.tag);
      return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag: session.tag,
        reason: 'desk-expired',
        record: current.record,
        revision: current.record?.revision ?? null,
        rewardGranted: false,
      });
    }
    const current = view(session.tag, now, true);
    if (!current.record) {
      closeDesk(token, session.tag);
      return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag: session.tag,
        reason: 'unknown',
        rewardGranted: false,
      });
    }
    if (session.revision != null && current.record.revision !== session.revision) {
      closeDesk(token, session.tag);
      return result(BAGGAGE_FLOW_STEPS.blocked, action, {
        tag: session.tag,
        reason: 'stale-request',
        record: current.record,
        revision: current.record.revision,
        rewardGranted: false,
      });
    }
    const out = choose(session.tag, action, payload);
    if (out.reason !== 'stale-request') closeDesk(token, session.tag);
    return out;
  }

  function revisit(tag, now = clock(), context) {
    return begin({ tag, now, returning: true, context });
  }

  return {
    begin,
    choose,
    openDesk,
    submitDesk,
    revisit,
    view,
    recovery,
    labels: LABELS,
  };
}

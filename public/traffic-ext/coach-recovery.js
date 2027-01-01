// 지방 공항·시외버스 결행 복구 상태.
// 목적지 선택은 운행편 객체와 분리한다. 그래프/타일이 다시 만들어져도
// 같은 여행을 이어갈 수 있고, 운임은 기존 서비스 모듈이 계속 계산한다.
const VERSION = 2;
const DEFAULT_TTL = 30 * 60;
const KEY = 'kw.coach.recovery.v1';
const MAX_NAME = 80;
const MAX_FAILURES = 24;

const finite = value => Number.isFinite(value);
const cleanName = value => typeof value === 'string'
  ? value.trim().slice(0, MAX_NAME)
  : '';
const cleanPoint = point => finite(point?.x) && finite(point?.z)
  ? { x: +point.x, z: +point.z }
  : null;

function readSaved(read) {
  try {
    const value = read?.(KEY);
    const data = typeof value === 'string' ? JSON.parse(value) : value;
    return data?.version === VERSION ? data : null;
  } catch {
    return null;
  }
}

export const recoveryKey = (bus, stop) =>
  String(bus ?? '') + '@' + String(stop ?? '');

function cloneSelection(selection) {
  return selection && {
    ...selection,
    point: selection.point && { ...selection.point },
  };
}

export function createCoachRecovery({
  now = () => Date.now() / 1000,
  read,
  write,
  remove,
  ttl = DEFAULT_TTL,
} = {}) {
  let selection = null;
  let transfer = null;
  const failed = new Map();
  let revision = 0;

  function prune(clock) {
    for (const [key, row] of failed) {
      if (row.until <= clock) failed.delete(key);
    }
  }

  function snapshot(clock = now()) {
    prune(clock);
    return {
      version: VERSION,
      selection: cloneSelection(selection),
      failed: [...failed.values()].map(row => ({ ...row })),
      transfer: transfer && { ...transfer },
      savedAt: clock,
      revision,
    };
  }

  function persist() {
    try {
      const data = snapshot();
      if (data.selection || data.failed.length || data.transfer) {
        write?.(KEY, JSON.stringify(data));
      } else {
        remove?.(KEY);
      }
    } catch {
      // Private browsing and disabled storage must not stop boarding.
    }
  }

  function select({
    origin,
    target,
    point,
    serviceKey = '',
  } = {}) {
    const from = cleanName(origin);
    const to = cleanName(target);
    if (!from || !to) return false;

    selection = {
      origin: from,
      target: to,
      point: cleanPoint(point),
      serviceKey: cleanName(serviceKey),
      at: now(),
      status: transfer?.status === 'missed' ? 'rebooked' : 'selected',
      replacement: transfer?.status === 'missed' ? '' : undefined,
    };
    // The destination picker is the recovery screen's explicit rebooking
    // action. Moving from missed -> rebooked here makes the next board
    // attempt legal, while the actual replacement vehicle is still checked
    // by boardTransfer(). Do not mark a transfer rebooked merely by opening
    // the picker; this branch runs only after the user picks a destination.
    if (transfer?.status === 'missed') {
      transfer.status = 'rebooked';
      transfer.target = to;
      transfer.rebookedAs = '';
      transfer.reason = '';
    }
    revision++;
    persist();
    return true;
  }

  function cancel(reason = 'cancelled') {
    if (!selection) return false;
    selection = null;
    transfer = null;
    failed.clear();
    revision++;
    persist();
    return reason !== 'completed';
  }

  function complete(target = '') {
    if (!selection || !target || selection.target === target) {
      selection = null;
      transfer = null;
      failed.clear();
      revision++;
      persist();
      return true;
    }
    return false;
  }

  function quarantine({
    bus,
    stop,
    until,
    reason = 'failed',
  } = {}) {
    const clock = now();
    const end = finite(until) ? until : clock + 90;
    if (!bus || !stop || end <= clock) return false;

    const key = recoveryKey(bus, stop);
    const previous = failed.get(key);
    failed.set(key, {
      bus: String(bus),
      stop: String(stop),
      until: end,
      reason: String(reason).slice(0, 40),
      attempts: (previous?.attempts || 0) + 1,
      recordedAt: clock,
    });

    while (failed.size > MAX_FAILURES) {
      const oldest = failed.keys().next().value;
      failed.delete(oldest);
    }
    revision++;
    persist();
    return true;
  }

  function blocked(bus, stop, clock = now()) {
    prune(clock);
    const row = failed.get(recoveryKey(bus, stop));
    return !!row && row.until > clock;
  }

  function alternatives(list = [], {
    stop,
    clock = now(),
    target,
  } = {}) {
    prune(clock);
    const wanted = cleanName(target || selection?.target);

    return list
      .filter(candidate => {
        const id = candidate?.bus ?? candidate?.id ?? candidate?.key;
        const to = cleanName(candidate?.target || candidate?.to || wanted);
        return id != null
          && (!wanted || !to || to === wanted)
          && !blocked(id, stop ?? candidate?.stop, clock)
          && candidate?.available !== false;
      })
      .sort((a, b) =>
        (a.departure ?? a.min ?? Infinity) - (b.departure ?? b.min ?? Infinity)
        || (a.distance ?? 0) - (b.distance ?? 0));
  }

  function rebook(list, context = {}) {
    const choice = alternatives(list, context)[0] || null;
    if (choice) {
      if (selection) {
        selection.status = 'rebooked';
        selection.replacement = String(choice.bus ?? choice.id ?? choice.key ?? '');
      }
      if (transfer) {
        transfer.status = 'rebooked';
        transfer.rebookedAs = String(choice.bus ?? choice.id ?? choice.key ?? '');
      }
      revision++;
      persist();
      return { status: 'rebooked', choice, revision };
    }

    const clock = context.clock ?? now();
    const waits = [...failed.values()]
      .filter(row => row.until > clock)
      .map(row => row.until);
    if (selection) selection.status = transfer?.status === 'missed' ? 'missed' : 'waiting';
    persist();
    return {
      status: 'waiting',
      retryAt: waits.length ? Math.min(...waits) : clock + 30,
      choice: null,
      revision,
    };
  }

  function failAndRebook({
    bus,
    stop,
    until,
    reason,
    alternatives: list = [],
    ...context
  } = {}) {
    // A vehicle-level cancellation is also a transfer failure when the
    // player has a persisted destination. Create the missing journey link
    // here so the live HUD can open the replacement picker immediately.
    if (!transfer && selection) {
      beginTransfer({
        connectionId: recoveryKey(bus, stop),
        fromStop: selection.origin,
        toStop: stop,
        departAt: now(),
        target: selection.target,
      });
    }
    quarantine({ bus, stop, until, reason });
    const result = rebook(list, { ...context, stop });
    if (transfer && result.choice) {
      transfer.status = 'rebooked';
      transfer.rebookedAs = String(result.choice.bus ?? result.choice.id ?? result.choice.key ?? '');
    } else if (transfer && result.status === 'waiting') {
      transfer.status = 'missed';
    }
    persist();
    return result;
  }

  function beginTransfer({
    connectionId = '', fromStop = '', toStop = '', departAt = 0, arriveAt = 0, target = '',
  } = {}) {
    transfer = {
      connectionId: cleanName(connectionId), fromStop: cleanName(fromStop),
      toStop: cleanName(toStop), departAt: finite(departAt) ? departAt : 0,
      arriveAt: finite(arriveAt) ? arriveAt : 0, target: cleanName(target || selection?.target),
      status: 'planned',
    };
    revision++; persist(); return { ...transfer };
  }

  function boardTransfer(bus = '') {
    if (!transfer || (transfer.status !== 'rebooked' && transfer.status !== 'planned')) return false;
    if (transfer.rebookedAs && bus && transfer.rebookedAs !== String(bus)) return false;
    // A manually chosen replacement has no vehicle id until the live coach
    // reaches the stop. Lock the id on first boarding so a second, stale
    // board event cannot consume the same recovery twice.
    if (transfer.status === 'rebooked' && !transfer.rebookedAs && bus) {
      transfer.rebookedAs = String(bus);
    }
    transfer.status = 'boarded'; revision++; persist(); return true;
  }

  function markTransferFailed({
    clock = now(), reason = '환승 실패', alternatives: list = [], missedBus = '',
  } = {}) {
    if (!transfer || transfer.status === 'boarded' || transfer.status === 'completed') return null;
    transfer.status = 'missed'; transfer.reason = String(reason).slice(0, 40); transfer.failedAt = clock;
    // The live stalled vehicle is the strongest identity. Fall back to the
    // previously selected replacement for a restored browser session.
    const missedId = String(missedBus || transfer.rebookedAs || selection?.replacement || '');
    const onward = missedId ? list.filter(row =>
      String(row?.bus ?? row?.id ?? row?.key) !== missedId) : list;
    const result = rebook(onward, { stop: transfer.toStop, target: transfer.target, clock });
    if (result.choice) transfer.status = 'rebooked';
    persist(); return { transfer: { ...transfer }, ...result };
  }

  function checkTransfer(clock = now(), list = [], missedBus = '') {
    if (!transfer || transfer.status !== 'planned' || !finite(transfer.departAt) || clock <= transfer.departAt) return null;
    return markTransferFailed({ clock, alternatives: list, missedBus });
  }

  function completeTransfer() {
    if (!transfer) return false;
    return complete();
  }

  function restore(data = readSaved(read), clock = now()) {
    if (!data || data.version !== VERSION) return false;
    if (finite(data.savedAt) && clock - data.savedAt > ttl) {
      remove?.(KEY);
      return false;
    }

    const to = cleanName(data.selection?.target);
    const from = cleanName(data.selection?.origin);
    selection = to && from
      ? {
          origin: from,
          target: to,
          point: cleanPoint(data.selection.point),
          serviceKey: cleanName(data.selection.serviceKey),
          at: data.selection.at,
          status: ['waiting', 'missed', 'rebooked'].includes(data.selection.status)
            ? data.selection.status
            : 'selected',
          replacement: cleanName(data.selection.replacement),
        }
      : null;

    transfer = data.transfer && typeof data.transfer === 'object'
      ? {
          connectionId: cleanName(data.transfer.connectionId), fromStop: cleanName(data.transfer.fromStop),
          toStop: cleanName(data.transfer.toStop), departAt: finite(data.transfer.departAt) ? data.transfer.departAt : 0,
          arriveAt: finite(data.transfer.arriveAt) ? data.transfer.arriveAt : 0, target: cleanName(data.transfer.target),
          status: ['planned', 'missed', 'rebooked', 'boarded'].includes(data.transfer.status) ? data.transfer.status : 'planned',
          rebookedAs: cleanName(data.transfer.rebookedAs), reason: cleanName(data.transfer.reason),
          failedAt: finite(data.transfer.failedAt) ? data.transfer.failedAt : undefined,
        }
      : null;

    failed.clear();
    for (const row of Array.isArray(data.failed) ? data.failed : []) {
      if (row?.bus && row?.stop && finite(row.until) && row.until > clock) {
        failed.set(recoveryKey(row.bus, row.stop), {
          bus: String(row.bus),
          stop: String(row.stop),
          until: row.until,
          reason: String(row.reason || 'failed'),
          attempts: Math.max(1, row.attempts | 0),
          recordedAt: row.recordedAt,
        });
      }
    }
    revision++;
    persist();
    return !!selection;
  }

  function status(clock = now()) {
    prune(clock);
    const retryAt = [...failed.values()]
      .filter(row => row.until > clock)
      .map(row => row.until)
      .sort((a, b) => a - b)[0] ?? null;
    return {
      selected: !!selection,
      target: selection?.target || '',
      state: transfer?.status === 'missed' ? 'missed' : selection?.status || 'idle',
      transfer: transfer && { ...transfer },
      failed: failed.size,
      retryAt,
      revision,
    };
  }

  restore();

  return {
    select,
    cancel,
    complete,
    quarantine,
    blocked,
    alternatives,
    rebook,
    failAndRebook,
    beginTransfer,
    boardTransfer,
    markTransferFailed,
    checkTransfer,
    completeTransfer,
    snapshot,
    restore,
    status,
    get selection() {
      return cloneSelection(selection);
    },
    get failedCount() {
      prune(now());
      return failed.size;
    },
    get revision() {
      return revision;
    },
  };
}

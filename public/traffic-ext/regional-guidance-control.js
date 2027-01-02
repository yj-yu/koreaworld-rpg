// Stateful regional vehicle guidance for temporary construction controls.
// Permanent surveyed restrictions and live work controls stay independent.
// The returned state is deliberately serialisable so the phone, map and
// browser save can render the same detour/recovery decision.
import { PAIR } from './turn-rules/resolve.js';
import { guideTurn } from './turn-rules/guidance.js';

const keyOf = (a, b) => a.id * PAIR + b.id;
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const timeOf = value => value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);

export function activeWindow(control, now = Date.now()) {
  if (!control) return false;
  if (control.active === true) return true;
  if (control.active === false) return false;
  const t = timeOf(now), start = control.start == null ? -Infinity : timeOf(control.start);
  const end = control.end == null ? Infinity : timeOf(control.end);
  return Number.isFinite(t) && t >= start && t < end;
}

const controlLabel = control => control?.label || control?.name || control?.id || 'temporary road control';
const turnPair = pair => Array.isArray(pair) ? pair : pair && typeof pair === 'object'
  ? [pair.from ?? pair.in ?? pair.incoming, pair.to ?? pair.out ?? pair.outgoing]
  : pair;
const normalizeTurns = turns => [...(turns || [])].map(turnPair).filter(pair =>
  typeof pair === 'number' && Number.isFinite(pair) ||
  Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite)
).map(pair => Array.isArray(pair) ? [pair[0], pair[1]] : pair);
const normalizeControl = control => {
  if (!control?.id) throw new TypeError('Construction control requires id');
  return clone({
    ...control,
    turns: normalizeTurns(control.turns),
    label: control.label || control.name || control.id,
  });
};

export function createRegionalGuidance({ graph = {}, now = () => Date.now(), reroute = () => null, storage = null, onStatus = null } = {}) {
  const permanent = graph.tb || new Set();
  graph.tb = permanent;
  const works = new Map();
  const state = {
    routeId: null,
    revision: 0,
    lastDecision: null,
    recovered: false,
    phase: 'idle',
    reason: null,
    controlled: false,
    deviationKey: null,
    rerouteCount: 0,
    lastLegalExits: [],
    lastBlockedBy: [],
  };

  function temporaryPairs(time = now()) {
    const blocked = new Set();
    for (const control of works.values()) {
      if (!activeWindow(control, time)) continue;
      for (const pair of control.turns || []) {
        const normalized = turnPair(pair);
        if (Array.isArray(normalized) && Number.isFinite(normalized[0]) && Number.isFinite(normalized[1])) blocked.add(normalized[0] * PAIR + normalized[1]);
        else if (typeof normalized === 'number') blocked.add(normalized);
      }
    }
    return blocked;
  }

  function activeControls(time = now()) {
    return [...works.values()].filter(control => activeWindow(control, time)).map(clone);
  }

  function nextTransition(time = now()) {
    const t = timeOf(time);
    let next = Infinity;
    for (const control of works.values()) {
      for (const value of [control.start, control.end]) {
        const point = value == null ? Infinity : timeOf(value);
        if (point > t && point < next) next = point;
      }
    }
    return Number.isFinite(next) ? new Date(next).toISOString() : null;
  }

  function emit(time = now()) {
    try { onStatus?.(snapshot(time)); } catch { /* UI observers must not break routing. */ }
  }

  function sync(time = now()) {
    const active = activeControls(time);
    const wasControlled = state.controlled || state.reason === 'temporary-control';
    if (wasControlled && active.length === 0) {
      state.controlled = false;
      state.recovered = true;
      state.phase = 'restored';
      state.reason = 'control-cleared';
      state.lastDecision = { kind: 'restore', revision: state.revision };
      persist();
    }
    const result = snapshot(time);
    try { onStatus?.(result); } catch { /* UI observers must not break routing. */ }
    return result;
  }

  function isBlocked(from, to, time = now()) {
    return permanent.has(keyOf(from, to)) || temporaryPairs(time).has(keyOf(from, to));
  }

  function describeControl(control, time = now()) {
    const start = control?.start == null ? null : new Date(timeOf(control.start)).toISOString();
    const end = control?.end == null ? null : new Date(timeOf(control.end)).toISOString();
    const active = activeWindow(control, time);
    const kind = control?.kind || control?.type || 'construction';
    return {
      id: control?.id ?? null,
      kind,
      label: controlLabel(control),
      active,
      phase: active ? 'active' : (start && timeOf(time) < timeOf(control.start) ? 'scheduled' : 'cleared'),
      start,
      end,
      messageKo: active ? `${controlLabel(control)}: 통제 중, 합법 우회 안내` : `${controlLabel(control)}: 통제 해제 후 기존 안내 복구`,
      messageEn: active ? `${controlLabel(control)}: controlled, taking a legal detour` : `${controlLabel(control)}: control cleared, restoring the normal route`,
    };
  }

  function applyControlFeed(feed, time = now()) {
    const rows = Array.isArray(feed) ? feed : feed?.controls;
    if (!Array.isArray(rows)) throw new TypeError('Regional control feed requires an array');
    const accepted = [], rejected = [];
    for (const row of rows) {
      try {
        const control = normalizeControl(row);
        publish(control);
        accepted.push(describeControl(control, time));
      } catch (error) {
        rejected.push({ id: row?.id ?? null, reason: error.message });
      }
    }
    return { accepted, rejected, snapshot: snapshot(time) };
  }

  // Reconcile an authoritative regional feed. This prevents a stale construction
  // from surviving a refresh after its upstream record has disappeared.
  function replaceControlFeed(feed, time = now()) {
    const rows = Array.isArray(feed) ? feed : feed?.controls;
    if (!Array.isArray(rows)) throw new TypeError('Regional control feed requires an array');
    const next = new Map(), accepted = [], rejected = [];
    for (const row of rows) {
      try {
        const control = normalizeControl(row);
        next.set(control.id, control);
        accepted.push(describeControl(control, time));
      } catch (error) {
        rejected.push({ id: row?.id ?? null, reason: error.message });
      }
    }
    const removed = [...works.keys()].filter(id => !next.has(id));
    works.clear();
    for (const [id, control] of next) works.set(id, control);
    state.revision++;
    state.controlled = [...next.values()].some(control => activeWindow(control, time));
    const snapshotNow = sync(time);
    return { accepted, rejected, removed, snapshot: snapshotNow };
  }

  async function decisionFor(context = {}, exits, time = now()) {
    const result = await chooseRoute(context, exits, time);
    const active = activeControls(time);
    const control = active[0];
    const label = control ? controlLabel(control) : null;
    const messageKo = result.status === 'rerouted'
      ? `${label || '통제 구간'}: 합법 우회 경로로 재탐색됨`
      : result.status === 'restored'
        ? '통제 해제: 기존 안내가 복구됨'
        : result.status === 'closed'
          ? '진입 가능한 합법 경로가 없어 정차 후 재탐색 필요'
          : null;
    return { ...result, messageKo, messageEn: result.status === 'rerouted'
      ? 'Control ahead: recalculated with a legal detour'
      : result.status === 'restored' ? 'Control cleared: normal guidance restored' : null };
  }

  function publish(control) {
    const normalized = normalizeControl(control);
    works.set(normalized.id, normalized);
    if (activeWindow(normalized, now())) state.controlled = true;
    state.revision++;
    const result = snapshot();
    try { onStatus?.(result); } catch { /* UI observers must not break routing. */ }
    return result;
  }

  function remove(id) {
    const changed = works.delete(id);
    if (changed) state.revision++;
    if (changed && activeControls().length === 0 && (state.controlled || state.phase !== 'idle')) {
      state.controlled = false;
      state.recovered = true;
      state.phase = 'restored';
      state.reason = 'control-cleared';
      state.lastDecision = { kind: 'restore', revision: state.revision };
    }
    if (changed) {
      persist();
      const result = snapshot();
      try { onStatus?.(result); } catch { /* UI observers must not break routing. */ }
    }
    return changed;
  }

  function clear() {
    // Expired windows are already restored; do not report a second clear
    // action merely because their historical timeline entries remain.
    const live = [...works.values()].filter(control =>
      activeWindow(control) || (control?.start != null && timeOf(control.start) > timeOf(now())));
    const hadLive = live.length > 0;
    works.clear();
    if (!hadLive) return false;
    state.revision++;
    state.controlled = false;
    state.recovered = true;
    state.phase = 'restored';
    state.reason = 'control-cleared';
    state.lastDecision = { kind: 'restore', revision: state.revision };
    persist();
    const result = snapshot();
    try { onStatus?.(result); } catch { /* UI observers must not break routing. */ }
    return true;
  }

  function legalExits(arriving, exits, time = now()) {
    if (!arriving || arriving.dead) {
      return { legal: [], blocked: [], blockedBy: [], blockedReasons: [], revision: state.revision, status: 'no-arrival' };
    }
    const result = guideTurn(arriving, exits, permanent, {
      temporary: temporaryPairs(time),
      allowUTurn: false,
    });
    const blockedBy = [];
    for (const item of result.blockedReasons || []) {
      if (item.reason !== 'temporary-control' && item.reason !== 'surveyed-and-temporary') continue;
      const controls = activeControls(time).filter(control => (control.turns || []).some(pair => {
        const normalized = turnPair(pair);
        return Array.isArray(normalized)
          ? normalized[0] === arriving.id && normalized[1] === item.edge
          : normalized === item.key;
      }));
      blockedBy.push(...controls.map(control => ({ id: control.id, label: controlLabel(control) })));
    }
    return {
      legal: result.exits,
      blocked: result.blocked,
      blockedBy,
      blockedReasons: result.blockedReasons || [],
      status: result.status,
      revision: state.revision,
    };
  }

  async function chooseRoute(context = {}, exits, time = now()) {
    const decision = legalExits(context.arriving, exits, time);
    state.lastLegalExits = decision.legal.map(exit => exit.id);
    state.lastBlockedBy = decision.blockedBy.map(control => control.id);
    if (decision.legal.length) {
      const restored = state.phase === 'rerouted' || state.phase === 'closed' || state.phase === 'restored';
      state.routeId = context.routeId ?? state.routeId;
      state.lastDecision = { kind: restored ? 'restore' : 'turn', edge: decision.legal[0].id, revision: state.revision };
      state.recovered = restored;
      state.phase = restored ? 'restored' : 'guiding';
      state.reason = restored ? 'control-cleared' : null;
      emit(time);
      return { ...decision, rerouted: false, restored, status: restored ? 'restored' : 'ok', decision: decisionMeta(time) };
    }

    const controls = activeControls(time);
    const route = await reroute({
      ...context,
      reason: 'temporary-control',
      blocked: decision.blocked.map(x => x.id),
      blockedBy: decision.blockedBy,
      controls,
      revision: state.revision,
    });
    state.routeId = route?.routeId ?? context.routeId ?? state.routeId;
    state.lastDecision = { kind: 'reroute', routeId: state.routeId, revision: state.revision };
    state.rerouteCount++;
    state.recovered = !!route;
    state.phase = route ? 'rerouted' : 'closed';
    state.reason = route ? (controls.length ? 'temporary-control' : 'turn-restriction') : 'no-legal-exit';
    persist();
    emit(time);
    return { ...decision, route, rerouted: !!route, restored: false, status: route ? 'rerouted' : 'closed', decision: decisionMeta(time) };
  }

  function decisionMeta(time = now()) {
    return {
      legalExitIds: [...state.lastLegalExits],
      blockedControlIds: [...state.lastBlockedBy],
      nextTransition: nextTransition(time),
      rerouteCount: state.rerouteCount,
    };
  }

  function observeDeviation(context = {}) {
    const key = context.deviationKey ?? context.routeId;
    if (!key || state.deviationKey === key || state.routeId == null || context.routeId === state.routeId) {
      return { rerouted: false, reason: null, suppressed: Boolean(key && state.deviationKey === key) };
    }
    state.deviationKey = key;
    state.routeId = context.routeId;
    state.recovered = false;
    state.phase = 'deviated';
    state.reason = 'route-deviation';
    return { rerouted: true, reason: 'route-deviation', revision: state.revision, key };
  }

  async function recover(context = {}, exits, time = now()) {
    const deviation = observeDeviation(context);
    if (deviation.suppressed) {
      return {
        ...snapshot(time),
        route: null,
        rerouted: state.phase === 'rerouted',
        restored: false,
        deviation,
        suppressed: true,
        status: state.phase === 'rerouted' ? 'rerouted' : 'deviated',
      };
    }
    if (!deviation.rerouted) return { ...(await chooseRoute(context, exits, time)), deviation };

    const decision = legalExits(context.arriving, exits, time);
    state.lastLegalExits = decision.legal.map(exit => exit.id);
    state.lastBlockedBy = decision.blockedBy.map(control => control.id);
    const route = await reroute({
      ...context,
      reason: 'route-deviation',
      blocked: decision.blocked.map(x => x.id),
      blockedBy: decision.blockedBy,
      controls: activeControls(time),
      revision: state.revision,
    });
    if (route) {
      state.routeId = route.routeId ?? context.routeId;
      state.lastDecision = { kind: 'reroute', routeId: state.routeId, revision: state.revision };
      state.rerouteCount++;
      state.recovered = true;
      state.phase = 'rerouted';
      state.reason = 'route-deviation';
      persist();
      emit(time);
      return { ...decision, route, rerouted: true, restored: false, deviation, status: 'rerouted', decision: decisionMeta(time) };
    }
    // A failed route service must still choose a legal local exit rather than
    // silently driving into the old route. Do not call the remote planner twice:
    // the first failure is already a visible, actionable navigation result.
    if (decision.legal.length) {
      state.routeId = context.routeId ?? state.routeId;
      state.lastDecision = { kind: 'turn', edge: decision.legal[0].id, revision: state.revision };
      state.recovered = false;
      state.phase = 'guiding';
      state.reason = null;
      persist();
      emit(time);
      return { ...decision, route: null, rerouted: false, restored: false, deviation, rerouteFailed: true, status: 'ok', decision: decisionMeta(time) };
    }
    state.recovered = false;
    state.phase = 'closed';
    state.reason = 'no-legal-exit';
    persist();
    emit(time);
    return { ...decision, route: null, rerouted: false, restored: false, deviation, rerouteFailed: true, status: 'closed', decision: decisionMeta(time) };
  }

  function acceptRoute(routeId) {
    if (routeId == null) return snapshot();
    state.routeId = routeId;
    if (state.phase === 'restored') {
      state.phase = 'guiding';
      state.reason = null;
      state.recovered = false;
    }
    return snapshot();
  }

  // Called after a worker returns a drawable route, so a transient
  // rerouted/deviated state does not remain stuck on the phone surface.
  function completeRoute(routeId, meta = {}) {
    if (routeId != null) state.routeId = routeId;
    const transient = state.phase === 'rerouted' || state.phase === 'deviated';
    if (transient || state.phase === 'restored') {
      state.phase = 'guiding';
      state.reason = null;
      state.recovered = true;
      state.deviationKey = null;
      state.lastDecision = {
        kind: 'route-complete',
        routeId: state.routeId,
        from: meta.from || (transient ? 'rerouted' : 'restored'),
        revision: state.revision,
      };
      const result = snapshot();
      try { onStatus?.(result); } catch { /* UI observers must not break routing. */ }
      return result;
    }
    return snapshot();
  }

  function restore() {
    if (!storage?.getItem) return false;
    let saved;
    try { saved = JSON.parse(storage.getItem('regional-guidance') || 'null'); } catch { return false; }
    if (!saved) return false;
    works.clear();
    for (const control of saved.controls || []) {
      try { works.set(control.id, normalizeControl(control)); } catch { /* ignore corrupt entries */ }
    }
    state.routeId = saved.routeId ?? null;
    state.revision = Number(saved.revision) || 0;
    state.phase = saved.phase || 'idle';
    state.reason = saved.reason || null;
    state.deviationKey = saved.deviationKey ?? null;
    state.rerouteCount = Number(saved.rerouteCount) || 0;
    state.lastLegalExits = Array.isArray(saved.lastLegalExits) ? saved.lastLegalExits : [];
    state.lastBlockedBy = Array.isArray(saved.lastBlockedBy) ? saved.lastBlockedBy : [];
    state.controlled = Boolean(saved.controlled || [...works.values()].some(control => activeWindow(control)));
    sync();
    return true;
  }

  function persist() {
    storage?.setItem?.('regional-guidance', JSON.stringify({
      routeId: state.routeId,
      revision: state.revision,
      phase: state.phase,
      reason: state.reason,
      controlled: state.controlled,
      deviationKey: state.deviationKey,
      rerouteCount: state.rerouteCount,
      lastLegalExits: state.lastLegalExits,
      lastBlockedBy: state.lastBlockedBy,
      controls: [...works.values()].map(clone),
    }));
    return snapshot();
  }

  function restoreNormal() {
    state.recovered = true;
    state.phase = 'restored';
    state.reason = 'control-cleared';
    state.lastDecision = { kind: 'restore', revision: state.revision };
    // A player-initiated clear must survive a fresh navigation session.
    persist();
    return snapshot();
  }

  function snapshot(time = now()) {
    const active = activeControls(time);
    const instruction = active.length
      ? { phase: 'detour', action: 'reroute', labelKo: '통제 구간을 피해 합법 우회', labelEn: 'Reroute via a legal detour' }
      : state.phase === 'restored'
        ? { phase: 'restored', action: 'resume', labelKo: '통제 해제, 기존 안내 복구', labelEn: 'Control cleared, resume normal guidance' }
        : state.phase === 'deviated'
          ? { phase: 'deviated', action: 'reroute', labelKo: '경로 이탈, 다시 탐색', labelEn: 'Off route, recalculating' }
          : { phase: 'normal', action: 'follow', labelKo: '현재 경로를 따라 이동', labelEn: 'Follow the current route' };
    return {
      state: clone(state),
      decision: decisionMeta(time),
      activeControls: active,
      scheduledControls: [...works.values()]
        .filter(control => !activeWindow(control, time) &&
          control?.start != null && timeOf(control.start) > timeOf(time))
        .map(clone),
      controlTimeline: [...works.values()].map(control => describeControl(control, time)),
      controls: active,
      controlIds: active.map(control => control.id),
      nextTransition: nextTransition(time),
      temporaryPairs: [...temporaryPairs(time)],
      activeControlLabels: active.map(control => controlLabel(control)),
      instruction,
      messageKo: active.length
        ? `${controlLabel(active[0])}: 통제 중, 합법 우회 안내`
        : state.phase === 'restored' ? '통제 해제: 기존 안내가 복구됨' : null,
      messageEn: active.length
        ? `${controlLabel(active[0])}: controlled, taking a legal detour`
        : state.phase === 'restored' ? 'Control cleared: normal guidance restored' : null,
    };
  }

  return {
    publish, remove, clear, sync, isBlocked, legalExits, chooseRoute, decisionFor, applyControlFeed, replaceControlFeed, describeControl, recover, acceptRoute, completeRoute, restore, restoreNormal, persist, snapshot,
    get state() { return clone(state); },
  };
}

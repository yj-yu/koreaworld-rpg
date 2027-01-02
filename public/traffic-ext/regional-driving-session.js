// Player-facing vehicle journey state for regional construction scenarios.
// This layer owns input choices and persistence; the route worker remains a
// pure planner. A saved session is intentionally JSON-safe for phone reloads.
const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));
const asStorage = storage => ({
  read(key) { try { return storage instanceof Map ? storage.get(key) : storage?.getItem?.(key); } catch { return null; } },
  write(key, value) { try { if (storage instanceof Map) storage.set(key, value); else storage?.setItem?.(key, value); } catch {} },
});
const safeId = value => value == null ? null : String(value);
const legalIds = result => new Set(result?.legalExitIds || result?.decision?.legalExitIds ||
  result?.legal?.map(edge => edge.id) || []);

function localDecision(controls, exits) {
  const active = controls.current();
  const blocked = (exits || []).filter(edge => active.some(control => {
    const ids = control.blockedExitIds || control.exitIds || [];
    return control.kind === 'turn' && (ids.includes(edge.id) || control.edgeId === edge.id || control.exitId === edge.id);
  }));
  const legal = (exits || []).filter(edge => !blocked.includes(edge));
  return { status: legal.length ? 'ok' : 'closed', legal, blocked,
    blockedBy: active.filter(control => blocked.some(edge => {
      const ids = control.blockedExitIds || control.exitIds || [];
      return ids.includes(edge.id) || control.edgeId === edge.id || control.exitId === edge.id;
    })) };
}

export function createRegionalDrivingSession({
  controls, router = null, storage = null, now = () => Date.now(), onStatus = null,
  key = 'koreaworld:regional-driving-session',
} = {}) {
  if (!controls?.snapshot || !controls?.current) throw new TypeError('regional driving session requires road controls');
  const store = asStorage(storage);
  const state = {
    version: 1, journeyId: null, destinationId: null, vehicleClass: 'car', direction: 'forward',
    phase: 'idle', routeId: null, routeRevision: 0, controlRevision: 0, preview: null,
    selectedExitId: null, safeTurnaround: null, failedAttempts: 0, visitCount: 0,
    rewardKeys: [], resumed: false, cancelledReason: null, updatedAt: null,
  };
  const emit = () => { const result = snapshot(); try { onStatus?.(result); } catch {} return result; };
  const persist = () => { state.updatedAt = new Date(now()).toISOString(); store.write(key, JSON.stringify(state)); return emit(); };
  const transition = (phase, extra = {}) => { state.phase = phase; Object.assign(state, extra);
    state.controlRevision = Number(controls.snapshot()?.revision) || 0; return persist(); };

  function snapshot() {
    const controlSnapshot = controls.snapshot();
    return {
      state: copy(state), controls: copy(controlSnapshot.controls || []),
      activeControls: copy(controls.current()), controlRevision: Number(controlSnapshot.revision) || 0,
      preview: copy(state.preview), selectedExitId: state.selectedExitId, safeTurnaround: copy(state.safeTurnaround),
      canCancel: !['idle', 'arrived', 'cancelled'].includes(state.phase),
      canResume: Boolean(state.journeyId && state.phase !== 'arrived'),
      messageKo: state.phase === 'detour' ? '통제 구간을 피해 합법 우회 중'
        : state.phase === 'recovering' ? '경로 이탈: 합법 경로를 다시 탐색 중'
        : state.phase === 'turn-choice' ? '차종과 방향에 맞는 합법 출구를 선택하세요'
        : state.phase === 'safe-turnaround' ? '고립 구간: 안전한 회차 지점으로 이동하세요'
        : state.phase === 'restored' ? '통제 해제: 기존 안내를 복구했습니다'
        : state.phase === 'cancelled' ? '운전을 취소하고 현재 위치에 정차했습니다'
        : state.phase === 'arrived' ? '목적지에 도착했습니다' : null,
      messageEn: state.phase === 'detour' ? 'Taking a legal detour around the control'
        : state.phase === 'recovering' ? 'Off route: recalculating a legal route'
        : state.phase === 'safe-turnaround' ? 'Isolated: proceed to a safe turnaround'
        : state.phase === 'restored' ? 'Control cleared: normal guidance restored'
        : state.phase === 'arrived' ? 'Arrived at the destination' : null,
    };
  }

  function start({ journeyId, destinationId, vehicleClass = 'car', direction = 'forward', routeId = null } = {}) {
    if (!journeyId || !destinationId) throw new TypeError('journeyId and destinationId are required');
    return transition('guiding', { journeyId: safeId(journeyId), destinationId: safeId(destinationId),
      vehicleClass: safeId(vehicleClass) || 'car', direction: safeId(direction) || 'forward', routeId: safeId(routeId),
      preview: null, selectedExitId: null, safeTurnaround: null, cancelledReason: null, resumed: false });
  }

  async function previewTurn({ arriving, exits = [], routeId = state.routeId } = {}) {
    if (!state.journeyId) throw new Error('start a journey before choosing a turn');
    const result = await router?.decisionFor?.({ arriving, exits, routeId, vehicleClass: state.vehicleClass, direction: state.direction })
      || localDecision(controls, exits);
    const ids = [...legalIds(result)];
    state.preview = { status: result.status || 'ok', legalExitIds: ids,
      blockedExitIds: (result.blocked || []).map(edge => edge.id), blockedBy: copy(result.blockedBy || []),
      routeId: safeId(result.route?.routeId || routeId), at: new Date(now()).toISOString() };
    state.routeId = state.preview.routeId || state.routeId;
    state.phase = result.status === 'closed' ? 'safe-turnaround' : ids.length > 1 ? 'turn-choice' : 'guiding';
    state.safeTurnaround = state.phase === 'safe-turnaround'
      ? { action: 'u-turn-or-stop', labelKo: '안전한 회차 지점에서 정차 후 재탐색' } : null;
    return persist();
  }

  function chooseExit(exitId) {
    const id = safeId(exitId);
    const allowed = legalIds(state.preview);
    if (!id || !allowed.has(exitId) && !allowed.has(id)) {
      state.failedAttempts++;
      return transition('turn-choice', { selectedExitId: null, cancelledReason: 'illegal-exit' });
    }
    return transition('guiding', { selectedExitId: id, safeTurnaround: null, cancelledReason: null });
  }

  async function recover({ routeId, deviationKey, arriving, exits = [] } = {}) {
    if (!state.journeyId) throw new Error('start a journey before recovery');
    state.phase = 'recovering'; state.routeId = safeId(routeId) || state.routeId; state.preview = null; emit();
    const result = await router?.recover?.({ routeId: state.routeId, deviationKey: safeId(deviationKey),
      arriving, exits, vehicleClass: state.vehicleClass, direction: state.direction })
      || await previewTurn({ arriving, exits, routeId: state.routeId });
    if (result?.status === 'rerouted') return transition('detour', { routeId: safeId(result.route?.routeId) || state.routeId, safeTurnaround: null });
    if (result?.status === 'ok') return transition('guiding', { safeTurnaround: null });
    state.failedAttempts++;
    return transition('safe-turnaround', { safeTurnaround: { action: 'u-turn-or-stop', labelKo: '합법 출구가 없어 안전한 회차 지점으로 이동' }, cancelledReason: 'no-legal-route' });
  }

  function cancel(reason = 'player-cancelled') {
    if (['idle', 'arrived', 'cancelled'].includes(state.phase)) return snapshot();
    return transition('cancelled', { cancelledReason: safeId(reason), safeTurnaround: null });
  }
  function resume() {
    const raw = store.read(key); if (!raw) return false;
    try { const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!saved?.journeyId || saved.version !== 1) return false;
      Object.assign(state, copy(saved), { resumed: true });
      state.controlRevision = Number(controls.snapshot()?.revision) || 0; emit(); return true;
    } catch { return false; }
  }
  function complete({ destinationId = state.destinationId, rewardKey = null } = {}) {
    if (!state.journeyId || safeId(destinationId) !== state.destinationId) return { ...snapshot(), completed: false };
    const reward = safeId(rewardKey), duplicate = reward && state.rewardKeys.includes(reward);
    if (duplicate) return { ...snapshot(), completed: true, duplicateReward: true };
    if (reward) state.rewardKeys.push(reward);
    state.visitCount++;
    return transition('arrived', { selectedExitId: null, safeTurnaround: null });
  }
  return { start, previewTurn, chooseExit, recover, cancel, resume, complete, persist, snapshot,
    get state() { return copy(state); } };
}

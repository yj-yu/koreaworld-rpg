// One serialisable instruction for the phone, large map and vehicle HUD.
// Keeping this adapter pure prevents a stale surface from inventing its own
// Korean/English wording during a reroute or a control-window transition.
const FALLBACK = {
  phase: 'normal',
  action: 'follow',
  labelKo: '현재 경로를 따라 이동',
  labelEn: 'Follow the current route',
};

export function vehicleGuidance(snapshot, notice = null) {
  const instruction = snapshot?.instruction || FALLBACK;
  const state = snapshot?.state || {};
  const detour = instruction.phase === 'detour' || instruction.phase === 'deviated';
  const messageKo = notice || snapshot?.messageKo || instruction.labelKo;
  const messageEn = snapshot?.messageEn || instruction.labelEn;
  return {
    phase: instruction.phase || 'normal',
    action: instruction.action || 'follow',
    routeId: state.routeId ?? null,
    revision: Number(state.revision) || 0,
    recovered: Boolean(state.recovered),
    controlled: Boolean(state.controlled || detour),
    activeControlIds: [...(snapshot?.controlIds || [])],
    activeControlLabels: [...(snapshot?.activeControlLabels || [])],
    scheduledControlIds: [...(snapshot?.scheduledControls || []).map(control => control.id)],
    controlTimeline: [...(snapshot?.controlTimeline || [])],
    decision: snapshot?.decision || {
      legalExitIds: [...(state.lastLegalExits || [])],
      blockedControlIds: [...(state.lastBlockedBy || [])],
      nextTransition: snapshot?.nextTransition || null,
      rerouteCount: Number(state.rerouteCount) || 0,
    },
    nextTransition: snapshot?.nextTransition || null,
    rerouteCount: Number(state.rerouteCount) || 0,
    legalExitIds: [...(state.lastLegalExits || [])],
    blockedControlIds: [...(state.lastBlockedBy || [])],
    deviationKey: state.deviationKey ?? null,
    messageKo,
    messageEn,
    // Consumers use this to choose the button/icon without parsing text.
    requiresReroute: instruction.action === 'reroute',
    canResume: instruction.action === 'resume' || instruction.action === 'follow',
  };
}

export function guidanceChanged(before, after) {
  return !before || before.phase !== after.phase ||
    before.action !== after.action ||
    before.routeId !== after.routeId ||
    before.revision !== after.revision ||
    before.messageKo !== after.messageKo;
}

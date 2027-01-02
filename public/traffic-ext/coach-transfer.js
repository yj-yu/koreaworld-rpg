// 환승 여정의 서비스 어댑터.
const finite = value => Number.isFinite(value);
const clean = value => typeof value === 'string' ? value.trim().slice(0, 80) : '';
const idOf = row => row?.bus ?? row?.id ?? row?.key ?? '';
const call = (source, bus) => {
  try { return typeof source === 'function' ? source(bus) : source; } catch { return null; }
};

export function transferLabel(row, tr = value => value) {
  const id = String(idOf(row) || tr('대체편'));
  const min = finite(row?.min) ? Math.max(0, Math.ceil(row.min)) : null;
  const target = row?.target || row?.to || '';
  const suffix = min == null ? '' : ' · ' + tr('{m}분 뒤').replace('{m}', min);
  return id + (target ? ' · ' + target : '') + suffix;
}

export function normalizeTransfer(raw, fallback = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const legs = Array.isArray(raw.legs) ? raw.legs.map((leg, index) => ({
    connectionId: clean(leg?.connectionId || raw.connectionId || fallback.connectionId || ('leg-' + (index + 1))),
    fromStop: clean(leg?.fromStop || leg?.from || ''),
    toStop: clean(leg?.toStop || leg?.to || ''),
    departAt: finite(leg?.departAt) ? leg.departAt : 0,
    arriveAt: finite(leg?.arriveAt) ? leg.arriveAt : 0,
    target: clean(leg?.target || raw.target || fallback.target || ''),
  })).filter(leg => leg.fromStop || leg.toStop || leg.target) : [];
  const first = legs[0] || raw;
  const connectionId = clean(raw.connectionId || first.connectionId || fallback.connectionId);
  const fromStop = clean(raw.fromStop || first.fromStop || first.from);
  const toStop = clean(raw.toStop || first.toStop || first.to);
  const target = clean(raw.target || first.target || fallback.target);
  if (!connectionId && !toStop && !target && !legs.length) return null;
  return {
    connectionId: connectionId || ('transfer:' + (fromStop || 'origin') + ':' + (toStop || target || 'next')),
    fromStop, toStop,
    departAt: finite(raw.departAt) ? raw.departAt : (finite(first.departAt) ? first.departAt : 0),
    arriveAt: finite(raw.arriveAt) ? raw.arriveAt : (finite(first.arriveAt) ? first.arriveAt : 0),
    target,
    legs,
    legIndex: Number.isInteger(raw.legIndex) && raw.legIndex >= 0 ? raw.legIndex : 0,
    status: raw.status || 'planned',
  };
}

export function coachTransferPlan(service, bus, selection) {
  const sources = [service?.transferFor, service?.connectionFor, bus?.transfer, bus?.connection];
  for (const source of sources) {
    const plan = normalizeTransfer(call(source, bus), {
      target: selection?.target,
      connectionId: selection?.serviceKey,
    });
    if (plan) return plan;
  }
  return null;
}

export function activeTransferLeg(transfer) {
  if (!transfer) return null;
  return transfer.legs?.[transfer.legIndex || 0] || transfer;
}

export function transferDue(transfer, clock) {
  const leg = activeTransferLeg(transfer);
  return !!leg && finite(leg.departAt) && clock > leg.departAt && leg.status !== 'boarded';
}

export function replacementCandidates(list = [], transfer, missedBus = '') {
  const leg = activeTransferLeg(transfer);
  const target = leg?.target || transfer?.target || '';
  const missed = String(missedBus || transfer?.rebookedAs || '');
  return list.filter(row => {
    const id = String(idOf(row));
    return id && id !== missed && row?.available !== false &&
      (!target || !row?.target || row.target === target);
  }).sort((a, b) =>
    (a?.min ?? Infinity) - (b?.min ?? Infinity) ||
    (a?.distance ?? Infinity) - (b?.distance ?? Infinity));
}

export function nextTransferLeg(transfer) {
  const next = transfer?.legs?.[(transfer.legIndex || 0) + 1];
  return next ? { ...next, status: 'planned', rebookedAs: '' } : null;
}

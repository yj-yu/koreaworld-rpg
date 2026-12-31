import { walkBetween, stopUse, DROP_OFF_ONLY, PICKUP_ONLY } from '../../app-ext/regional-transit/planner-walk.js';
import { areaView, hasLink } from './network.js';
import { transferReady } from './transfer.js';

// A shared index can refer to different municipal IDs. Persist the
// selected area's native reference, including after a change of operator.
export function platformRef(pack, area, index) {
  if (index == null) return null;
  const stop = pack.parts && area !== pack.id
    ? areaView(pack, area)?.stops.find(s => s.index === index)
    : pack.stops[index];
  if (!stop) return null;
  const { id, name, lat, lon } = stop;
  return { id, name, lat, lon };
}

export function resolvePlatform(pack, area, ref) {
  if (!ref) return null;
  const view = areaView(pack, area);
  if (!view || view.id !== area) return null;
  let match = null;
  for (const stop of view.stops) {
    if (stop.id !== ref.id || stop.name !== ref.name || stop.lat !== ref.lat || stop.lon !== ref.lon) continue;
    if (match) return null;
    match = stop;
  }
  return match;
}

function location(pack, index, area) {
  return { area, ...platformRef(pack, area, index) };
}

// Persist a transfer only after a confirmed exit. Never save a planned
// teleport, live traffic geometry, a worker, or the arrays of route stops.
export function checkpoint(state, time) {
  const { pack, origin, originArea, journey, dest, plannedAt, arrival } = state;
  const legs = journey.legs.filter(l => l.type === 'bus');
  const next = legs[0], final = legs[legs.length - 1];
  // A bus from the first area can serve a destination selected in the
  // second area's directory. Preserve that selection if the aliases split.
  const operator = pack.routes[final.route].areaId || pack.id;
  const selected = state.targetArea;
  const target = pack.parts && selected && selected !== operator &&
    areaView(pack, selected)?.stops.some(s => s.index === dest) ? selected : operator;
  return {
    version: 1, time, plannedAt, arrival, ...(state.extended === true && { extended: true }), serviceDate: pack.serviceDate || '',
    areas: (pack.parts || [pack]).map(a => a.id),
    from: location(pack, origin, originArea),
    board: location(pack, next.from, pack.routes[next.route].areaId || pack.id),
    target: location(pack, dest, target)
  };
}

export function pendingTransfer(sv, regions) {
  const p = sv.pendingRegional, last = sv.regional?.trips?.[0];
  if (p?.version !== 1 || !last || !Number.isSafeInteger(p.time) || p.time !== last.time ||
      p.from?.name !== last.to || !Number.isInteger(p.plannedAt) || !Number.isInteger(p.arrival) ||
      p.plannedAt < 0 || p.plannedAt >= 1440 || p.arrival < p.plannedAt || p.arrival >= 2880 ||
      !Array.isArray(p.areas) || ![1, 2].includes(p.areas.length)) return null;
  const [first, other] = p.areas;
  if (!p.areas.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id)
    && regions.some(r => r.id === id))) return null;
  if (other && !hasLink(regions, first, other)) return null;
  for (const s of [p.from, p.board, p.target]) {
    if (!s || !p.areas.includes(s.area) || !Number.isFinite(s.lat) || !Number.isFinite(s.lon) ||
        typeof s.name !== 'string' || !s.name.trim() || s.name.length > 160 ||
        typeof s.id !== 'string' || !s.id || s.id.length > 128) return null;
  }
  return p;
}

// Look up stable, agency-scoped platform IDs after reloading. Reordering a
// feed is safe. A moved or removed stop requires a fresh route selection.
export function restoreTransfer(pack, p, now) {
  let { arrival, plannedAt } = p;
  if ((pack.serviceDate || '') !== p.serviceDate) {
    // A simulated exit at 24:06 and a real clock at 00:07 describe the
    // same transfer on consecutive service dates. Rebase only that early
    // window. Never carry an arbitrary expired checkpoint to another day.
    if (!Number.isInteger(now) || now < 0 || now >= 180 ||
        !Number.isInteger(arrival) || arrival < 1440 || arrival >= 1620 ||
        typeof p.serviceDate !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(p.serviceDate)) return null;
    const day = Date.parse(p.serviceDate + 'T00:00:00Z');
    if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== p.serviceDate ||
        new Date(day + 86400000).toISOString().slice(0, 10) !== pack.serviceDate) return null;
    arrival -= 1440;
    plannedAt = 0;
  }
  const locate = ref => resolvePlatform(pack, ref.area, ref);
  const from = locate(p.from), board = locate(p.board), target = locate(p.target);
  if (!from || !board || !target || target.index === board.index) return null;
  const use = stopUse(pack.stops);
  if (use?.get(from.index) === PICKUP_ONLY || use?.get(board.index) === DROP_OFF_ONLY ||
      use?.get(target.index) === PICKUP_ONLY) return null;
  let footpath = null;
  if (from.index !== board.index) {
    const link = walkBetween(from, board);
    if (!link) return null;
    footpath = { type: 'walk', from: from.index, to: board.index, depart: arrival,
      arrive: arrival + link.minutes, meters: link.meters, estimated: true };
  }
  return {
    transfer: true, extended: p.extended === true, footpath, transferStop: board.index, origin: from.index, dest: target.index,
    originArea: p.from.area, targetArea: p.target.area, plannedAt, arrival,
    ready: transferReady({ legs: footpath ? [footpath] : [] }, arrival)
  };
}

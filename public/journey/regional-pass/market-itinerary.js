import { connections, normalizeTripOptions, prepareNodes, timetable } from './market-network.js';

// A beam bounds the working set even when many markets trade on the same date.
// This recommends a promising sequence, not a proof of the shortest route.
const FRONTIER = 72;
function better(a, b) {
  return a.repeated - b.repeated ||
    a.last - b.last ||
    a.transfer - b.transfer ||
    a.distance - b.distance ||
    a.first - b.first ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}

function extend(prefix, node, transfer, slot, maxKm) {
  const distance = (prefix?.distance ?? 0) + node.km + transfer;
  if (distance > maxKm) return null;
  return {
    previous: prefix,
    node,
    slot,
    legTransfer: transfer,
    key: prefix ? prefix.key + '/' + node.job.id : node.job.id,
    repeated: (prefix?.repeated ?? 0) + node.repeated,
    first: prefix?.first ?? slot.first,
    last: slot.last,
    distance,
    transfer: (prefix?.transfer ?? 0) + transfer,
  };
}

function seen(state, candidate) {
  for (let leg = state; leg; leg = leg.previous) {
    if (candidate === leg.node) return true;
  }
  return false;
}

function keep(list, candidate) {
  if (candidate === null) return;
  if (list.length === FRONTIER && better(candidate, list.at(-1)) >= 0) return;
  let lo = 0, hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (better(candidate, list[mid]) < 0) hi = mid;
    else lo = mid + 1;
  }
  list.splice(lo, 0, candidate);
  if (list.length > FRONTIER) list.pop();
}

function itinerary(best, requested) {
  const legs = [];
  for (let state = best; state; state = state.previous) {
    const { node, slot, legTransfer, previous } = state;
    legs.push({
      route: node.job,
      pickupDate: slot.pickup,
      deliveryDate: slot.delivery,
      transferKm: legTransfer,
      cargoKm: node.km,
      idleDays: previous ? slot.first - previous.last - 1 : slot.first,
    });
  }
  return {
    legs: legs.reverse(),
    complete: legs.length === requested,
    totalKm: best?.distance ?? 0,
    transferKm: best?.transfer ?? 0,
    daysUsed: best ? best.last + 1 : 0,
    newTrips: legs.length - (best?.repeated ?? 0),
  };
}

/**
 * Suggest consecutive challenges using only the packed pickup and delivery dates.
 * The next job begins no earlier than the day after the preceding handoff.
 * Tries to fill the trip count, then favours new jobs, early finish and short transfers.
 * Pass a saved startId to plan onward from a selected job.
 */
export function planDeliveries(routes, options = {}) {
  const settings = normalizeTripOptions(options);
  const nodes = prepareNodes(routes, settings);
  const nextSlot = timetable(settings.now, settings.days);
  const after = connections(nodes, settings.transferKm);
  const { trips, startId, totalKm } = settings;
  let current = [];
  for (const node of nodes) {
    if (startId && node.job.id !== startId) continue;
    const slot = nextSlot(0, node.pickup[4], node.delivery[4]);
    if (slot) keep(current, extend(null, node, node.approach, slot, totalKm));
  }
  for (let step = 1; step < trips && current.length; step++) {
    const next = [];
    for (const state of current) {
      if (state.last + 1 >= settings.days) continue;
      for (const {node, km} of after(state.node)) {
        if (seen(state, node)) continue;
        const slot = nextSlot(state.last + 1, node.pickup[4], node.delivery[4]);
        if (slot) keep(next, extend(state, node, km, slot, totalKm));
      }
    }
    if (!next.length) break;
    current = next;
  }
  return itinerary(current[0], trips);
}

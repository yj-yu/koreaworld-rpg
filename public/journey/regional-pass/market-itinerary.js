import { itinerarySearch } from './itinerary-search.js';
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

// For long trips, explore the chosen pickup before the regular shortlist.
export function planDeliveries(routes, options = {}) {
  const settings = normalizeTripOptions(options);
  const nodes = prepareNodes(routes, settings);
  const nextSlot = timetable(settings.now, settings.days);
  const after = connections(nodes, settings.transferKm);
  const { trips, startId, totalKm } = settings;
  function* starts() {
    for (const node of nodes) {
      if (startId && node.job.id !== startId) continue;
      const slot = nextSlot(0, node.pickup[4], node.delivery[4]);
      if (slot) yield extend(null, node, node.approach, slot, totalKm);
    }
  }
  function advance(state, {node, km}, depth, best) {
    const repeated = state.repeated + node.repeated;
    if (best && repeated > best.repeated) return null;
    if (state.distance + node.km + km > totalKm || seen(state, node)) return null;
    const slot = nextSlot(state.last + 1, node.pickup[4], node.delivery[4]);
    if (!slot) return null;
    if (best && repeated === best.repeated) {
      const last = slot.last + trips - depth - 1;
      if (last > best.last || last === best.last && state.transfer + km > best.transfer) return null;
    }
    return extend(state, node, km, slot, totalKm);
  }
  const links = state => state.last + 1 >= settings.days ? [] : after(state.node);
  return itinerary(itinerarySearch(starts(), trips, FRONTIER, better, links, advance,
    startId && trips >= 4), trips);
}

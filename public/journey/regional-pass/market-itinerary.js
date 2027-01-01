import { itinerarySearch } from './itinerary-search.js';
import { connections, normalizeTripOptions, prepareNodes, timetable } from './market-network.js';

// The shortlist is bounded, so the result need not be optimal.
const FRONTIER = 72;
function key(state) {
  return state.key ??= (state.previous ? key(state.previous) + '/' : '') + state.node.job.id;
}

function better(a, b) {
  return a.repeated - b.repeated ||
    a.last - b.last ||
    a.transfer - b.transfer ||
    a.distance - b.distance ||
    a.first - b.first ||
    (key(a) < key(b) ? -1 : a.key > b.key ? 1 : 0);
}

function extend(prefix, node, transfer, slot, maxKm) {
  const distance = (prefix?.distance ?? 0) + node.km + transfer;
  if (distance > maxKm) return null;
  return {
    previous: prefix,
    node,
    slot,
    legTransfer: transfer,
    key: null,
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
    if (best && repeated === best.repeated &&
        !fits(slot.last, depth + 1, state.transfer + km, best)) return null;
    return extend(state, node, km, slot, totalKm);
  }
  const links = state => state.last + 1 >= settings.days ? [] : after(state.node);
  function canExplore(state, depth, best) {
    if (state.repeated !== best.repeated) return state.repeated < best.repeated;
    return fits(state.last, depth, state.transfer, best);
  }
  function fits(last, depth, transfer, best) {
    const earliest = last + trips - depth;
    return earliest < best.last || (earliest === best.last && transfer <= best.transfer);
  }
  const deep = trips >= (startId ? 4 : 3);
  const open = !startId && trips === 5;
  const seeds = early => early && open
    ? [...starts()].filter(Boolean).sort((a,b) => a.first - b.first) : starts();
  return itinerary(itinerarySearch(deep ? seeds : starts(), trips, open ? 80 : FRONTIER,
    better, links, advance, deep && canExplore, open ? 4096 : 32000), trips);
}

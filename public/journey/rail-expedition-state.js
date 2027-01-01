// Checkpoints for rail expeditions. v1 records remain readable; v2 adds
// a player-selected order without changing the original route definitions.
const prefix = 'kw.railExpedition.v1.';
const key = (route, index) => prefix + route.id + '.' + index;
const signature = (route, index) => route.stops.slice(0, index + 1).map(s => s.name).join('/');
const orderedKey = route => 'kw.railExpedition.v2.order.' + route.id;

function validOrder(route, order) {
  return Array.isArray(order) && order.length === route.stops.length &&
    new Set(order).size === order.length && order.every(i => Number.isInteger(i) && i >= 0 && i < route.stops.length);
}
function orderOf(storage, route) {
  try {
    const order = JSON.parse(storage.getItem(orderedKey(route)));
    if (validOrder(route, order)) return order;
  } catch {}
  return route.stops.map((_, i) => i);
}
function checkpoint(storage, route, index) {
  const raw = storage.getItem(key(route, index));
  if (!raw) return false;
  try {
    const item = JSON.parse(raw);
    const legacy = item?.station == null && item?.path === signature(route, index);
    const current = item?.station === route.stops[index]?.name;
    return (legacy || current) &&
      Number.isSafeInteger(item.time) && item.time > 0 && item.time <= 8640000000000000;
  } catch { return false; }
}

export function progress(storage, route) {
  const order = orderOf(storage, route);
  let completed = 0, date = 0;
  for (const index of order) {
    if (!checkpoint(storage, route, index)) break;
    completed++;
    try { date = JSON.parse(storage.getItem(key(route, index))).time; } catch {}
  }
  return { completed, badge: completed === route.stops.length ? date : 0 };
}

export function recordVisit(storage, route, index) {
  const p = progress(storage, route), order = orderOf(storage, route);
  if (!route.stops[index] || order[p.completed] !== index) return false;
  storage.setItem(key(route, index), JSON.stringify({ path: signature(route, index), station: route.stops[index].name, time: Date.now() }));
  return true;
}

export function selectJourney(storage, route) {
  storage.setItem(prefix + 'current', route.id);
}

export function resumeJourney(storage, routes) {
  const id = storage.getItem(prefix + 'current');
  return routes.find(r => r.id === id);
}

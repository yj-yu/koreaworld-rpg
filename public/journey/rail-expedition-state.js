// One checkpoint per visited station. Tabs cannot overwrite a later stop with an older snapshot.
const prefix = 'kw.railExpedition.v1.';
const key = (route, index) => prefix + route.id + '.' + index;
const signature = (route, index) => route.stops.slice(0, index + 1).map(s => s.name).join('/');

export function progress(storage, route) {
  let completed = 0, date = 0;
  for (let i = 0; i < route.stops.length; i++) {
    const value = storage.getItem(key(route, i));
    if (!value) break;
    let item;
    try { item = JSON.parse(value); } catch { break; }
    if (item?.path !== signature(route, i) || !Number.isSafeInteger(item.time)
        || item.time <= 0 || item.time > 8640000000000000) break;
    completed++;
    date = item.time;
  }
  return { completed, badge: completed === route.stops.length ? date : 0 };
}

export function recordVisit(storage, route, index) {
  if (!route.stops[index] || progress(storage, route).completed !== index) return false;
  storage.setItem(key(route, index), JSON.stringify({ path: signature(route, index), time: Date.now() }));
  return true;
}

export function selectJourney(storage, route) {
  storage.setItem(prefix + 'current', route.id);
}

export function resumeJourney(storage, routes) {
  const id = storage.getItem(prefix + 'current');
  return routes.find(r => r.id === id);
}

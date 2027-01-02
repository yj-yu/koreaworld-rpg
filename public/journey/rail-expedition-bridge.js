// Connect the live rail stamp event to the nine station-expedition journals.
// The stamp timestamp makes the bridge idempotent across dialog reopen and reload.
import { recordObservationVisit } from './rail-expedition-observation.js';

const PREFIX = 'kw.railExpedition.arrival.v1.';
const arrivalKey = (route, station) => PREFIX + route.id + '.' + station.name;

export function attachRailExpeditionArrivals(rail, routes, storage = globalThis.localStorage) {
  if (!rail || !Array.isArray(routes) || !storage) return { sync() {}, dispose() {} };
  const byStation = new Map();
  for (const route of routes) {
    for (const [index, station] of route.stops.entries()) {
      const list = byStation.get(station.name) || [];
      list.push({ route, index, station });
      byStation.set(station.name, list);
    }
  }
  const sync = (station, stamp) => {
    if (!station || !stamp) return;
    for (const item of byStation.get(station.name) || []) {
      const key = arrivalKey(item.route, station);
      try {
        if (storage.getItem(key) === String(stamp)) continue;
        storage.setItem(key, String(stamp));
        recordObservationVisit(storage, item.route, item.index);
      } catch (error) {
        if (error.name === 'QuotaExceededError' || error.name === 'SecurityError') continue;
        throw error;
      }
    }
  };
  for (const item of byStation.values()) {
    for (const { station } of item) {
      const stamp = rail.saved?.[station.name];
      if (stamp) sync(station, stamp);
    }
  }
  const unsubscribe = rail.subscribeStamp?.(event => {
    for (const station of event.stamped || []) sync(station, rail.saved?.[station.name]);
  }) || (() => {});
  return { sync, dispose: unsubscribe };
}

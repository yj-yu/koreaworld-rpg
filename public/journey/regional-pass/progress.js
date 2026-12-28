import { releasePin, setPin } from '../map-pins.js';

export const reach = 120;
export function createPass({ saved, save, map, toXZ, toast, english }) {
  // Large catalogues have independent stamp budgets. Preserve legacy route IDs.
  const read = ids => Array.isArray(ids)
    ? ids.filter(id => typeof id === 'string').slice(-500) : [];
  const done = new Set([...read(saved.passStamps),...read(saved.passOutings)]);
  function stamp(category,id) {
    if (done.has(id)) return;
    const key = category==='outings' ? 'passOutings' : 'passStamps';
    const ids = read(saved[key]);
    if (ids.length>=500) done.delete(ids.shift());
    ids.push(id);
    saved[key] = ids;
    done.add(id);
  }
  let active = null, savedPin = null;
  const label = stop => stop[english() ? 1 : 0];
  function release() {
    releasePin(savedPin);
    savedPin = null;
  }
  function point(force = false) {
    if (!active) return;
    const m = map();
    if (!m) return;
    const { x, z, stop } = active;
    savedPin = setPin(m, savedPin, { x, z, label:label(stop) }, force);
  }
  function target(category, route, index) {
    const stop = route.stops[index];
    const [x,z] = toXZ(stop[2],stop[3]);
    active = { category, route, index, stop, x, z };
    saved.passTrip = { category, id:route.id, index };
  }
  // A save import retires this instance without ending the newly imported trip.
  let disposed = false;
  function stop({ dispose = false } = {}) {
    if (disposed) return;
    release();
    active = null;
    if (dispose) {
      disposed = true;
      return;
    }
    delete saved.passTrip;
    save();
  }
  function start(category, route, index = 0, restoring = false) {
    if (disposed || !Number.isInteger(index) || !route?.stops[index]) return false;
    target(category,route,index);
    point(!restoring);
    if (!restoring) save();
    return true;
  }
  function step(x,z) {
    if (!active) return false;
    const dx = x-active.x, dz = z-active.z;
    if (!(dx*dx + dz*dz <= reach*reach)) return false;
    const {category,route,index,stop:here} = active;
    const en = english(), cargo = category === 'delivery' || category === 'relay';
    if (index+1 === route.stops.length) {
      if (category==='relay') {
        const stamps = Array.isArray(saved.passMail) ? saved.passMail : [];
        if (!stamps.includes(route.id)) saved.passMail = [...stamps,route.id];
      } else {
        stamp(category,route.id);
      }
      stop();
      const end = cargo ? (en?'Delivered':'배송 완료') : (en?'Completed':'완주');
      toast?.(end + '  ' + (en?route.en:route.name));
    } else {
      target(category,route,index+1);
      point();
      save();
      const hit = category==='delivery' ? (en?'Picked up':'수령 완료') : label(here);
      toast?.(hit+'  →  '+label(active.stop));
    }
    return true;
  }
  // A detour never advances the itinerary or writes a checkpoint. Reuse
  // marker ownership so stopping a run restores the original destination.
  function detour(lat,lon,label) {
    const m = map();
    if (!m || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
    const [x,z] = toXZ(lat,lon);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (active) savedPin = setPin(m, savedPin, {x,z,label});
    else m.dest = {x,z,label};
    return true;
  }
  return { start, stop, step, point, detour, done, get active(){ return active; } };
}

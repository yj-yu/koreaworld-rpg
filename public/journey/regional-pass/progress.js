import { releasePin, setPin } from '../map-pins.js';

export const reach = 120;
// Ferry spawn radius, in metres.
export function atLanding(p,x,z) {
  return !!p && (x-p[0])**2 + (z-p[1])**2 <= 20*20;
}

export function createPass({ saved, save, map, toXZ, toast, english }, onComplete) {
  // Keep the last 500 stamps per catalogue.
  const read = ids => Array.isArray(ids)
    ? ids.filter(id => typeof id === 'string').slice(-500) : [];
  const done = new Set(saved.passStamps || saved.passOutings
    ? [...read(saved.passStamps),...read(saved.passOutings)] : undefined);
  function stamp(category,id) {
    if (done.has(id)) return;
    const key = category==='outings' ? 'passOutings' : 'passStamps';
    const ids = read(saved[key]);
    if (ids.length>=500) done.delete(ids.shift());
    ids.push(id);
    saved[key] = ids;
    done.add(id);
  }
  let active = null, savedPin = null, marker = null;
  const label = stop => stop[english() ? 1 : 0];
  function release() {
    if (savedPin) {
      // Copied maps inherit only the marker.
      const m = map();
      if (m && m !== savedPin.map && m.dest === savedPin.marker) m.dest = null;
      releasePin(savedPin);
    }
    savedPin = marker = null;
  }
  function syncPin(m,force = false) {
    if (!m) return;
    if (!force) {
      // Respect manual dismissal on the same map.
      if (savedPin?.map === m && savedPin.marker === marker) return;
      if (!savedPin && m.dest) return;
    }
    savedPin = setPin(m,savedPin,marker,force);
    if (savedPin) marker = savedPin.marker;
  }
  function point(force = false) {
    if (!active) return;
    const { x, z, stop } = active;
    marker = { x, z, label:label(stop) };
    syncPin(map(),force);
  }
  function target(category, route, index) {
    const stop = route.stops[index];
    const [x,z] = toXZ(stop[2],stop[3]);
    const p = category === 'ferry' && route.landings?.[index];
    active = { category, route, index, stop, x, z, landing: p ? toXZ(p[0],p[1]) : undefined };
    saved.passTrip = { category, id:route.id, index };
  }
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
    if (!(dx*dx + dz*dz <= reach*reach || atLanding(active.landing,x,z))) {
      syncPin(map());
      return false;
    }
    const {category,route,index,stop:here} = active;
    // Save the stage with the next pin, even on an early exit.
    if ((category === 'bus' || category === 'trails') && route.awards?.has(index)) {
      const stage = route.awards.get(index);
      stamp(category,stage);
      if (category === 'trails') onComplete?.(category,stage);
    }
    const en = english(), cargo = category === 'delivery' || category === 'relay';
    if (index+1 === route.stops.length) {
      if (category==='relay') {
        const stamps = Array.isArray(saved.passMail) ? saved.passMail : [];
        if (!stamps.includes(route.id)) saved.passMail = [...stamps,route.id];
      } else {
        stamp(category,route.id);
      }
      onComplete?.(category,route.id);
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
  function detour(lat,lon,label) {
    if (disposed) return false;
    const m = map();
    if (!m || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
    const [x,z] = toXZ(lat,lon);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (active) {
      marker = {x,z,label};
      syncPin(m,true);
    } else m.dest = {x,z,label};
    return true;
  }
  return { start, stop, step, point, detour, done, get active(){ return active; } };
}

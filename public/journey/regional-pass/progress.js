export const reach = 120;
export function createPass({ saved, save, map, toXZ, toast, english }) {
  const done = new Set(Array.isArray(saved.passStamps)
    ? saved.passStamps.filter(id => typeof id === 'string').slice(-500) : []);
  let active = null, marker = null, previous = null;
  const label = stop => stop[english() ? 1 : 0];
  function release() {
    const m = map();
    if (marker && m?.dest === marker) m.dest = previous;
    previous = marker = null;
  }
  function point(force = false) {
    if (!active) return;
    const m = map();
    if (!m || (!force && m.dest !== marker && (marker || m.dest))) return;
    if (!marker || m.dest !== marker) previous = m.dest || null;
    const { x, z, stop } = active;
    marker = m.dest = { x, z, label:label(stop) };
  }
  function target(category, route, index) {
    const stop = route.stops[index];
    const [x,z] = toXZ(stop[2],stop[3]);
    active = { category, route, index, stop, x, z };
    saved.passTrip = { category, id:route.id, index };
  }
  function stop() {
    release();
    active = null;
    delete saved.passTrip;
    save();
  }
  function start(category, route, index = 0, restoring = false) {
    if (!Number.isInteger(index) || !route?.stops[index]) return false;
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
    const en = english(), cargo = category === 'delivery';
    if (index+1 === route.stops.length) {
      done.add(route.id);
      saved.passStamps = [...done];
      stop();
      const end = cargo ? (en?'Delivered':'배송 완료') : (en?'Completed':'완주');
      toast?.(end + '  ' + (en?route.en:route.name));
    } else {
      target(category,route,index+1);
      point();
      save();
      const hit = cargo ? (en?'Picked up':'수령 완료') : label(here);
      toast?.(hit+'  →  '+label(active.stop));
    }
    return true;
  }
  return { start, stop, step, point, done, get active(){ return active; } };
}

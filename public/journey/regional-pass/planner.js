const radians = Math.PI / 180;
export function distance(a,b) {
  const dy = (b[2]-a[2])*radians;
  const dx = (b[3]-a[3])*radians;
  const h = Math.sin(dy/2)**2 + Math.cos(a[2]*radians)*Math.cos(b[2]*radians)*Math.sin(dx/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}

export function legs(route) {
  const stops = route.stops;
  return stops.map((stop,i) => i ? distance(stops[i-1],stop) : 0);
}

export function fromPlayer(stop,position,toXZ) {
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return null;
  const [x,z] = toXZ(stop[2],stop[3]);
  const km = Math.hypot(position.x-x,position.z-z)/1000;
  return Number.isFinite(km) ? km : null;
}

export function bookmarks({saved,save}) {
  const keys = Array.isArray(saved.passFavorites) ? saved.passFavorites : [];
  const favorites = new Set(keys.filter(key=>validId(key)).slice(-100));
  function toggle(id) {
    if (favorites.has(id)) favorites.delete(id);
    else {
      if (favorites.size >= 100) return false;
      favorites.add(id);
    }
    saved.passFavorites = [...favorites];
    save();
    return true;
  }
  // Never overwrite a partial or stale list.
  function current() {
    const list = saved.passFavorites;
    if (list===undefined) return !favorites.size;
    if (!Array.isArray(list) || list.length!==favorites.size) return false;
    let i = 0;
    for (const id of favorites) {
      if (list[i++]!==id || id==='prototype' || Object.hasOwn(Object.prototype,id)) return false;
    }
    return true;
  }
  return {favorites,toggle,current};
}

const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export function matcher(token, prefix = false) {
  if (!/[ㄱ-ㅎ]/u.test(token)) return key => prefix ? key.startsWith(token) : key.includes(token);
  let pattern = prefix ? '^' : '';
  for (const c of token) {
    const index = initials.indexOf(c);
    if (index < 0) {
      pattern += '^$.*+?()[]{}|\\'.includes(c) ? '\\'+c : c;
      continue;
    }
    const start = 0xac00 + index * 588;
    pattern += '['+c+String.fromCharCode(start)+'-'+String.fromCharCode(start+587)+']';
  }
  const expression = new RegExp(pattern,'u');
  return key => expression.test(key);
}

export const maxTrips = 5;
const validId = id => typeof id==='string' && /^[a-z0-9-]{1,96}$/i.test(id);

export function readPlan(saved,category) {
  const raw = saved.passPlan;
  if (!raw || !Array.isArray(raw.ids) || raw.category!==category) return [];
  if (raw.ids.length>maxTrips || raw.ids.some(id=>!validId(id))) return [];
  return new Set(raw.ids).size===raw.ids.length ? raw.ids.slice() : [];
}

export function removePlanItem(saved,category,id) {
  const ids = readPlan(saved,category);
  const i = ids.indexOf(id);
  if (i<0) return false;
  ids.splice(i,1);
  if (ids.length) saved.passPlan = {category,ids};
  else delete saved.passPlan;
  return true;
}

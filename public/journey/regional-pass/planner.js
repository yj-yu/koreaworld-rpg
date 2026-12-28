const radians = Math.PI / 180;
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[\s'’.-]+/gu,'');
}

function leading(text) {
  return text.replace(/[가-힣]/gu,c => initials[Math.floor((c.charCodeAt(0)-44032)/588)]);
}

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

function keywords(route) {
  const fields = [route.name,route.en,route.area,route.areaEn,route.theme,route.themeEn,route.region];
  for (const [ko,en] of route.stops) fields.push(ko,en);
  const key = normalize(fields.filter(Boolean).join('|'));
  return key+'|'+leading(key);
}

export function fromPlayer(stop,position,toXZ) {
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return null;
  const [x,z] = toXZ(stop[2],stop[3]);
  const km = Math.hypot(position.x-x,position.z-z)/1000;
  return Number.isFinite(km) ? km : null;
}

export function isMarketDay(digit,now) {
  const date = new Date(+now+9*3600000).getUTCDate();
  return (date-1)%5+1 === digit;
}

const pageSize = 6;
export function createPlanner(routes,{position,toXZ,now = Date.now(),favorites,done}) {
  const rows = routes.map(route => ({
    route,
    km:legs(route).reduce((sum,length)=>sum+length,0),
    start:fromPlayer(route.stops[0],position,toXZ),
    key:null,
    today:isMarketDay(route.stops[0][4],now)
  }));
  const near = rows.some(row=>row.start !== null);
  const orders = {
    nearest:(a,b)=>(a.start??Infinity)-(b.start??Infinity),
    shortest:(a,b)=>a.km-b.km
  };
  const filters = {
    todo:r=>!done.has(r.route.id),
    stamped:r=>done.has(r.route.id),
    saved:r=>favorites.has(r.route.id),
    today:r=>r.today
  };
  function select({query='',order,filter,page=0}) {
    const tokens = query.slice(0,80).trim().split(/\s+/u).map(normalize).filter(Boolean);
    const matches = rows.filter(row =>
      (!Object.hasOwn(filters,filter) || filters[filter](row)) &&
      tokens.every(token => (row.key ??= keywords(row.route)).includes(token)));
    if (Object.hasOwn(orders,order)) matches.sort(orders[order]);
    const pages = Math.ceil(matches.length/pageSize);
    const index = Math.max(0,Math.min(pages-1,Math.floor(page)||0));
    return {
      pages,index,count:matches.length,
      items:matches.slice(index*pageSize,(index+1)*pageSize)
    };
  }
  return {near,select};
}

export function bookmarks({saved,save}) {
  const keys = Array.isArray(saved.passFavorites) ? saved.passFavorites : [];
  const favorites = new Set(keys.filter(key=>typeof key==='string' && /^[a-z0-9-]{1,96}$/i.test(key)).slice(-100));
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
  return {favorites,toggle};
}

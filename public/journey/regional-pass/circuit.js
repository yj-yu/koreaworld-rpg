import {distance,legs} from './planner.js';

const maxTrips = 5;
const maxRoutes = 250;
const maxWork = 48;
const routeKey = /^[a-zA-Z0-9-]{1,96}$/;

// The save contains references only. Re-use the public stop list on every restore,
// and never accept a coordinate or a stamp supplied by the serialized plan.
export function readPlan(saved,category) {
  const raw = saved.passPlan;
  if (!raw || !Array.isArray(raw.ids) || raw.category!==category) return [];
  if (raw.ids.length>maxTrips || raw.ids.some(id=>typeof id!=='string' || !routeKey.test(id))) return [];
  return new Set(raw.ids).size===raw.ids.length ? raw.ids.slice() : [];
}

export function planStore({saved,save}) {
  function replace(category,ids) {
    if (!ids.length) {
      if (!saved.passPlan) return;
      delete saved.passPlan;
    } else {
      const candidate = {passPlan:{category,ids}};
      if (readPlan(candidate,category).length!==ids.length) throw Error('Invalid journey list');
      saved.passPlan = {category,ids:ids.slice()};
    }
    save();
  }
  function finish(category,id) {
    const ids = readPlan(saved,category);
    if (ids.includes(id)) replace(category,ids.filter(other=>other!==id));
  }
  function move(category,id,delta) {
    const ids = readPlan(saved,category);
    const i = ids.indexOf(id);
    const j = i+delta;
    if ((delta!==1 && delta!==-1) || i<0 || j<0 || j>=ids.length) return false;
    [ids[i],ids[j]] = [ids[j],ids[i]];
    replace(category,ids);
    return true;
  }
  return {
    get category(){return saved.passPlan?.category;},
    get ids(){return readPlan(saved,saved.passPlan?.category);},
    replace,finish,move
  };
}

export function resolvePlan(ids,routes) {
  const table = new Map(routes.map(r=>[r.id,r]));
  const rows = [];
  let total = 0;
  let transfer = 0;
  let previous = null;
  for (const id of ids) {
    const route = table.get(id);
    if (!route) {
      rows.push({id,missing:true});
      previous = null;
      continue;
    }
    const km = legs(route).reduce((a,b)=>a+b,0);
    const approach = previous ? distance(previous,route.stops[0]) : 0;
    transfer += approach;
    total += km+approach;
    rows.push({id,route,approach,km});
    previous = route.stops.at(-1);
  }
  return {rows,total,transfer,complete:rows.every(row=>!row.missing)};
}

// Treat each route as a directed leg. A reverse walk through the same places
// would violate the game's required order, especially for buses and ferries.
function node(route,done,favorites) {
  return {
    route,
    first:route.stops[0],
    last:route.stops.at(-1),
    km:legs(route).reduce((a,b)=>a+b,0),
    seen:done.has(route.id)?1:0,
    favorite:favorites.has(route.id)?1:0
  };
}

function compare(a,b) {
  return a.seen-b.seen ||
    b.favorite-a.favorite ||
    a.transfer-b.transfer ||
    a.total-b.total ||
    (a.key<b.key?-1:a.key>b.key?1:0);
}

function seed(n) {
  return {path:[n],key:n.route.id,tail:n,total:n.km,transfer:0,seen:n.seen,favorite:n.favorite};
}

function onward(previous,next,gap) {
  return {
    path:previous.path.concat(next),
    key:previous.key+'/'+next.route.id,
    tail:next,
    total:previous.total+gap+next.km,
    transfer:previous.transfer+gap,
    seen:previous.seen+next.seen,
    favorite:previous.favorite+next.favorite
  };
}

// Bound candidate storage before sorting. Keep more than one possible last
// stop, since the nearest route alone can leave the player at a dead end.
function retain(frontier,candidate) {
  if (frontier.length===maxWork && compare(candidate,frontier.at(-1))>=0) return;
  let i=frontier.length;
  while (i && compare(frontier[i-1],candidate)>0) i--;
  frontier.splice(i,0,candidate);
  if (frontier.length>maxWork) frontier.pop();
}

export function circuit(routes,{
  startId,count=3,maxGap=40,budget=200,
  done=new Set(),favorites=new Set()
}={}) {
  if (!Number.isInteger(count) || count<1 || count>maxTrips) throw RangeError('trip count');
  if (!Number.isFinite(budget) || budget<=0 || !Number.isFinite(maxGap) || maxGap<0) {
    throw RangeError('distance limit');
  }
  if (routes.length>maxRoutes) throw RangeError('too many routes');
  const nodes = routes.map(route=>node(route,done,favorites));
  const first = nodes.find(n=>n.route.id===startId);
  if (!first || first.km>budget) return [];
  let current = [seed(first)];
  const links = new Map();
  function neighbors(from) {
    if (links.has(from)) return links.get(from);
    const result = [];
    for (const to of nodes) {
      if (to===from) continue;
      const gap = distance(from.last,to.first);
      if (gap<=maxGap && gap+to.km<=budget) result.push({to,gap});
    }
    links.set(from,result);
    return result;
  }
  for (let depth=1;depth<count;depth++) {
    const next = [];
    for (const prefix of current) {
      for (const {to,gap} of neighbors(prefix.tail)) {
        if (prefix.total+gap+to.km>budget) continue;
        if (prefix.path.some(n=>n.route.id===to.route.id)) continue;
        retain(next,onward(prefix,to,gap));
      }
    }
    if (!next.length) break;
    current = next;
  }
  return current[0].path.map(n=>n.route);
}

import { itinerarySearch } from './itinerary-search.js';
import {distance,legs,maxTrips,readPlan,removePlanItem} from './planner.js';
export {readPlan} from './planner.js';
const maxRoutes = 250;
const maxWork = 48;

// The save contains references only. Re-use the public stop list on every restore,
// and never accept a coordinate or a stamp supplied by the serialized plan.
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
  // Completion saves the updated plan together with the stamp and checkpoint.
  const removeFromPlan = (category,id)=>removePlanItem(saved,category,id);
  function finish(category,id) {
    if (removeFromPlan(category,id)) save();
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
    replace,finish,move,removeFromPlan
  };
}

export function resolvePlan(ids,routes) {
  const rows = [];
  let total = 0;
  let transfer = 0;
  let previous = null;
  for (const id of ids) {
    // Only five IDs can be saved. Avoid a full index on each picker change.
    let route;
    for (let i=routes.length-1;i>=0;i--) {
      if (routes[i].id===id) { route=routes[i]; break; }
    }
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
    path:[...previous.path,next],
    key:previous.key+'/'+next.route.id,
    tail:next,
    total:previous.total+gap+next.km,
    transfer:previous.transfer+gap,
    seen:previous.seen+next.seen,
    favorite:previous.favorite+next.favorite
  };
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
  // The bounded search of displaced paths must not depend on pack order.
  nodes.sort((a,b)=>a.route.id < b.route.id ? -1 : Number(a.route.id !== b.route.id));
  const first = nodes.find(n=>n.route.id===startId);
  if (!first || first.km>budget) return [];
  const links = new Map();
  function neighbors(from) {
    if (links.has(from)) return links.get(from);
    const result = [];
    for (const to of nodes) {
      // One degree of latitude alone exceeds 111 km on this sphere.
      if (to===from || Math.abs(from.last[2]-to.first[2])*111>maxGap) continue;
      const gap = distance(from.last,to.first);
      if (gap<=maxGap && gap+to.km<=budget) result.push({to,gap});
    }
    links.set(from,result);
    return result;
  }
  const favoriteCount = nodes.reduce((sum,n)=>sum+n.favorite,0);
  function advance(prefix,{to,gap},depth,best) {
    // Only prune against a complete plan. Remaining legs may add favorites
    // but cannot undo a stamp or reduce the transfer distance.
    if (best) {
      const seen = prefix.seen+to.seen;
      if (seen>best.seen) return null;
      if (seen===best.seen) {
        const possible = Math.min(favoriteCount,prefix.favorite+to.favorite+count-depth-1);
        if (possible<best.favorite || (possible===best.favorite && prefix.transfer+gap>best.transfer)) return null;
      }
    }
    if (prefix.total+gap+to.km>budget) return null;
    if (prefix.path.some(n=>n.route.id===to.route.id)) return null;
    return onward(prefix,to,gap);
  }
  const best = itinerarySearch([seed(first)],count,maxWork,compare,p=>neighbors(p.tail),advance,count>=4);
  return best.path.map(n=>n.route);
}

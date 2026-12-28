// Rank by length first. A poor intermediate choice may be the only
// prefix with a legal onward trip. Follow displaced prefixes in depth
// first order without taking any slots from the regular shortlist.
// At most five trips are allowed by both planners. Limit extra edge
// visits per request, including failed connections and repeated trips.
export function itinerarySearch(starts, count, width, compare, links, extend) {
  let best, length = 0, spare = 1200;
  function consider(state, depth) {
    if (depth > length || (depth === length && compare(state,best) < 0)) {
      best = state;
      length = depth;
    }
  }
  function explore(state, depth) {
    if (!spare || depth === count) return;
    for (const edge of links(state)) {
      if (!spare) return;
      spare--;
      const next = extend(state,edge);
      if (!next) continue;
      consider(next,depth+1);
      explore(next,depth+1);
    }
  }
  function retain(list, state, depth) {
    if (!state) return;
    consider(state,depth);
    if (depth === count) return;
    if (list.length === width && compare(state,list[width-1]) >= 0) {
      explore(state,depth);
      return;
    }
    let lo = 0, hi = list.length;
    while (lo < hi) {
      const mid = (lo+hi) >> 1;
      if (compare(state,list[mid]) < 0) hi = mid;
      else lo = mid+1;
    }
    list.splice(lo,0,state);
    if (list.length > width) explore(list.pop(),depth);
  }
  let current = [];
  for (const state of starts) retain(current,state,1);
  for (let depth=2; depth<=count && current.length; depth++) {
    const next = [];
    for (const state of current) {
      for (const edge of links(state)) retain(next,extend(state,edge),depth);
    }
    current = next;
  }
  return best;
}

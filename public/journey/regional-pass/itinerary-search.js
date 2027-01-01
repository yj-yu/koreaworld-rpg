export function itinerarySearch(starts, count, width, compare, links, extend, canExplore, budget) {
  // Fixed circuit uses one reusable seed list.
  if (canExplore === true) {
    const list = starts;
    starts = () => list;
    canExplore = () => true;
    budget = 32000;
  }
  // Charge rejected links against the same budget.
  let best, length = 0, spare = 1200;
  function consider(state, depth) {
    if (depth > length || (depth === length && compare(state,best) < 0)) {
      best = state;
      length = depth;
    }
  }
  function explore(state, depth) {
    if (!spare || depth === count) return;
    if (length === count && canExplore && !canExplore(state, depth, best)) return;
    for (const edge of links(state)) {
      if (!spare) return;
      spare--;
      const next = extend(state,edge,depth,length === count ? best : null);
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
  if (canExplore) {
    spare = budget;
    for (const state of starts(true)) {
      if (!state) continue;
      consider(state,1);
      explore(state,1);
      if (!spare) break;
    }
    if (spare) return best;
    spare = 1200;
    starts = starts();
  }
  for (const state of starts) retain(current,state,1);
  for (let depth=2; depth<=count && current.length; depth++) {
    const next = [];
    for (const state of current) {
      for (const edge of links(state)) {
        retain(next,extend(state,edge,depth-1,length === count ? best : null),depth);
      }
    }
    current = next;
  }
  return best;
}

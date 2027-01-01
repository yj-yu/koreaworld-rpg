// Explore displaced prefixes without using shortlist slots. Both planners
// cap depth at five. Charge rejected edges against the same visit budget.
export function itinerarySearch(starts, count, width, compare, links, extend, fixed = false) {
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
  for (const state of starts) retain(current,state,1);
  if (fixed && current.length === 1) {
    spare = 32000;
    explore(current[0],1);
    if (spare) return best;
    spare = 1200;
  }
  for (let depth=2; depth<=count && current.length; depth++) {
    const next = [];
    for (const state of current) {
      for (const edge of links(state)) retain(next,extend(state,edge),depth);
    }
    current = next;
  }
  return best;
}

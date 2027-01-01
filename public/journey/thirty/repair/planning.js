import { dispatch } from './fleet.js';

// Distinguish a missing link, a high step, and a seat already committed
// to another rider. A rider getting off a bus releases that place for
// later runs, not for a second ticket on the same run.
function eligible(context, runs, profile, path) {
  return path.runs.every(code => {
    const run = runs.find(item => item.code === code);
    return run && (!profile.stepFree || context.fleet[run.bus].low);
  });
}

function allocate(candidates) {
  let best = null;
  function choose(i, chosen, seats, served, end, total) {
    if (best && served + candidates.length - i < best.served) return;
    if (i === candidates.length) {
      if (!best || served > best.served || (served === best.served &&
        (end < best.end || (end === best.end && total < best.total)))) {
        best = { chosen, served, end, total };
      }
      return;
    }
    for (const path of candidates[i]) {
      if (path.seats.some(key => seats.has(key))) continue;
      choose(i + 1, [...chosen, path], new Set([...seats, ...path.seats]),
        served + 1, Math.max(end, path.end), total + path.end);
    }
    choose(i + 1, [...chosen, null], seats, served, end, total);
  }
  choose(0, [], new Set(), 0, 0, 0);
  return best;
}

export function audit(context, runs) {
  const candidates = context.paths.map((paths, i) =>
    paths.filter(path => eligible(context, runs, context.riders[i], path)));
  const best = allocate(candidates);
  const reasons = best.chosen.map((path, i) => {
    if (path) return null;
    if (candidates[i].length) return 'seat';
    if (context.paths[i].some(route => eligible(context, runs, {}, route))) return 'steps';
    return 'gap';
  });
  return { ...best, reasons, done: best.served === context.riders.length };
}

// Choose feasible journey sets, then solve the much smaller vehicle
// allocation problem. This avoids searching arbitrary bus permutations.
export function solve(context, existing) {
  let best = null;
  const pending = new Map();
  function visit(i, required, seats, end) {
    if (required.size > context.limit) return;
    if (best && (required.size > best.size || (required.size === best.size && end >= best.end))) return;
    if (i === context.paths.length) {
      const key = [...required].sort().map(code => code + (required.get(code) ? 'L' : 'S')).join(',');
      if (!pending.has(key)) {
        const needed = [...required.keys()].filter(code => !existing.some(run => run.code === code));
        // A required lift is specific to a route and departure.
        const options = needed.map(code => context.fleet.map((bus, index) =>
          !required.get(code) || bus.low ? code + '.' + index : null).filter(Boolean));
        function match(runs, cursor) {
          if (cursor === options.length) return runs.slice(existing.length);
          for (const option of options[cursor]) {
            const result = dispatch(context, runs, option);
            if (!result.runs) continue;
            const route = match(result.runs, cursor + 1);
            if (route) return route;
          }
          return null;
        }
        pending.set(key, match(existing, 0));
      }
      const more = pending.get(key);
      if (more) best = { more, end, size: required.size };
      return;
    }
    for (const path of context.paths[i]) {
      if (path.seats.some(key => seats.has(key))) continue;
      const low = Boolean(context.riders[i].stepFree);
      if (low && path.runs.some(code => existing.some(r => r.code === code && !context.fleet[r.bus].low))) continue;
      const next = new Map(required);
      for (const code of path.runs) next.set(code, low);
      visit(i + 1, next, new Set([...seats, ...path.seats]), Math.max(end, path.end));
    }
  }
  visit(0, new Map(existing.map(r => [r.code, false])), new Set(), 0);
  return best?.more || null;
}

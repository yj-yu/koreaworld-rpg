// Coordinates are metres in the game's museum projection. The van travels
// along straight lines at a fictional 500 m/min. Round each leg separately.
export function leg(a, b) {
  const metres = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)));
  return {metres, minutes: Math.ceil(metres / 500)};
}

function shuffled(list, random) {
  const order = [...list];
  for (let i = order.length - 1; i; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function visitPlans(order, remaining, accept) {
  if (!remaining.length) return accept(order);
  for (const next of remaining) {
    visitPlans([...order, next], remaining.filter(id => id !== next), accept);
  }
}

// A partial run has no implicit journey back. Complete runs always include
// the return, so a last pickup near the depot can be worth a longer detour.
export function travel(job, order) {
  if (!Array.isArray(order) || new Set(order).size !== order.length ||
      !order.every(id => Number.isInteger(id) && id > 0 && id < job.stops.length)) return null;
  const complete = order.length === job.stops.length - 1;
  const route = complete ? [...order, 0] : order;
  const log = [];
  let minutes = 0, metres = 0, at = 0;
  for (const id of route) {
    const road = job.links[at][id];
    metres += road.metres;
    const arrival = minutes + road.minutes;
    const wait = id === job.release ? Math.max(0, job.ready - arrival) : 0;
    const loading = job.loads[id];
    minutes = arrival + wait + loading;
    log.push({from: at, id, road, arrival, wait, loading, finish: minutes});
    at = id;
  }
  const fragile = log.find(entry => entry.id === job.fragile);
  const age = fragile ? minutes - fragile.finish : 0;
  const locked = order.includes(job.art) &&
    (!order.includes(job.caseId) || order.indexOf(job.caseId) > order.indexOf(job.art));
  const spoiled = age > job.limit;
  const late = minutes > job.deadline;
  return {order: [...order], complete, log, minutes, metres, age, locked, spoiled, late,
    delivered: complete && !locked && !spoiled && !late};
}

// Stage 1: shortest elapsed time. Stage 2: collect packing material before
// its matching exhibit, with a delayed release. Stage 3: keep a sensitive
// object within its transport allowance, including all intervening waits.
export function dispatch(rows, depot, level, random = Math.random) {
  if (!Array.isArray(rows) || !rows.includes(depot) || ![1, 2, 3].includes(level)) return null;
  const valid = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
  if (!valid(depot)) return null;
  const seen = new Set([depot.x + '/' + depot.z]);
  const nearby = rows.filter(p => {
    if (!valid(p)) return false;
    const key = p.x + '/' + p.z;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a,b) => leg(depot,a).metres - leg(depot,b).metres || a.x - b.x || a.z - b.z);
  const count = Math.min(level + 2, nearby.length);
  if (count < 3) return null;
  const stops = [depot, ...shuffled(nearby.slice(0, count + 2), random).slice(0, count)];
  const links = stops.map(a => stops.map(b => a === b ? null : leg(a,b)));
  const loads = stops.map((_, i) => i ? 4 + 2 * Math.floor(random() * 4) : 0);
  const ids = stops.slice(1).map((_, i) => i + 1);
  const [caseId, art, release] = shuffled(ids, random);
  const job = {
    level, stops, links, loads, caseId: level > 1 ? caseId : null,
    art: level > 1 ? art : null, release: level > 1 ? release : null,
    ready: links[0][release].minutes + 15 + Math.floor(random() * 21),
    fragile: level === 3 ? release : null, limit: Infinity, deadline: Infinity,
  };
  // Finishing with the sensitive piece always meets this allowance.
  // Since it is a third location, the case rule never prevents that.
  if (job.fragile) job.limit = links[release][0].minutes + 8 + Math.floor(random() * 13);
  const plans = [];
  visitPlans([], ids, order => {
    const result = travel(job, order);
    if (result.delivered) plans.push(result);
  });
  plans.sort((a,b) => a.minutes - b.minutes || a.metres - b.metres);
  const best = plans[0];
  job.deadline = best.minutes + [0, 15, 8, 0][level];
  job.best = best;
  job.plans = plans.filter(p => p.minutes <= job.deadline);
  return job;
}

// A hint rescues the longest viable prefix. Never recommend a step that
// requires the player to have selected a different earlier museum.
export function advise(job, order) {
  if (!travel(job, order)) return null;
  for (let keep = order.length; keep >= 0; keep--) {
    const plan = job.plans.find(p => order.slice(0, keep).every((id,i) => p.order[i] === id));
    if (plan) return {undo: order.length - keep, next: plan.order[keep], minutes: plan.minutes};
  }
  return null;
}

// A saved order is meaningful only for this manifest. Save compact IDs,
// not timings, score or hints supplied by a previous client.
export function manifest({sites, host, level, seed}) {
  if (!host || !Array.isArray(sites) || !Number.isInteger(seed)) return null;
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const job = dispatch([host, ...sites], host, level, random);
  if (job) job.key = JSON.stringify([seed, level, ...job.stops.map(s => [s.id, s.x, s.z])]);
  return job;
}

export function restore(job, saved) {
  if (saved?.key === job.key && Number.isInteger(saved.hints) && saved.hints >= 0 &&
      saved.hints <= 99 && travel(job, saved.order)) return {order: [...saved.order], hints: saved.hints};
  return {order: [], hints: 0};
}

export function stars(job, run, hints) {
  if (!run.delivered) return 0;
  const optimal = run.minutes === job.best.minutes;
  return 1 + Number(optimal) + Number(!hints);
}

import { bounds, duties, ticket } from './tour-coach.js';
import { transfer } from './dispatch-route.js';

// A reserve belongs to one rider and one direction. This is conservative:
// two riders never have to rely on the same unspent money. A protected
// journey must have a replacement after EACH possible cancellation, not
// just a second path which may already have left at the time of notice.
export const outbound = 1, homebound = 2, both = 3;

function path(first, second, cutoff) {
  const end = second || first;
  const legs = second ? [first, second] : [first];
  return {
    legs, ids: legs.map(l => l.id), cost: first.fare + (second?.fare || 0),
    margin: Math.min(cutoff - end.arrive, second ? second.depart - first.arrive - transfer : Infinity),
    start: first.depart, end: end.arrive,
  };
}

export function journeys(db, from, to, open, close) {
  const list = [];
  for (const first of db.outgoing.get(from) || []) {
    if (first.depart >= close) break;
    if (first.depart < open || first.arrive > close) continue;
    if (first.to === to) list.push(path(first, null, close));
    else for (const next of db.outgoing.get(first.to) || []) {
      if (next.depart >= close) break;
      if (next.to === to && next.depart >= first.arrive + transfer && next.arrive <= close) {
        list.push(path(first, next, close));
      }
    }
  }
  return list;
}

const byFare = (a, b) => a.cost - b.cost || b.margin - a.margin || a.end - b.end ||
  a.legs.length - b.legs.length || b.start - a.start;

// A new first ride can use any eligible route, but a replacement for
// the second coach must preserve the first ticket, even when another
// coach would have reached the very same interchange for less money.
export function backups(routes, cushion = 0) {
  const eligible = routes.filter(r => r.margin >= cushion).sort(byFare);
  const first = new Map(), second = new Map();
  for (const r of eligible) {
    if (!first.has(r.start)) first.set(r.start, eligible.find(s => s.start > r.start) || null);
    if (r.legs.length > 1) {
      const key = r.ids[0] + '/' + r.legs[1].depart;
      if (!second.has(key)) second.set(key, eligible.find(s => s.ids[0] === r.ids[0] &&
        s.legs.length === 2 && s.legs[1].depart > r.legs[1].depart) || null);
    }
  }
  return eligible.map(route => {
    const alternate = [first.get(route.start)];
    if (route.legs.length === 2) alternate.push(second.get(route.ids[0] + '/' + route.legs[1].depart));
    const extra = alternate.every(Boolean) ? Math.max(0, ...alternate.map(s => s.cost - route.cost)) : Infinity;
    return { route, alternate, extra };
  });
}

function directions(db, job, i, role, cushion, cache) {
  const { open, check, leave, close } = bounds(job, i, role);
  const home = job.crew[i].home;
  function read(from, to, a, b) {
    const key = [from, to, a, b].join('/');
    if (!cache.has(key)) cache.set(key, backups(journeys(db, from, to, a, b), cushion));
    return cache.get(key);
  }
  return [read(home, job.venue, open, check), read(job.venue, home, leave, close)];
}

// For a fixed coverage mask, the guarantee costs add. We can pick a
// least-cost journey on each side separately; no coach crosses the show.
function best(options, covered, pinned) {
  let pick = null;
  for (const candidate of options) {
    const { route, extra } = candidate;
    if (pinned && (route.ids.length !== pinned.length || route.ids.some((v, i) => pinned[i] !== v))) continue;
    const reserve = covered ? extra : 0;
    if (!Number.isFinite(reserve)) continue;
    const need = route.cost + reserve;
    if (!pick || need < pick.need || (need === pick.need && byFare(route, pick.route) < 0)) {
      pick = { ...candidate, reserve, need, covered };
    }
  }
  return pick;
}

export function contracts(db, job, i, cushion = 0, pin = null, cache = new Map()) {
  if (!job.crew[i] || (pin && !ticket(db, job, i, pin))) return [];
  const contracts = [];
  for (const role of duties) {
    if (pin && pin[0] !== role) continue;
    const [out, back] = directions(db, job, i, role, cushion, cache);
    const go = [best(out, false, pin?.[1]), best(out, true, pin?.[1])];
    const ret = [best(back, false, pin?.[2]), best(back, true, pin?.[2])];
    for (const mask of [0, outbound, homebound, both]) {
      const a = go[mask & outbound], b = ret[(mask & homebound) >> 1];
      if (!a || !b) continue;
      const pass = ticket(db, job, i, [role, a.route.ids, b.route.ids]);
      contracts.push({ pass, mask, go: a, ret: b, reserve: a.reserve + b.reserve, need: a.need + b.need });
    }
  }
  return contracts;
}

function extend(team, contract) {
  const { pass, mask } = contract;
  return {
    roles: team.roles | pass.role,
    out: team.out + Number(!!(mask & outbound)),
    back: team.back + Number(!!(mask & homebound)),
    full: team.full + Number(mask === both),
    cost: team.cost + pass.cost,
    reserve: team.reserve + contract.reserve,
    need: team.need + contract.need,
    members: [...team.members, contract],
  };
}

function cheaper(a, b) {
  return a.need - b.need || a.cost - b.cost;
}

export function preferCover(a, b, priority = 'full') {
  return b[priority] - a[priority] || b.out + b.back - a.out - a.back ||
    b.full - a.full || cheaper(a, b);
}

// Directions and duties are the only shared constraints. Keep the
// least expensive prefix for each exact set of coverage counts.
export function coverage(db, job, { cushion = 0, pins = [], required = [] } = {}) {
  const cache = new Map();
  const lists = job.crew.map((_, i) => contracts(db, job, i, cushion, pins[i], cache));
  let layer = [{ roles: 0, out: 0, back: 0, full: 0, cost: 0, need: 0, reserve: 0, members: [] }];
  for (const [i, offers] of lists.entries()) {
    const next = new Map();
    const must = required[i] ?? 0;
    for (const prev of layer) for (const c of offers) {
      if ((c.mask & must) !== must || (prev.roles & c.pass.role)) continue;
      const candidate = extend(prev, c);
      const key = [candidate.roles, candidate.out, candidate.back, candidate.full].join('/');
      if (!next.has(key) || cheaper(candidate, next.get(key)) < 0) next.set(key, candidate);
    }
    layer = [...next.values()];
  }
  const all = layer.filter(g => g.roles === 3);
  return { lists, all };
}

export function shortlist(table, budget, priority = 'full') {
  const sorted = table.all.slice().sort((a, b) => preferCover(a, b, priority));
  const affordable = sorted.filter(g => g.need <= budget);
  const gap = sorted.reduce((n, g) => Math.min(n, g.need), Infinity) - budget;
  const top = sorted[0] || null;
  return { affordable, gap: Math.max(0, gap), top };
}

export function simulate(db, job, team, id) {
  if (!team || team.members.length !== job.crew.length) return null;
  const updates = [], affected = [], missing = [];
  let cost = 0;
  for (const [i, member] of team.members.entries()) {
    const { pass, go, ret } = member;
    const ids = pass.ids.slice();
    for (const [index, dir] of [go, ret].entries()) {
      const at = dir.route.ids.indexOf(id);
      if (at < 0) continue;
      affected.push(i);
      if (!dir.covered) {
        missing.push(i);
        continue;
      }
      const swap = dir.alternate[at];
      if (!swap || swap.cost > dir.need || swap.ids[at] === id || swap.legs[at].depart <= dir.route.legs[at].depart) return null;
      ids[1 + index] = swap.ids;
    }
    const next = ticket(db, job, i, ids);
    if (!next) return null;
    updates.push(next);
    cost += next.cost;
  }
  if (!affected.length) return null;
  return { affected, missing, updates, cost: missing.length ? null : cost };
}

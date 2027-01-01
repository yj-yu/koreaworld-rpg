import { assess, bounds, compare, duties, solutions, ticket } from './tour-coach.js';
import { transfer } from './dispatch-route.js';

// Inject exactly one incident into an already ticketed team. The service
// identifier matters: everyone on that vehicle is affected together.
export const disruptions = [0, 15, 30, 45, 60, 90];

export function services(group) {
  const rows = new Map();
  for (const p of group.members) {
    for (const key of ['go', 'ret']) {
      for (const [index, leg] of p[key].legs.entries()) {
        if (!rows.has(leg.id)) rows.set(leg.id, { leg, riders: [] });
        rows.get(leg.id).riders.push({ i: p.i, key, index });
      }
    }
  }
  return [...rows.values()].sort((a, b) => a.leg.depart - b.leg.depart);
}

function incident(db, job, base, id, delay) {
  if (!base?.complete || !disruptions.includes(delay)) return null;
  const row = services(base).find(r => r.leg.id === id);
  if (!row) return null;
  const { leg, riders } = row;
  const replacement = delay ? { ...leg, arrive: leg.arrive + delay } : undefined;
  const board = { byId: { get: key => key === id ? replacement : db.byId.get(key) } };
  const maySwap = leg.depart <= bounds(job, 0, 1).check;
  const locked = base.members.map(pass => {
    const rider = riders.find(r => r.i === pass.i);
    if (!rider) return null;
    const { key, index } = rider;
    const count = index + Number(delay !== 0);
    const prefix = pass[key].legs.slice(0, count);
    const to = key === 'go' ? job.venue : job.crew[pass.i].home;
    const at = delay ? leg.to : leg.from;
    const ready = delay ? leg.arrive + delay + (at === to ? 0 : transfer) : leg.depart + 1;
    const latest = key === 'go' ? job.curtain - 20 : job.crew[pass.i].close;
    return { key, prefix, at, to, ready, latest };
  });
  return { board, leg, riders, delay, maySwap, locked };
}

// Keep every unaffected trip and paid ride. A cancellation is known
// at departure, too late to board another vehicle at the same minute.
function* changes(db, pass, rule) {
  if (!rule) {
    yield pass.ids;
    return;
  }
  const { prefix, at, to, ready, key, latest } = rule;
  const kept = prefix.map(leg => leg.id);
  function replace(ids) {
    return key === 'go' ? [pass.role, ids, pass.ids[2]] : [pass.role, pass.ids[1], ids];
  }
  if (at === to) {
    yield replace(kept);
    return;
  }
  for (const first of db.outgoing.get(at) || []) {
    if (first.depart >= latest) break;
    if (first.depart < ready || first.arrive > latest) continue;
    if (first.to === to) {
      yield replace([...kept, first.id]);
    } else if (!kept.length) {
      for (const last of db.outgoing.get(first.to) || []) {
        if (last.depart >= latest) break;
        if (last.to === to && last.arrive <= latest && last.depart >= first.arrive + transfer) yield replace([first.id, last.id]);
      }
    }
  }
}

function allowed(job, base, event, i, ids) {
  const candidate = ticket(event.board, job, i, ids);
  if (!candidate) return null;
  const pass = base.members[i], rule = event.locked[i];
  if (!event.maySwap && pass.role !== candidate.role) return null;
  for (const key of ['go', 'ret']) {
    const legs = candidate[key].legs;
    if (key !== rule?.key) {
      if (legs.length !== pass[key].legs.length || legs.some((l, k) => l.id !== pass[key].legs[k].id)) return null;
    } else {
      if (!rule.prefix.every((l, k) => legs[k]?.id === l.id)) return null;
      const next = legs[rule.prefix.length];
      if (next && next.depart < rule.ready) return null;
    }
  }
  return candidate;
}

export function inspectRescue(db, job, original, id, delay, revised) {
  const base = assess(db, job, original);
  const event = incident(db, job, base, id, delay);
  if (!event || !Array.isArray(revised) || revised.length !== job.crew.length) return null;
  for (const [i, ids] of revised.entries()) if (!allowed(job, base, event, i, ids)) return null;
  const group = assess(event.board, job, revised);
  if (!group?.complete) return null;
  const ledger = base.members.map((pass, i) => {
    const old = pass.go.legs.concat(pass.ret.legs);
    const next = group.members[i].go.legs.concat(group.members[i].ret.legs);
    const returned = old.filter(l => !next.some(n => n.id === l.id));
    const bought = next.filter(l => !old.some(n => n.id === l.id));
    return { returned, bought, roleChanged: pass.role !== group.members[i].role };
  });
  const total = field => ledger.flatMap(row => row[field]).reduce((sum, leg) => sum + leg.fare, 0);
  return { group, base, event, ledger, refund: total('returned'), payment: total('bought') };
}

export function rescue(db, job, original, id, delay) {
  const base = assess(db, job, original);
  const event = incident(db, job, base, id, delay);
  if (!event) return null;
  const lists = base.members.map((p, i) => {
    const choices = [];
    for (const [, out, back] of changes(db, p, event.locked[i])) {
      for (const role of event.maySwap ? duties : [p.role]) {
        const candidate = allowed(job, base, event, i, [role, out, back]);
        if (candidate) choices.push(candidate);
      }
    }
    return choices;
  });
  const normal = assess(event.board, job, original);
  function options(locked = [], priority = 'cost') {
    if (locked.some((p, i) => p && !lists[i]?.includes(p))) return null;
    const all = solutions(lists, locked);
    const affordable = all.filter(g => g.cost <= job.budget).sort((a, b) => compare(a, b, priority));
    const minimum = all.reduce((n, g) => Math.min(n, g.cost), Infinity);
    return { affordable, minimum };
  }
  return { event, base, lists, options, intact: !!normal?.complete };
}

export function audit(db, job, original, delay) {
  const base = assess(db, job, original);
  if (!base?.complete || !disruptions.includes(delay)) return null;
  return services(base).map(({ leg, riders }) => {
    const event = incident(db, job, base, leg.id, delay);
    if (assess(event.board, job, original)?.complete) return { leg, riders, status: 'safe' };
    const run = rescue(db, job, original, leg.id, delay);
    const { affordable, minimum } = run.options();
    const status = affordable.length ? 'repair' : Number.isFinite(minimum) ? 'money' : 'stranded';
    return { leg, riders, status, minimum };
  });
}

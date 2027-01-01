import { transfer } from './dispatch-route.js';

// The show, crew duties, opening times and curfews are fictional.
// The timetable supplies real sampled services, fares and travel bounds.
export const setup = 1, pack = 2;
export const duties = [0, setup, pack];
export const before = role => 20 + (role === setup ? 45 : 0);
export const after = role => 15 + (role === pack ? 35 : 0);

export function bounds(job, i, role) {
  const member = job.crew[i];
  return {
    open: member.open,
    check: job.curtain - before(role),
    leave: job.curtain + job.duration + after(role),
    close: member.close,
  };
}

function verify(db, ids, from, to, earliest, latest) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 2) return null;
  const legs = ids.map(id => db.byId.get(id));
  let cost = 0, at = from, next = earliest, margin = Infinity;
  for (const leg of legs) {
    if (!leg || leg.from !== at || leg.depart < next || leg.arrive > latest) return null;
    if (at !== from) margin = Math.min(margin, leg.depart - next);
    cost += leg.fare;
    next = leg.arrive + transfer;
    at = leg.to;
  }
  if (at !== to) return null;
  return { legs, cost, start: legs[0].depart, end: legs.at(-1).arrive, margin };
}

// Margin measures a uniform delay on any one ride. Waiting for the
// performance to end resets the clock, even after a tight arrival.
export function ticket(db, job, i, choice) {
  if (!Number.isInteger(i) || !job.crew[i] || !Array.isArray(choice) || choice.length !== 3) return null;
  const [role, out, back] = choice;
  if (!duties.includes(role)) return null;
  const { open, check, leave, close } = bounds(job, i, role);
  const home = job.crew[i].home;
  const go = verify(db, out, home, job.venue, open, check);
  const ret = verify(db, back, job.venue, home, leave, close);
  if (!go || !ret) return null;
  return combine(i, role, go, ret, check, close);
}

function combine(i, role, go, ret, check, close) {
  return {
    i, role, go, ret, cost: go.cost + ret.cost, minutes: ret.end - go.start,
    margin: Math.min(go.margin, ret.margin, check - go.end, close - ret.end),
    rides: go.legs.length + ret.legs.length,
    ids: [role, go.legs.map(l => l.id), ret.legs.map(l => l.id)],
  };
}

export function assess(db, job, picks) {
  if (!Array.isArray(picks) || picks.length !== job.crew.length) return null;
  const members = [];
  let cost = 0, minutes = 0, roles = 0, margin = Infinity, rides = 0;
  for (const [i, choice] of picks.entries()) {
    if (choice === null) continue;
    const pass = ticket(db, job, i, choice);
    if (!pass || (roles & pass.role)) return null;
    roles |= pass.role;
    cost += pass.cost;
    minutes += pass.minutes;
    rides += pass.rides;
    margin = Math.min(margin, pass.margin);
    members.push(pass);
  }
  const complete = members.length === job.crew.length && roles === (setup | pack) && cost <= job.budget;
  return { members, roles, cost, minutes, rides, margin, complete };
}

function dominates(a, b) {
  return a.cost <= b.cost && a.minutes <= b.minutes && a.margin >= b.margin && a.rides <= b.rides;
}

function keep(list, candidate) {
  if (list.some(other => dominates(other, candidate))) return;
  for (let i = list.length - 1; i >= 0; i--) {
    if (dominates(candidate, list[i])) list.splice(i, 1);
  }
  list.push(candidate);
}

// A traveller is free between arriving for setup and leaving after
// teardown. Outward and return services can be pruned independently.
function options(db, from, to, earliest, latest, outbound) {
  const result = [];
  const add = (leg, via) => {
    const legs = via ? [leg, via] : [leg];
    const start = leg.depart, end = (via || leg).arrive;
    keep(result, {
      legs, start, end, cost: leg.fare + (via?.fare ?? 0), rides: legs.length,
      minutes: outbound ? latest - start : end - earliest,
      margin: Math.min(latest - end, via ? via.depart - leg.arrive - transfer : Infinity),
    });
  };
  for (const first of db.outgoing.get(from) || []) {
    if (first.depart < earliest || first.arrive > latest) continue;
    if (first.to === to) {
      add(first);
      continue;
    }
    for (const last of db.outgoing.get(first.to) || []) {
      if (last.depart > latest) break;
      if (last.to !== to || last.arrive > latest || last.depart < first.arrive + transfer) continue;
      add(first, last);
    }
  }
  return result;
}

export function passes(db, job, i) {
  const home = job.crew[i].home;
  const outward = new Map(), returning = new Map();
  return duties.flatMap(role => {
    const { open, check, leave, close } = bounds(job, i, role);
    if (!outward.has(check)) outward.set(check, options(db, home, job.venue, open, check, true));
    if (!returning.has(leave)) returning.set(leave, options(db, job.venue, home, leave, close, false));
    const result = [];
    for (const go of outward.get(check)) for (const ret of returning.get(leave)) {
      keep(result, combine(i, role, go, ret, check, close));
    }
    return result;
  });
}

export const priorities = ['cost', 'minutes', 'margin', 'rides'];
export function compare(a, b, priority) {
  for (const field of [priority, ...priorities]) {
    const delta = field === 'margin' ? b.margin - a.margin : a[field] - b[field];
    if (delta) return delta;
  }
  return 0;
}

// Each layer covers exactly one more musician. A partial team only
// competes against other teams with the same two duties already taken.
export function solutions(lists, fixed = [], buffer = 0) {
  let layer = [[{ cost: 0, minutes: 0, rides: 0, margin: Infinity, roles: 0, members: [] }]];
  for (let i = 0; i < lists.length; i++) {
    const next = [[], [], [], []];
    const choices = fixed[i] ? [fixed[i]] : lists[i];
    for (const bucket of layer) for (const plan of bucket) for (const pass of choices) {
      if (pass.i !== i || (pass.role & plan.roles) || pass.margin < buffer) continue;
      const roles = pass.role | plan.roles;
      keep(next[roles], {
        cost: plan.cost + pass.cost,
        minutes: plan.minutes + pass.minutes,
        rides: plan.rides + pass.rides,
        margin: Math.min(plan.margin, pass.margin),
        roles, members: [...plan.members, pass],
      });
    }
    layer = next;
  }
  return layer[3] || [];
}

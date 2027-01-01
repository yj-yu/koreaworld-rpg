// Transfer time covers finding the bay and making a handoff. It is a
// rule of the puzzle, not a claim about the sampled operators.
export const transfer = 12;

export function start(job) {
  return { at: job.from, ready: job.open, spent: 0, legs: [], visited: [job.from] };
}

export function delivered(job, state) {
  return state.at === job.to && (!job.via || state.visited.includes(job.via));
}

export function blocked(job, state, leg) {
  if (!leg || state.at !== leg.from || delivered(job, state)) return 'wrong';
  if (leg.depart < state.ready) return 'missed';
  if (state.visited.includes(leg.to)) return 'repeat';
  if (leg.to === job.to && job.via && !state.visited.includes(job.via)) return 'pickup';
  if (leg.arrive > job.close) return 'late';
  if (leg.fare + state.spent > job.money) return 'fare';
  if (state.legs.length >= job.max || (state.legs.length + 1 === job.max && leg.to !== job.to)) return 'limit';
  return null;
}

export function boardCoach(db, job, state, id) {
  const leg = db.byId.get(id);
  if (blocked(job, state, leg)) return null;
  return {
    at: leg.to, ready: leg.arrive + (leg.to === job.to ? 0 : transfer),
    spent: state.spent + leg.fare, legs: [...state.legs, leg],
    visited: [...state.visited, leg.to],
  };
}

export function follow(db, job, ids, initial = start(job)) {
  if (!Array.isArray(ids) || ids.length > job.max) return null;
  let s = initial;
  for (const id of ids) {
    s = boardCoach(db, job, s, id);
    if (!s) return null;
  }
  return s;
}

export function rank(a, b, cheap) {
  const time = a.ready - b.ready, fare = a.spent - b.spent;
  return (cheap ? fare || time : time || fare) || a.legs.length - b.legs.length;
}

// At an identical set of visited terminals the same future connections
// are possible. Keep both an earlier arrival and a lower fare if they
// trade off, even if they took a different order of prior connections.
export function alternatives(db, job, initial = start(job), protectedTrip = false) {
  let frontier = [initial];
  const arrivals = [];
  while (frontier.length) {
    const groups = new Map();
    for (const s of frontier) {
      if (delivered(job, s)) {
        arrivals.push(s);
        continue;
      }
      if (s.legs.length >= job.max) continue;
      // A later, affordable way to finish must exist at this very
      // terminal. Once a miss is irreversible every later miss is too.
      const cutoff = protectedTrip ? lastChance(db, job, s) : Infinity;
      for (const leg of db.outgoing.get(s.at)) {
        if (leg.depart < s.ready) continue;
        if (leg.depart >= job.close || leg.depart >= cutoff) break;
        if (blocked(job, s, leg)) continue;
        const id = leg.to + '/' + [...s.visited].sort().join('/');
        const peers = groups.get(id) || [];
        const ready = leg.arrive + (leg.to === job.to ? 0 : transfer);
        const spent = s.spent + leg.fare;
        if (peers.some(other => other.ready <= ready && other.spent <= spent)) continue;
        const keep = peers.filter(other => other.ready < ready || other.spent < spent);
        keep.push(boardCoach(db, job, s, leg.id));
        groups.set(id, keep);
      }
    }
    frontier = [...groups.values()].flat();
  }
  arrivals.sort((a, b) => rank(a, b, false));
  let best = Infinity;
  return arrivals.filter(s => {
    if (s.spent >= best) return false;
    best = s.spent;
    return true;
  });
}

// Miss exactly one departure. Tickets already ridden stay paid, the
// missed ticket is not charged, and all simultaneous departures are gone.
export function reroute(db, job, completed, index) {
  if (!Number.isInteger(index) || index < 0 || index >= completed.legs.length) return null;
  const checked = follow(db, job, completed.legs.map(l => l.id));
  if (!checked || !delivered(job, checked)) return null;
  const prefix = checked.legs.slice(0, index).map(l => l.id);
  const before = follow(db, job, prefix);
  const lost = checked.legs[index];
  const stranded = { ...before, ready: lost.depart + 1 };
  return { stranded, lost, choices: alternatives(db, job, stranded) };
}

export function review(db, job, ids) {
  const completed = follow(db, job, ids);
  if (!completed || !delivered(job, completed)) return null;
  const misses = completed.legs.map((_, i) => reroute(db, job, completed, i));
  const margin = completed.legs.slice(1).map((a, i) => a.depart - completed.legs[i].arrive - transfer);
  return { completed, margin, misses, covered: misses.filter(m => m.choices.length).length };
}

// Last feasible first departure at this terminal. Binary search uses
// the fact that a later lower bound can only remove feasible routes. We only need a single recovery after
// a miss, not a second backup for that recovery.
export function lastChance(db, job, initial) {
  const rows = db.outgoing.get(initial.at);
  let answer = -1, left = 0, right = rows.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const t = rows[mid].depart;
    if (t < initial.ready) { left = mid + 1; continue; }
    if (t >= job.close || !alternatives(db, job, { ...initial, ready: t }).length) {
      right = mid - 1;
    } else {
      answer = t;
      left = mid + 1;
    }
  }
  return answer;
}

export function protectedOptions(db, job, initial = start(job)) {
  // For each fixed past leg, the recovery is tested from its original
  // prefix. Tickets bought later have no bearing on that test.
  let prefix = start(job);
  for (const a of initial.legs) {
    if (lastChance(db, job, prefix) <= a.depart) return [];
    prefix = boardCoach(db, job, prefix, a.id);
    if (!prefix) return [];
  }
  return alternatives(db, job, initial, true);
}

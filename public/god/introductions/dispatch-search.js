import { begin, complete, pickup, ready, ride, status } from './dispatch-batch.js';

// A destination still to be visited cannot share the current stop:
// automatic deliveries there are already complete. Missing pickups in
// other towns need a visit too, even if the player has been there before.
export function needed(job, s) {
  const stops = new Set();
  for (const [i, p] of job.parcels.entries()) {
    const phase = status(s, i);
    if (phase === 'delivered') continue;
    if (phase === 'waiting' && p.from !== s.at) stops.add(p.from);
    stops.add(p.to);
  }
  return stops;
}

function covers(a, b) {
  return a.time <= b.time && ready(a) <= ready(b) && a.spent <= b.spent;
}

function keep(groups, s) {
  const key = [s.at, s.load, s.done, s.rides].join('/');
  const old = groups.get(key) || [];
  if (old.some(peer => covers(peer, s))) return;
  const peers = old.filter(peer => !covers(s, peer));
  peers.push(s);
  groups.set(key, peers);
}

export function compare(a, b, mode = 'time') {
  if (mode === 'fare') return a.spent - b.spent || a.time - b.time || a.rides - b.rides;
  if (mode === 'rides') return a.rides - b.rides || a.time - b.time || a.spent - b.spent;
  return a.time - b.time || a.spent - b.spent || a.rides - b.rides;
}

// Each step either adds a new pickup or spends a ride. Equal masks and
// ride count therefore always meet in the same layer. There are no free
// cycles even on routes that bring a courier back to an earlier terminal.
export function* search(db, job, initial = begin(job)) {
  let layer = [initial], examined = 0;
  const solved = [];
  while (layer.length) {
    const groups = new Map();
    for (const s of layer) {
      if (complete(job, s)) {
        solved.push(s);
        continue;
      }
      const stops = needed(job, s);
      const remaining = job.max - s.rides;
      if (stops.size > remaining) continue;
      for (let i = 0; i < job.parcels.length; i++) {
        const next = pickup(job, s, i);
        if (typeof next !== 'string') keep(groups, next);
      }
      // For equal destinations, price and duration the first affordable
      // coach dominates later ones. Wait for a parcel at its own counter.
      const taken = new Set();
      for (const leg of db.outgoing.get(s.at)) {
        if (++examined % 1500 === 0) yield examined;
        if (leg.depart < ready(s) || s.spent + leg.fare > job.budget) continue;
        if (stops.size === remaining && !stops.has(leg.to)) continue;
        const key = [leg.to, leg.fare, leg.arrive - leg.depart].join('/');
        if (taken.has(key)) continue;
        taken.add(key);
        const next = ride(job, s, leg);
        if (typeof next !== 'string') keep(groups, next);
      }
    }
    layer = [...groups.values()].flat();
  }
  return solved.sort((a, b) => compare(a, b));
}

export async function recommendations(db, job, s, signal, pause = () => new Promise(r => setTimeout(r, 0))) {
  const work = search(db, job, s);
  while (!signal.aborted) {
    const result = work.next();
    if (result.done) {
      const list = [];
      for (const mode of ['time', 'fare', 'rides']) {
        const plan = result.value.sort((a, b) => compare(a, b, mode))[0];
        if (!plan) break;
        const existing = list.find(a => a.plan === plan);
        if (existing) existing.modes.push(mode);
        else list.push({ modes: [mode], plan });
      }
      return list;
    }
    await pause();
  }
  return null;
}

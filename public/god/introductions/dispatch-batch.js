import { transfer } from './dispatch-route.js';

// Every pickup is a choice. Deliveries at the arrival terminal happen
// in deadline order, before any pickups or onward boarding.
export const handling = 5;
const bit = i => 1 << i;
export const complete = (job, s) => s.done === (1 << job.parcels.length) - 1;
export const ready = s => Math.max(s.time, s.boarding);
export const status = (s, i) => s.done & bit(i) ? 'delivered' : s.load & bit(i) ? 'aboard' : 'waiting';
export const used = (job, s) => job.parcels.reduce((n, p, i) => n + (s.load & bit(i) ? p.size : 0), 0);

export function begin(job) {
  return {
    at: job.from, time: job.open, boarding: job.open, spent: 0, rides: 0,
    load: 0, done: 0, track: [],
  };
}

export function pickup(job, s, index) {
  const p = job.parcels[index];
  if (!Number.isInteger(index) || !p || p.from !== s.at || status(s, index) !== 'waiting') return 'unavailable';
  if (used(job, s) + p.size > job.capacity) return 'full';
  const time = Math.max(p.release, s.time) + handling;
  if (time >= p.due || job.parcels.some((q, i) => status(s, i) !== 'delivered' && time >= q.due)) return 'late';
  const event = { id: index, at: s.at, time, start: time - handling };
  return { ...s, time, load: s.load | bit(index), track: [...s.track, event] };
}

export function ride(job, s, leg) {
  if (!leg || s.at !== leg.from || complete(job, s)) return 'unavailable';
  if (s.rides >= job.max) return 'limit';
  if (leg.depart < ready(s)) return 'missed';
  if (leg.fare + s.spent > job.budget) return 'fare';
  let time = leg.arrive, done = s.done, load = s.load;
  const drop = [];
  for (const [i, parcel] of job.parcels.entries()) {
    if ((load & bit(i)) && leg.to === parcel.to) drop.push(i);
  }
  drop.sort((a, b) => job.parcels[a].due - job.parcels[b].due);
  const deliveries = [];
  for (const i of drop) {
    time += handling;
    if (time > job.parcels[i].due) return 'late';
    load &= ~bit(i);
    done |= bit(i);
    deliveries.push({ index: i, time });
  }
  if (job.parcels.some((p, i) => !(done & bit(i)) && time >= p.due)) return 'late';
  const event = { id: leg.id, at: leg.to, time, start: leg.depart, deliveries };
  const result = {
    at: leg.to, time, boarding: leg.arrive + transfer, spent: s.spent + leg.fare,
    rides: s.rides + 1, load, done, track: [...s.track, event],
  };
  if (result.rides === job.max && !complete(job, result)) return 'limit';
  return result;
}

export function perform(db, job, s, id) {
  if (typeof id === 'number') return pickup(job, s, id);
  return ride(job, s, db.byId.get(id));
}

export function replay(db, job, ids) {
  if (!Array.isArray(ids) || ids.length > job.parcels.length + job.max) return null;
  const states = [begin(job)];
  for (const id of ids) {
    const next = perform(db, job, states.at(-1), id);
    if (typeof next === 'string') return null;
    states.push(next);
  }
  return states;
}

export function metrics(job, s) {
  const receipts = s.track.flatMap(e => e.deliveries || []);
  const reserve = receipts.map(r => job.parcels[r.index].due - r.time);
  return {
    receipts, tightest: reserve.length ? Math.min(...reserve) : null,
    waiting: s.track.reduce((wait, e, i) => {
      const before = s.track[i - 1]?.time ?? job.open;
      return wait + e.start - before;
    }, 0),
  };
}

export function progress(job, s) {
  return job.parcels.map((p, i) => {
    const phase = status(s, i);
    const received = s.track.find(e => e.id === i)?.time;
    const arrival = s.track.flatMap(e => e.deliveries || []).find(d => d.index === i)?.time;
    return { phase, received, arrival, remaining: p.due - (arrival ?? s.time) };
  });
}

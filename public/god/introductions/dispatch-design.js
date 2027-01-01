import { manifests } from './dispatch-manifests.js';
import { terminals } from './dispatch-board.js';
import { recommendations } from './dispatch-search.js';
import { begin, replay, complete, handling, used } from './dispatch-batch.js';

export const catalogue = manifests.flatMap(job => job.parcels.map(p => p.name));
export const towns = Object.keys(terminals);
export const maxItems = 6;
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const tuple = (v, size) => Array.isArray(v) && v.length === size;
const known = station => towns.includes(station);

// Only the six editable fields per parcel cross the clipboard boundary.
// Text is selected from the game's bilingual catalogue on this device.
export function blueprint(job) {
  return [job.from, job.open, job.budget, job.capacity, job.max,
    job.parcels.map(p => [p.from, p.to, p.release, p.due, p.size,
      catalogue.findIndex(n => n[0] === p.name[0] && n[1] === p.name[1])])];
}

export function parseDesign(data) {
  if (!tuple(data, 6)) return { issue: 'format' };
  const [from, open, budget, capacity, max, rows] = data;
  if (!known(from)) return { issue: 'station' };
  if (!integer(open, 0, 1439)) return { issue: 'time' };
  if (!integer(budget, 1, 300000)) return { issue: 'budget' };
  if (!integer(capacity, 1, 4)) return { issue: 'capacity' };
  if (!integer(max, 1, 6)) return { issue: 'rides' };
  if (!Array.isArray(rows) || !integer(rows.length, 1, maxItems)) return { issue: 'count' };
  const parcels = [];
  for (const [index, row] of rows.entries()) {
    if (!tuple(row, 6)) return { issue: 'format', index };
    const [a, b, release, due, size, item] = row;
    if (!known(a) || !known(b)) return { issue: 'station', index };
    if (a === b) return { issue: 'loop', index };
    if (!integer(item, 0, catalogue.length - 1)) return { issue: 'item', index };
    if (!integer(size, 1, 2)) return { issue: 'size', index };
    if (!integer(release, 0, 1439) || !integer(due, 0, 1439)) return { issue: 'time', index };
    if (due <= Math.max(open, release) + handling * 2) return { issue: 'window', index };
    parcels.push({ from: a, to: b, release, due, size, name: catalogue[item] });
  }
  return { job: { from, open, budget, capacity, max, parcels, title: ['직접 만든 근무', 'Custom shift'] } };
}

export function changeOrder(job, index, step) {
  const target = index + step;
  if (!integer(index, 0, job.parcels.length - 1) || ![-1, 1].includes(step) || !job.parcels[target]) return false;
  const items = job.parcels;
  [items[index], items[target]] = [items[target], items[index]];
  return true;
}

export function newParcel(job) {
  const last = job.parcels.at(-1);
  const from = last?.to ?? job.from;
  const to = from === job.from ? towns.find(key => key !== from) : job.from;
  const name = catalogue.find(n => !job.parcels.some(p => p.name[0] === n[0])) || catalogue[0];
  return { from, to, release: job.open, due: 1439, size: 1, name };
}

// Seek a playable change to one constraint. A later deadline can change
// unloading order, so retest the exact proposal instead of assuming that
// it preserves a route found with a looser set of constraints.
async function alternative(db, job, kind, signal, pause) {
  const loose = { ...job };
  let mode = 'time';
  if (kind === 'budget') {
    loose.budget = 300000;
    mode = 'fare';
  } else if (kind === 'max') {
    loose.max = 6;
    mode = 'rides';
  } else if (kind === 'capacity') {
    loose.capacity = 4;
  } else {
    loose.parcels = job.parcels.map(p => ({ ...p, due: 1439 }));
  }
  if (kind !== 'due' && loose[kind] === job[kind]) return null;
  const options = await recommendations(db, loose, begin(loose), signal, pause);
  const plan = options?.find(option => option.modes.includes(mode))?.plan;
  if (!plan) return null;
  const ids = plan.track.map(e => e.id);
  const states = replay(db, loose, ids);
  const proposal = { ...job };
  if (kind === 'capacity') proposal.capacity = Math.max(...states.map(s => used(job, s)));
  if (kind === 'budget') proposal.budget = plan.spent;
  if (kind === 'max') proposal.max = plan.rides;
  if (kind === 'due') {
    const receipts = plan.track.flatMap(e => e.deliveries || []);
    proposal.parcels = job.parcels.map((p, i) => ({
      ...p, due: Math.max(p.due, receipts.find(r => r.index === i).time),
    }));
  }
  const end = replay(db, proposal, ids)?.at(-1);
  if (!end || !complete(proposal, end)) return { kind, job: loose, plan };
  return { kind, job: proposal, plan: end };
}

export async function testDesign(db, data, signal, pause, report = () => {}) {
  const { job, issue, index } = parseDesign(data);
  if (signal.aborted) return null;
  if (!job) return { issue, index };
  const routes = await recommendations(db, job, begin(job), signal, pause);
  if (signal.aborted) return null;
  if (routes.length) return { job, routes };
  const suggestions = [];
  for (const kind of ['budget', 'max', 'capacity', 'due']) {
    report(kind);
    const option = await alternative(db, job, kind, signal, pause);
    if (signal.aborted) return null;
    if (option) suggestions.push(option);
  }
  return { job, routes: [], suggestions };
}

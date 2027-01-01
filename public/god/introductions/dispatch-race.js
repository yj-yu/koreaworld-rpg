import { parseDesign } from './dispatch-design.js';
import { manifests } from './dispatch-manifests.js';
import { complete, replay, used } from './dispatch-batch.js';
import { newShelf } from './dispatch-shelf.js';

export const codeLimit = 1200;
export const margins = [0, 10, 30, 60];
export const rules = ['open', 'purse', 'clock', 'compact', 'all'];
const exact = (list, n) => Array.isArray(list) && list.length === n;

function limits(job, states, rule, margin) {
  const end = states.at(-1);
  const compact = rule === 'compact' || rule === 'all';
  const clock = rule === 'clock' || rule === 'all';
  const purse = rule === 'purse' || rule === 'all';
  const slips = end.track.flatMap(e => e.deliveries || []);
  // A single terminal may receive several items. Preserve the author's
  // unloading order, including ties, when moving the deadlines forward.
  const parcels = job.parcels.map((p, i) => {
    const receipt = slips.find(s => s.index === i);
    return { ...p, due: clock ? Math.min(p.due, receipt.time + margin) : p.due };
  });
  return {
    ...job, parcels,
    capacity: compact ? Math.max(...states.map(s => used(job, s))) : job.capacity,
    max: compact ? end.rides : job.max,
    budget: purse ? end.spent : job.budget,
  };
}

// Use the shipped board's service identifiers and record only choices.
// The receiver never trusts supplied fares, scores, labels or timestamps.
export function challenge(db, index, ids, rule = 'open', margin = 0) {
  const custom = Array.isArray(index);
  const source = custom ? parseDesign(index).job : Number.isInteger(index) && manifests[index];
  if (!source || !rules.includes(rule) || !margins.includes(margin)) return null;
  if (rule !== 'clock' && rule !== 'all' && margin !== 0) return null;
  const path = replay(db, source, ids);
  if (!path || !complete(source, path.at(-1))) return null;
  const job = limits(source, path, rule, margin);
  const opponent = replay(db, job, ids)?.at(-1);
  if (!opponent || !complete(job, opponent)) return null;
  const code = (custom ? 'BAG2' : 'BAG1') + JSON.stringify([db.hash, index, ids, rule, margin]);
  if (code.length > codeLimit) return null;
  return { job, index, opponent, code, rule, margin };
}

export function receive(db, input) {
  if (typeof input !== 'string' || input.length > codeLimit) return null;
  const code = input.trim();
  if (!code.startsWith('BAG1[') && !code.startsWith('BAG2[')) return null;
  let parts;
  try { parts = JSON.parse(code.slice(4)); } catch { return null; }
  if (!exact(parts, 5) || parts[0] !== db.hash) return null;
  const result = challenge(db, ...parts.slice(1));
  return result?.code === code ? result : null;
}

export function loadRace(db, log, input, replace = false) {
  const race = receive(db, input);
  if (!race) return 'invalid';
  if (log.rival?.code !== race.code) {
    if (log.rival && !replace) return 'confirm';
    log.rival = { code: race.code, memory: newShelf() };
  }
  log.racing = true;
  return 'ready';
}

// Compare each receipt on its own clock. The visitor can reach a
// different terminal last, so comparing the nth ride would be misleading.
export function standings(race, player) {
  const { opponent, job } = race;
  const slips = s => new Map(s.track.flatMap(e => e.deliveries || []).map(r => [r.index, r.time]));
  const theirs = slips(opponent), mine = slips(player);
  const rows = job.parcels.map((p, i) => ({
    name: p.name, target: theirs.get(i), actual: mine.get(i),
    lead: mine.has(i) ? theirs.get(i) - mine.get(i) : null,
  }));
  if (!complete(job, player)) return { rows };
  const time = opponent.time - player.time;
  const fare = opponent.spent - player.spent;
  const rides = opponent.rides - player.rides;
  const scores = [time, fare, rides];
  const wins = scores.some(n => n > 0), losses = scores.some(n => n < 0);
  return { rows, time, fare, rides, outcome: wins ? losses ? 'split' : 'win' : losses ? 'loss' : 'tie' };
}

import { cities, stages, entry, exit, allParts } from './fan-stages.js';
import { invitations, pairOptions, comparePair } from './fan-pair.js';

const between = (n, low, high) => Number.isInteger(n) && low <= n && n <= high;
const show = n => n === null || between(n, 0, stages.length - 1);
export function invitationError(job) {
  if (!job || !Array.isArray(job.homes) || job.homes.length !== 2 ||
      !job.homes.every(c => cities.includes(c)) || job.homes[0] === job.homes[1]) return 'homes';
  if (!between(job.start, 0, 1439) || !between(job.end, job.start + 1, 1439)) return 'clock';
  if (!between(job.budget, 0, 500000)) return 'budget';
  if (!between(job.wait, 0, 360) || !between(job.delay, 0, 180)) return 'limits';
  if (!between(job.parts, 1, allParts) || !(job.parts & 1)) return 'instruments';
  if (!show(job.first) || !show(job.second)) return 'show';
  const a = stages[job.first], b = stages[job.second];
  if (a && b && (a.venue === b.venue || a.end + exit > b.start - entry)) return 'order';
  return null;
}

export function draft(source = invitations[0]) {
  const { homes, start, end, budget, wait, delay, parts, first = null, second = null } = source;
  return { homes: homes.slice(), start, end, budget, wait, delay, parts, first, second };
}

// This identity includes the sample and all constraints. Reordering the
// built-in missions cannot change the meaning of a custom invitation.
export function inviteCode(db, job) {
  if (invitationError(job)) return null;
  return 'MEET1' + JSON.stringify([db.sample, db.hash, job.homes, job.start, job.end,
    job.budget, job.wait, job.delay, job.parts, job.first, job.second]);
}
export function customJob(db, code) {
  if (typeof code !== 'string' || code.length > 480 || !code.startsWith('MEET1[')) return null;
  let fields;
  try { fields = JSON.parse(code.slice(5)); } catch { return null; }
  if (!Array.isArray(fields) || fields.length !== 11) return null;
  const [, , homes, start, end, budget, wait, delay, parts, first, second] = fields;
  const job = { homes, start, end, budget, wait, delay, parts, first, second };
  return inviteCode(db, job) === code ? job : null;
}
export function mission(db, id) {
  return Number.isInteger(id) ? invitations[id] || null : customJob(db, id);
}
export function readInvite(db, map, input) {
  if (typeof input !== 'string' || input.length > 480) return null;
  const job = customJob(db, input.trim());
  if (!job) return null;
  const options = pairOptions(map, job);
  return options.length ? { job, options } : null;
}

function cheapest(options) {
  return options.map(option => option.best.cost).sort((a, b) => comparePair(a, b, 'cost'))[0];
}

// Determine the smallest feasible change to a single numeric condition.
// Each invocation keeps homes, both show choices and all other limits.
function relax(map, job, key, limit) {
  const direction = Math.sign(limit - job[key]);
  if (!direction) return null;
  let left = 1, right = Math.abs(limit - job[key]), answer = null;
  while (left <= right) {
    const step = answer ? Math.floor((left + right) / 2) : right;
    const alternative = { ...job, [key]: job[key] + direction * step };
    const options = pairOptions(map, alternative);
    if (!options.length) {
      if (!answer) return null;
      left = step + 1;
    } else {
      answer = { key, job: alternative, plan: cheapest(options) };
      right = step - 1;
    }
  }
  return answer;
}
export function inviteSearch(map, job) {
  const error = invitationError(job);
  if (error) return { error, alternatives: [], options: [] };
  const options = pairOptions(map, job);
  if (options.length) return { options, alternatives: [], best: cheapest(options) };
  const alternatives = [];
  function offer(key, patch) {
    const next = { ...job, ...patch };
    const plan = cheapest(pairOptions(map, next));
    if (plan) alternatives.push({ key, job: next, plan });
  }
  // A relaxed budget reveals the exact floor in one pass.
  const floor = cheapest(pairOptions(map, { ...job, budget: 500000 }));
  if (floor) alternatives.push({ key: 'budget', job: { ...job, budget: floor.cost }, plan: floor });
  for (const [key, limit] of [['delay', 0], ['wait', 360], ['start', 0], ['end', 1439]]) {
    const result = relax(map, job, key, limit);
    if (result) alternatives.push(result);
  }
  if (job.first !== null) offer('first', { first: null });
  if (job.second !== null) offer('second', { second: null });
  if (job.parts !== 1) offer('parts', { parts: 1 });
  if (!alternatives.length) offer('reset', {
    start: 0, end: 1439, budget: 500000, wait: 360, delay: 0, parts: 1, first: null, second: null,
  });
  return { options, alternatives, error: 'unreachable' };
}

export function invitationBook(limit = 8) {
  const items = [];
  function keep(code) {
    const index = items.indexOf(code);
    if (index >= 0) items.splice(index, 1);
    items.unshift(code);
    if (items.length > limit) return items.pop();
    return null;
  }
  return { keep, list: () => items.slice() };
}

import { meetPlans } from './city-meet.js';
import { replayDay } from './city-calendar.js';
import { fits } from './city-contracts.js';
import { invitationRound, invitationLoops, bestInvitation } from './city-invitations.js';

export const objectives = ['guests', 'end', 'walk', 'used'];

// Both stages count towards the distance and fares. A later meetup can
// be preferable if it frees a ticket or introduces another contact.
export function outingRank(a, b, goal) {
  const main = goal === 'guests' ? b.guests - a.guests : a[goal] - b[goal];
  return main || b.guests - a.guests || a.end - b.end || a.used - b.used || a.walk - b.walk ||
    a.gap - b.gap;
}

function roundFor(graph, pair, plan) {
  const states = pair.missions.map((mission, i) => replayDay(graph, mission, plan.paths[i]));
  return invitationRound(graph, pair, { states, score: plan.result, left: pair.budget - plan.result.used });
}

function signature(round) {
  const { start, budget, venue, known } = round;
  return [start.time, budget, venue.lat, venue.lon, ...[...known].sort((a, b) => a - b)].join('/');
}

// A departure depends on the precise set of contacts, not just how fast
// the teams met. Only share delivery searches for identical departures.
export async function planOuting(graph, pair, settings = {}) {
  const { goal = 'guests', minimum = 2, limits = {}, signal, pause } = settings;
  if (!objectives.includes(goal) || ![2, 3, 4].includes(minimum)) return null;
  signal?.throwIfAborted();
  const compare = (a, b) => {
    const eligible = Number(b.guests >= minimum) - Number(a.guests >= minimum);
    return eligible || outingRank(a, b, goal);
  };
  const cache = new Map();
  let best = null;
  let checked = 0;
  let feasible = 0;
  const plans = meetPlans(graph, pair);
  for (const meeting of plans) {
    if (!fits(meeting.result, limits)) continue;
    if (pause && ++checked % 8 === 0) {
      await pause();
      signal?.throwIfAborted();
    }
    const round = roundFor(graph, pair, meeting);
    const key = signature(round);
    if (!cache.has(key)) cache.set(key, bestInvitation(round, invitationLoops(round), [], compare));
    const delivery = cache.get(key);
    if (!delivery || delivery.score.guests < minimum) continue;
    feasible++;
    const score = {
      ...delivery.score, used: meeting.result.used + delivery.score.used,
      walk: meeting.result.walk + delivery.score.walk,
    };
    const order = best ? outingRank(score, best.score, goal) : -1;
    if (order < 0 || order === 0 && meeting.result.end < best.meeting.result.end) {
      best = { meeting, delivery, score };
    }
  }
  return best && { ...best, feasible };
}

// Find a prefix that works with either order of play. Never alter the
// player's trail during a preview, including when it ends at a dead end.
export function nextOutingStep(paths, events, preferred) {
  let keep = 0;
  const steps = [0, 0];
  for (const [side, key] of events) {
    if (paths[side][steps[side]] !== key) break;
    keep++;
    steps[side]++;
  }
  const side = steps[preferred] < paths[preferred].length ? preferred : 1 - preferred;
  const key = paths[side][steps[side]];
  return { rewind: events.length - keep, keep, side, key, complete: key === undefined && keep === events.length };
}

export async function outingPage(graph, rows, indices, offset, settings) {
  const { signal, pause, progress } = settings;
  const results = [];
  const end = Math.min(indices.length, offset + 8);
  for (let i = offset; i < end; i++) {
    signal?.throwIfAborted();
    const index = indices[i];
    const plan = await planOuting(graph, rows[index], settings);
    if (plan) results.push({ index, plan });
    progress?.(i - offset + 1, end - offset);
    if (pause) await pause();
  }
  signal?.throwIfAborted();
  return results;
}

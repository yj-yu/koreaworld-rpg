import { invitationRound } from './city-invitations.js';
import { invitationBook } from './city-invitation-book.js';
import { fits } from './city-contracts.js';
import { appointments, startDay, take, tickets } from './city-calendar.js';
import { joinMeeting, meetPlans, rankMeeting } from './city-meet.js';

export const priorities = ['time', 'together', 'walk'];

function options(graph, pair, states, side) {
  const own = states[side];
  const other = states[1 - side];
  const mission = pair.missions[side];
  if (own.at === pair.target || own.log.length > mission.length) return [];
  const spent = tickets * 2 - own.left - other.left;
  return appointments(graph, pair.day, mission.start, own).map(move => {
    let reason;
    if (move.late) reason = 'late';
    else if (move.ride && spent >= pair.budget) reason = 'fare';
    else if (move.to !== pair.target && (move.to === pair.missions[1 - side].start ||
        other.log.some(m => m.to === move.to))) reason = 'busy';
    else if (move.to === pair.target && other.at === pair.target && !joinMeeting(take(own, move), other)) {
      reason = 'closed';
    }
    return { move, reason };
  });
}

export function replayTeam(graph, pair, trail) {
  if (!Array.isArray(trail) || trail.length > pair.length + 2) return null;
  const states = [startDay(), startDay()];
  for (const event of trail) {
    if (!Array.isArray(event) || event.length !== 2) return null;
    const [side, key] = event;
    if (side !== 0 && side !== 1) return null;
    const choice = options(graph, pair, states, side).find(o => o.move.key === key);
    if (!choice || choice.reason) return null;
    states[side] = take(states[side], choice.move);
  }
  const score = states.every(s => s.at === pair.target) ? joinMeeting(...states) : null;
  return { states, score, left: pair.budget - 2 * tickets + states[0].left + states[1].left };
}

export function teamBook(graph, pair, saved) {
  let trail = [];
  let cursor = 0;
  const records = new Map();
  let contract;
  let invitations;
  function continuation() {
    return invitations?.book;
  }
  function sameDeparture() {
    return invitations && JSON.stringify(invitations.events) === JSON.stringify(trail.slice(0, cursor));
  }
  function openInvitations(replace = false) {
    if (sameDeparture()) return invitations.book;
    if (invitations && !replace) return null;
    const book = invitationBook(invitationRound(graph, pair, read()));
    if (!book?.optimum()) return null;
    invitations = { book, events: structuredClone(trail.slice(0, cursor)) };
    return book;
  }
  function restoreDeparture() {
    if (!invitations) return false;
    trail = structuredClone(invitations.events);
    return seek(trail.length);
  }
  const started = () => Boolean(trail.length || records.size);
  const satisfies = limits => Boolean(contract && fits(contract.score, limits)) ||
    [...records.values()].some(r => fits(r.score, limits));
  const read = () => replayTeam(graph, pair, trail.slice(0, cursor));
  function remember(events, score) {
    if (!score) return;
    for (const goal of priorities) {
      const previous = records.get(goal);
      if (!previous || rankMeeting(score, previous.score, goal) < 0) {
        records.set(goal, { events: events.slice(), score });
      }
    }
  }
  function move(side, key, limits) {
    const path = [...trail.slice(0, cursor), [side, key]];
    const state = replayTeam(graph, pair, path);
    if (!state) return false;
    trail = path;
    cursor++;
    remember(path, state.score);
    if (limits && state.score && fits(state.score, limits)) contract = { events: path, score: state.score };
    return true;
  }
  function seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > trail.length) return false;
    cursor = n;
    return true;
  }
  function recall(goal) {
    const record = goal === 'contract' ? contract : records.get(goal);
    if (!record) return false;
    trail = record.events.slice();
    return seek(trail.length);
  }
  function snapshot() {
    const state = read();
    const choices = [0, 1].map(i => options(graph, pair, state.states, i));
    return {
      ...state, choices, cursor, redo: trail.length - cursor,
      events: trail.slice(0, cursor).map(e => e.slice()),
      contract: contract && structuredClone(contract.score),
      records: [...records].map(([goal, r]) => ({ goal, ...structuredClone(r.score) })),
    };
  }

  // Prefer plans that preserve the longest prefix. Since the two clocks
  // are independent, match each party's decisions in its own order.
  function hint(goal = 'time', preferred = 0, limits = {}) {
    if (!priorities.includes(goal) || (preferred !== 0 && preferred !== 1) || read().score) return null;
    let best;
    for (const plan of meetPlans(graph, pair)) {
      if (!fits(plan.result, limits)) continue;
      const steps = [0, 0];
      let keep = 0;
      while (keep < cursor) {
        const [side, key] = trail[keep];
        if (plan.paths[side][steps[side]] !== key) break;
        steps[side]++;
        keep++;
      }
      if (best && (keep < best.keep || keep === best.keep && rankMeeting(plan.result, best.score, goal) >= 0)) continue;
      const side = steps[preferred] < plan.paths[preferred].length ? preferred : 1 - preferred;
      best = { keep, side, key: plan.paths[side][steps[side]], score: plan.result };
    }
    if (!best) return null;
    const { keep, side, key, score } = best;
    const state = replayTeam(graph, pair, trail.slice(0, keep));
    const choice = options(graph, pair, state.states, side).find(o => o.move.key === key);
    return { rewind: cursor - keep, side, move: choice.move, score };
  }

  function save() {
    if (!trail.length && !records.size) return null;
    const proofs = new Map();
    for (const r of records.values()) proofs.set(JSON.stringify(r.events), r.events);
    const payload = [trail, cursor, [...proofs.values()]];
    if (contract || invitations) payload.push(contract?.events ?? null);
    if (invitations) payload.push([invitations.events, invitations.book.save()]);
    return structuredClone(payload);
  }
  if (saved !== undefined) {
    if (!Array.isArray(saved) || ![3, 4, 5].includes(saved.length)) return null;
    const [events, position, proofs] = saved;
    const current = replayTeam(graph, pair, events);
    if (!current || !Array.isArray(proofs) || proofs.length > priorities.length ||
        !events.length && !proofs.length) return null;
    for (const proof of proofs) {
      const result = replayTeam(graph, pair, proof);
      if (!result?.score) return null;
      remember(structuredClone(proof), result.score);
    }
    if (saved.length === 4 || saved.length === 5 && saved[3] !== null) {
      const result = replayTeam(graph, pair, saved[3]);
      if (!result?.score) return null;
      contract = { events: structuredClone(saved[3]), score: result.score };
      remember(contract.events, result.score);
    }
    if (saved.length === 5) {
      if (!Array.isArray(saved[4]) || saved[4].length !== 2) return null;
      const [origin, progress] = saved[4];
      const departure = replayTeam(graph, pair, origin);
      if (!departure?.score) return null;
      const round = invitationRound(graph, pair, departure);
      const book = invitationBook(round, progress);
      if (!book) return null;
      invitations = { book, events: structuredClone(origin) };
      remember(invitations.events, departure.score);
    }
    trail = structuredClone(events);
    remember(trail, current.score);
    if (!seek(position)) return null;
  }
  return { started, satisfies, snapshot, move, seek, hint, recall, save,
    continuation, sameDeparture, openInvitations, restoreDeparture };
}

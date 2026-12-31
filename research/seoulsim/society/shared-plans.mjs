// NationSim estimates public encounters, not GPS tracks or verified conversations.
// Positions come only from live stop observations, never a district name or a
// planned destination. All times are absolute game hours, including after midnight.
import { hashStr } from '../../../public/npc/psyche.js';
import { citizen, hasRoom, relationship, validHour } from './shared-ties.mjs';
import { REVIEW_HOURS, comparingJobs, seeksAdvice } from './shared-work.mjs';

const CELL_M = 20; // minds_bridge.to_profile
const MAX_AGE = 10 / 60; // normal observation interval is 6 min 40 s
const BUCKET = 5; // 100 m
const NEIGHBORS = 8; // per bucket, plus bounded lookups of remembered companions
const WEEK = 7 * 24;

export const observationKeys = new Set(['stopX', 'stopZ', 'stopStart', 'stopEnd', 'stopKind', 'workSample', 'seenAt']);

// Only a /tick may establish a visit. Replace the entire observation on
// movement or missing fields, even if the ordinary profile is merged.
export function observeVisit(m, p, t) {
  if (!citizen.test(m.id) || !validHour(t) || t < m.observedAt || t < m.bondsAt) return;
  const previous = m.visit, seen = m.observedAt;
  m.observedAt = t;
  m.visit = null;
  if (!p || p.activity !== 'out' || !Number.isSafeInteger(p.nsim) ||
      m.id !== 'nsim:' + p.nsim + ':0' || p.seenAt !== t) return;
  const { stopStart: start, stopEnd: end, stopX: x, stopZ: z } = p;
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
      !Number.isFinite(start) || !Number.isFinite(end) ||
      !(start <= t && t < end && end - start <= 24)) return;
  // Preserve the greeting, time spent comparing jobs and any invitation
  // only across fresh observations of the exact same stop. None are saved.
  const leisure = p.stopKind === 'leisure';
  m.visit = previous && t - seen <= MAX_AGE && previous.x === x && previous.z === z &&
    previous.start === start && previous.end === end && previous.leisure === leisure
    ? previous : { x, z, start, end, leisure };
}

// Preserve the last visit lock separately from the history of exchanges.
// Never restore an active visit from a checkpoint.
export function readEncounter(id, value) {
  if (!citizen.test(id) || !Array.isArray(value)) return null;
  const [peer, at, until] = value;
  if (typeof peer !== 'string' || !citizen.test(peer) || id === peer ||
      !Number.isFinite(at) || !Number.isFinite(until) ||
      until <= at || until - at > 24) return null;
  return { peer, at, until };
}

export function stillHere(m, t) {
  const v = m.visit;
  return v && !(t < m.bondsAt) && !(m.circle?.at >= v.start) && !comparingJobs(m, t) &&
    m.observedAt <= t && t - m.observedAt <= MAX_AGE && t < v.end;
}

function available(m, t) {
  return stillHere(m, t) && hasRoom(m, t);
}

export function atStop(m, t) {
  return available(m, t) && (!m.encounter || (t >= m.encounter.until && m.visit.start >= m.encounter.at));
}

// Each side decides separately. A rushed or reserved citizen may only
// make time for a familiar face. These costs and preferences are estimates.
function choose(choices, a, b, distance, minutes, t, rank, memory, circleScore, introductions) {
  // Old checkpoints can vouch for the most recent acquaintance, never a friendship.
  const legacy = a.encounter?.peer === b.id && t - a.encounter.at <= WEEK &&
    a.ties[b.id] > 0 && b.ties[a.id] > 0;
  const recent = memory ? memory.friend ||
    (a.ties[b.id] > 0 && memory.tension < 0.35 && t - memory.last <= WEEK) : legacy;
  const interest = (a.psyche.traits.openness + a.psyche.traits.agreeableness) / 2;
  const greeting = recent ? 0.75 : 4 - 2 * interest;
  if (minutes < greeting) return;
  // A quick hello is still a contact but too short for a substantive exchange.
  const talk = minutes >= 2;
  // The first hello can reserve this pair. Let the question guide that
  // choice, while still requiring a full conversation to receive advice.
  const ask = memory?.friend && seeksAdvice(a, b, t);
  const offer = talk && circleScore ? circleScore(a, b, t) : 0;
  const circle = offer?.score ?? offer;
  // When both guests would talk, catching up with the introducer alone
  // has less novelty right after a chat. Keep at least the trusted share
  // of familiarity and restore it over the same week. Leave friendships,
  // shared routines and advice alone.
  const catchingUp = recent && memory && !memory.friend && !circle && !ask &&
    introductions.get(a)?.has(b.id);
  const familiar = !recent ? 0 : catchingUp ? 0.6 * Math.max(memory.trust, (t - memory.last) / WEEK) : 0.6;
  const score = 0.36 + 0.5 * interest + (a.psyche.lonely ? 0.15 : 0) +
    familiar + 0.25 * (memory?.trust || 0) - 0.5 * (memory?.tension || 0) +
    (ask ? 0.25 : 0) + (circle || 0) - distance / 100;
  if (score <= 0) return;
  const prev = choices.get(a.id);
  if (!prev || score > prev.score || (score === prev.score && rank > prev.rank)) {
    choices.set(a.id, { peer: b, score, rank, talk });
  }
  return offer?.via;
}

// Conservative upper bound between any two points in these cells.
export function separation(a, b) {
  const u = a.visit, v = b.visit;
  return CELL_M * Math.hypot(Math.abs(u.x - v.x) + 1, Math.abs(u.z - v.z) + 1);
}

const review = m => m?.visit.reviewAt ?? m?.workChoice?.check;

// A conversation needs one continuous gap, including both walks. Never
// infer fresh time from a clock tick alone. Reviews may overlap each other.
export function sharedMinutes(a, b, t, c) {
  const end = Math.min(t, a.observedAt, b.observedAt, c?.observedAt ?? t);
  let start = Math.max(a.visit.start, b.visit.start, c?.visit.start ?? -Infinity);
  if (end <= start) return 0;
  const x = review(a), y = review(b), z = review(c);
  const cutoff = start - REVIEW_HOURS;
  if (!(x > cutoff || y > cutoff || z > cutoff)) return 60 * (end - start);
  let longest = 0;
  for (const at of [x, y, z].sort((p, q) => p - q)) {
    if (at == null || at >= end) break;
    longest = Math.max(longest, at - start);
    start = Math.max(start, at + REVIEW_HOURS);
  }
  return 60 * Math.max(longest, end - start);
}

function compare(choices, a, b, t, circleScore, introductions, discover) {
  const continuing = a.visit.greeting || b.visit.greeting;
  if (continuing && (a.visit.greeting !== b.id || b.visit.greeting !== a.id)) return;
  const distance = separation(a, b);
  if (distance > 100) return;
  // 1.25 m/s, including time to walk back. Only elapsed shared time counts.
  const minutes = sharedMinutes(a, b, t) - 2 * distance / 75;
  if (minutes < (continuing ? 2 : 0.75)) return;
  const ab = relationship(a, b.id, t), ba = relationship(b, a.id, t);
  if (discover && (ab || ba)) return; // checked through the remembered links below
  const today = Math.floor(t / 24) * 24;
  if (ab?.avoiding || ba?.avoiding || ab?.last >= today || ba?.last >= today) return;
  if (!continuing && ((a.encounter?.peer === b.id && a.encounter.at >= today) ||
      (b.encounter?.peer === a.id && b.encounter.at >= today))) return;
  // Many people can share a building centroid. Break ties by day and dyad,
  // not by the smallest citizen ID or the order clients subscribed.
  const key = a.id < b.id ? a.id + '/' + b.id : b.id + '/' + a.id;
  const rank = hashStr(Math.floor(t / 24) + '/' + key);
  const one = choose(choices, a, b, distance, minutes, t, rank, ab, circleScore, introductions);
  const two = choose(choices, b, a, distance, minutes, t, rank, ba, circleScore, introductions);
  if (one && one === two) {
    for (const guest of [a, b]) {
      if (!introductions.has(guest)) introductions.set(guest, new Set());
      introductions.get(guest).add(one);
    }
  }
}

export function sharedPairs(citizens, t, limit, circleScore, dialogue = true) {
  if (!validHour(t) || limit <= 0) return [];
  const active = citizens.filter(m => (m.consideredAt == null || m.consideredAt < t) &&
    (m.visit?.greeting ? dialogue && m.observedAt > m.encounter.at && available(m, t) : atStop(m, t)))
    .sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(active.map(m => [m.id, m]));
  // Check new conversations first so a willing introduction is known
  // before scoring the host. The per-round sets contain only mutual hosts.
  const cells = new Map(), choices = new Map(), introductions = new Map();
  for (const a of active) {
    a.consideredAt = t;
    if (a.visit.greeting) continue;
    const x = Math.floor(a.visit.x / BUCKET), z = Math.floor(a.visit.z / BUCKET);
    for (let i = x - 1; i <= x + 1; i++) {
      for (let j = z - 1; j <= z + 1; j++) {
        const group = cells.get(i + ',' + j);
        if (group) for (const b of group) compare(choices, a, b, t, circleScore, introductions, true);
      }
    }
    const key = x + ',' + z;
    if (!cells.has(key)) cells.set(key, []);
    const group = cells.get(key);
    if (group.length === NEIGHBORS) group.shift();
    group.push(a);
  }
  for (const a of active) {
    const friend = byId.get(a.encounter?.peer);
    if (friend) compare(choices, a, friend, t, circleScore, introductions, false);
    if (a.visit.greeting) continue;
    if (a.bonds) for (const bond of a.bonds) {
      const peer = byId.get(bond.peer);
      if (peer && peer !== friend) compare(choices, a, peer, t, circleScore, introductions, false);
    }
  }

  const pairs = [];
  for (const a of active) {
    const b = choices.get(a.id)?.peer;
    if (!b || a.id >= b.id || choices.get(b.id)?.peer !== a) continue;
    const talk = choices.get(a.id).talk, continuing = !!a.visit.greeting;
    a.encounter = { peer: b.id, at: t, until: a.visit.end };
    b.encounter = { peer: a.id, at: t, until: b.visit.end };
    if (!talk && dialogue) {
      a.visit.greeting = b.id;
      b.visit.greeting = a.id;
    } else if (continuing) a.visit.greeting = b.visit.greeting = undefined;
    pairs.push([a, b, 'community', talk, continuing]);
    if (pairs.length >= limit) break;
  }
  return pairs;
}

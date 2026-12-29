// NationSim estimates public encounters, not GPS tracks or verified conversations.
// Positions come only from live stop observations, never a district name or a
// planned destination. All times are absolute game hours, including after midnight.
import { hashStr } from '../../../public/npc/psyche.js';

const CELL_M = 20; // minds_bridge.to_profile
const MAX_AGE = 10 / 60; // normal observation interval is 6 min 40 s
const BUCKET = 5; // 100 m
const NEIGHBORS = 8; // per bucket, plus direct lookup of the last companion
const citizen = /^nsim:(0|[1-9]\d{0,14}):0$/;

export const observationKeys = new Set(['stopX', 'stopZ', 'stopStart', 'stopEnd', 'seenAt']);

// Only a /tick may establish a visit. Replace the entire observation on
// movement or missing fields, even if the ordinary profile is merged.
export function observeVisit(m, p, t) {
  if (!citizen.test(m.id) || !Number.isFinite(t) || t < m.observedAt) return;
  m.observedAt = t;
  m.visit = null;
  if (!p || p.activity !== 'out' || !Number.isSafeInteger(p.nsim) ||
      m.id !== 'nsim:' + p.nsim + ':0' || p.seenAt !== t) return;
  const { stopStart: start, stopEnd: end, stopX: x, stopZ: z } = p;
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z) ||
      !Number.isFinite(start) || !Number.isFinite(end) ||
      !(start <= t && t < end && end - start <= 24)) return;
  m.visit = { x, z, start, end };
}

// The sole extra checkpoint is the last partner, decision time and end of
// this person's stop. Never restore an active visit from a checkpoint.
export function readEncounter(id, value) {
  if (!citizen.test(id) || !Array.isArray(value)) return null;
  const [peer, at, until] = value;
  if (typeof peer !== 'string' || !citizen.test(peer) || id === peer ||
      !Number.isFinite(at) || !Number.isFinite(until) ||
      until <= at || until - at > 24) return null;
  return { peer, at, until };
}

function available(m, t) {
  const v = m.visit;
  return v && (m.consideredAt == null || m.consideredAt < t) &&
    m.observedAt <= t && t - m.observedAt <= MAX_AGE && t < v.end &&
    (!m.encounter || (t >= m.encounter.until && v.start >= m.encounter.at));
}

// Each side decides separately. A rushed or reserved citizen may only
// make time for a familiar face. These costs and preferences are estimates.
function choose(choices, a, b, distance, minutes, t, rank) {
  const last = a.encounter;
  const tie = Math.min(a.ties[b.id] || 0, b.ties[a.id] || 0);
  const recent = tie > 0 && last?.peer === b.id && t - last.at <= 7 * 24;
  const interest = (a.psyche.traits.openness + a.psyche.traits.agreeableness) / 2;
  const greeting = recent ? 0.75 : 4 - 2 * interest;
  // 1.25 m/s, including time to walk back. Only elapsed shared time counts.
  if (minutes < greeting + 2 * distance / 75) return;
  const score = 0.36 + 0.5 * interest + (a.psyche.lonely ? 0.15 : 0) +
    (recent ? 0.6 : 0) + 0.25 * tie - distance / 100;
  if (score <= 0) return;
  const prev = choices.get(a.id);
  if (!prev || score > prev.score || (score === prev.score && rank > prev.rank)) {
    choices.set(a.id, { peer: b, score, rank });
  }
}

function compare(choices, a, b, t) {
  const u = a.visit, v = b.visit;
  // Conservative upper bound between any two points in these cells.
  const distance = CELL_M * Math.hypot(Math.abs(u.x - v.x) + 1, Math.abs(u.z - v.z) + 1);
  if (distance > 100) return;
  const minutes = 60 * (Math.min(a.observedAt, b.observedAt) - Math.max(u.start, v.start));
  // Many people can share a building centroid. Break ties by day and dyad,
  // not by the smallest citizen ID or the order clients subscribed.
  const key = a.id < b.id ? a.id + '/' + b.id : b.id + '/' + a.id;
  const rank = hashStr(Math.floor(t / 24) + '/' + key);
  choose(choices, a, b, distance, minutes, t, rank);
  choose(choices, b, a, distance, minutes, t, rank);
}

export function sharedPairs(citizens, t, limit) {
  const active = citizens.filter(m => available(m, t)).sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(active.map(m => [m.id, m]));
  const cells = new Map(), choices = new Map();
  for (const a of active) {
    a.consideredAt = t;
    const x = Math.floor(a.visit.x / BUCKET), z = Math.floor(a.visit.z / BUCKET);
    const friend = byId.get(a.encounter?.peer);
    if (friend) compare(choices, a, friend, t);
    for (let i = x - 1; i <= x + 1; i++) {
      for (let j = z - 1; j <= z + 1; j++) {
        const group = cells.get(i + ',' + j);
        if (group) for (const b of group) compare(choices, a, b, t);
      }
    }
    const key = x + ',' + z;
    if (!cells.has(key)) cells.set(key, []);
    const group = cells.get(key);
    if (group.length === NEIGHBORS) group.shift();
    group.push(a);
  }

  const pairs = [];
  for (const a of active) {
    const b = choices.get(a.id)?.peer;
    if (!b || a.id >= b.id || choices.get(b.id)?.peer !== a) continue;
    a.encounter = { peer: b.id, at: t, until: a.visit.end };
    b.encounter = { peer: a.id, at: t, until: b.visit.end };
    pairs.push([a, b, 'community']);
    if (pairs.length >= limit) break;
  }
  return pairs;
}

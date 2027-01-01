// Private NationSim encounter memory. The thresholds below are modelling
// assumptions. No client history, location, reported traits or dialogue is saved.
const DAY = 24;
const LIMIT = 8;
const CONFLICT = 0.6;
export const TRUST_STEP = 0.15;
export const validHour = t => Number.isFinite(t) && t >= 0 && t + 56 * DAY <= Number.MAX_SAFE_INTEGER;
const units = x => Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000;
const day = t => Math.floor(t / DAY);
export const citizen = /^nsim:(0|[1-9]\d{0,14}):0$/;

// A checkpoint row is [peer, game hour, distinct days, trust, tension].
// Keep at most eight rows, only for people with actual exchanges. Derived
// states such as a friendship or a cooling-off period are never checkpointed.
export function saveBonds(m) {
  return m.bonds?.length
    ? m.bonds.map(b => [b.peer, b.last, b.days, b.trust, b.tension])
    : undefined;
}

export function readBonds(id, rows) {
  if (typeof id !== 'string' || !citizen.test(id) ||
      !Array.isArray(rows) || !rows.length || rows.length > LIMIT) return;
  const bonds = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 5) return;
    const [peer, last, days, trust, tension] = row;
    if (typeof peer !== 'string' || !citizen.test(peer) || peer === id || bonds.some(b => b.peer === peer) ||
        !validHour(last) ||
        !Number.isInteger(days) || days < 1 || days > Math.min(day(last) + 1, 255) ||
        !Number.isFinite(trust) || trust !== units(trust) || trust > units(days * TRUST_STEP) ||
        !Number.isFinite(tension) || tension !== units(tension) || tension > units(days * 0.42)) return;
    bonds.push({ peer, last, days, trust, tension });
  }
  return bonds;
}

// Fade at lookup time. An acquaintance loses salience after one week, a
// friendship lasts for weeks, and unease recedes in days even without a visit.
function recall(b, t) {
  if (!b || t < b.last || !Number.isFinite(t)) return null;
  const elapsed = (t - b.last) / DAY;
  const grace = b.days >= 3 ? 28 : 7;
  const trust = units(b.trust * (1 - Math.max(0, elapsed - grace) / grace));
  const tension = units(b.tension - 0.08 * elapsed);
  if (!trust && !tension) return null;
  return {
    days: b.days, last: b.last, trust, tension,
    // Time alone ends avoidance. Friendship after a rupture requires a
    // subsequent exchange, so use the tension recorded at the last meeting.
    friend: b.days >= 3 && trust >= 0.4 && b.tension < CONFLICT,
    avoiding: tension >= CONFLICT,
  };
}

export function relationship(m, peerId, t) {
  return recall(m.bonds?.find(b => b.peer === peerId), t);
}

// Refresh the positive ties used by the existing psyche and contact models
// only when a mind is observed or receives a new day brief. Never rewind them.
export function refreshBonds(m, t) {
  if (!m.bonds || !validHour(t) || t < m.observedAt || t < m.encounter?.at || t < m.bondsAt) return false;
  m.bondsAt = t;
  const ties = m.ties ??= {};
  let changed = false;
  for (let i = m.bonds.length - 1; i >= 0; i--) {
    const b = m.bonds[i];
    if (t < b.last) continue;
    const state = recall(b, t);
    if (Object.hasOwn(ties, b.peer)) {
      // Waiting can open the door again. Only a new exchange restores support.
      if (state?.trust && !state.avoiding) ties[b.peer] = state.trust;
      else {
        delete ties[b.peer];
        changed = true;
      }
    }
    if (!state) m.bonds.splice(i, 1);
  }
  if (!m.bonds.length) delete m.bonds;
  return changed;
}

// Today's rows also prevent repeat credit, even after another encounter or
// a restart. Protect them from eviction by closing a full day to new matches.
export function hasRoom(m, t) {
  if (!m.bonds) return true;
  return !m.bonds.some(b => b.last > t) &&
    (m.bonds.length < LIMIT || m.bonds.some(b => day(b.last) < day(t)));
}

// The two participants may remember a conversation differently. Only broad
// unresolved disagreement during personal strain can build tension. A single
// conversation cannot cause avoidance. A calmer follow-up can resolve it.
export function rememberExchange(m, peer, t, opposedTopics = 0) {
  if (typeof m.id !== 'string' || !citizen.test(m.id) || typeof peer !== 'string' ||
      !citizen.test(peer) || m.id === peer || !validHour(t) ||
      t < m.observedAt || t < m.encounter?.at || t < m.bondsAt) return null;
  const prior = m.bonds?.find(b => b.peer === peer);
  const prev = recall(prior, t);
  if ((prior && day(prior.last) >= day(t)) || prev?.avoiding || !hasRoom(m, t)) return prev;
  const strained = opposedTopics >= 2 &&
    (m.psyche.stress && m.psyche.na >= 3 || m.psyche.na >= 5 || m.mood < -0.2);
  // Time can make another conversation possible. A fresh quarrel
  // cannot restore support while the previous rupture is remembered.
  const unresolved = strained && prev && prior.tension >= CONFLICT;
  const tension = Math.max(unresolved ? CONFLICT : 0, units((prev?.tension ?? 0) + (strained ? 0.42 : -0.35)));
  const trust = units((prev?.trust ?? 0) + (tension >= CONFLICT ? -0.08 : TRUST_STEP));
  const days = Math.min(255, (prev?.days ?? 0) + 1);
  const next = { peer, last: t, days, trust, tension };
  const bonds = m.bonds ??= [];
  if (prior) Object.assign(prior, next);
  else {
    if (bonds.length === LIMIT) {
      // Prefer established or recently strained relationships to fleeting ones.
      let index = -1, lowest = Infinity;
      for (let i = 0; i < bonds.length; i++) {
        const b = bonds[i];
        if (day(b.last) >= day(t)) continue;
        const weight = b.last + DAY * (28 * b.trust + 7 * b.tension);
        if (weight < lowest) { index = i; lowest = weight; }
      }
      if (m.ties) delete m.ties[bonds[index].peer];
      bonds.splice(index, 1);
    }
    bonds.push(next);
  }
  return recall(next, t);
}

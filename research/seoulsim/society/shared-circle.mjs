// Small, overlapping neighbourhood circles. A common acquaintance can
// introduce two people, but only their own decisions can close the triangle.
// No membership register or saved venue. Keep just the last shared break.
import { citizen, relationship, validHour } from './shared-ties.mjs';
import { MAX_AGE, atStop, separation, sharedMinutes, stillHere } from './shared-plans.mjs';

const KEEP = 14 * 24;
const BREAK = 5 / 60;
const RECALL = Object.freeze({ score: 0.10, sameBreak: true });

export function readCircle(id, row) {
  if (typeof id !== 'string' || !citizen.test(id) || !Array.isArray(row) || row.length !== 3) return;
  const [one, two, at] = row;
  if (typeof one !== 'string' || typeof two !== 'string' || !citizen.test(one) || !citizen.test(two) ||
      one === two || id === one || id === two || !validHour(at)) return;
  return { one, two, at };
}

function knows(m, id, t) {
  if (!m.ties[id]) return false;
  const r = relationship(m, id, t);
  return r && r.trust > 0 && r.tension < 0.35;
}

// The break has its own date. A brief introduction might already be
// thirteen days old when all three first make time to sit together.
export function attendedCircle(m, t) {
  const c = m.circle;
  return !!c && c.at <= t && t - c.at < KEEP;
}

// Recognising a face is not consent to another break. Only current,
// unstrained support on both links can influence a renewed invitation.
export function remembersCircle(m, t) {
  return attendedCircle(m, t) && knows(m, m.circle.one, t) && knows(m, m.circle.two, t);
}

function includes(m, peer) {
  return m.circle?.one === peer || m.circle?.two === peer;
}

// Count only public time that had already elapsed when the break began.
// A later observation elsewhere cannot retroactively put someone there.
function minutesLeft(a, b, c, at) {
  const far = Math.max(separation(a, b), separation(a, c), separation(b, c));
  return far > 100 ? Infinity : 4 + 2 * far / 75 - sharedMinutes(a, b, at, c);
}

// Only a return on a different day can lead to a break for three.
// A first introduction can still influence the pair's own decision.
function metAgain(a, b, c, t) {
  return relationship(a, b.id, t)?.days >= 2 ||
    relationship(a, c.id, t)?.days >= 2 || relationship(b, c.id, t)?.days >= 2;
}

// A token belongs to the two original visits. A new stop at the very
// same coordinates, even within this round, cannot hold a guest's place.
function waiting(hot, invitation, t) {
  // A fresh sighting extends a visit, never the original invitation.
  if (!invitation || t - invitation.at > MAX_AGE) return false;
  const a = hot.get(invitation.one), b = hot.get(invitation.two);
  return a?.visit?.chat === invitation.chat && b?.visit?.chat === invitation.chat &&
    stillHere(a, t) && stillHere(b, t);
}

// Attendance is weaker than trust. A forgotten conversation adds zero
// weight. Any remaining record must still pass the usual support test.
function receptive(m, peer, t) {
  return knows(m, peer, t) || (!m.ties[peer] && !relationship(m, peer, t));
}

function willing(a, b, c, t, wait = 0, accepts = knows) {
  // Subtracting absolute hours can put an exact five-minute slot just
  // below the boundary. Allow 0.36 microseconds at both decisions.
  const needed = BREAK + Math.max(0, wait) / 60;
  if (!atStop(c, t) || c.mood < -0.2 || Math.min(a.visit.end, b.visit.end, c.visit.end) - t < needed - 1e-10 ||
      !accepts(c, a.id, t) || !accepts(c, b.id, t) || !accepts(a, c.id, t) || !accepts(b, c.id, t)) return 0;
  // Do not give today's first contacts two different roles.
  const ac = relationship(a, c.id, t), bc = relationship(b, c.id, t);
  if (Math.max(ac?.last ?? -1, bc?.last ?? -1) >= Math.floor(t / 24) * 24) return 0;
  const interest = (c.psyche.traits.openness + c.psyche.traits.agreeableness) / 2;
  return Math.min(ac?.trust ?? 0, bc?.trust ?? 0) + interest + (c.psyche.lonely ? 0.1 : 0);
}

// At most eight common-neighbour probes. Prefer someone who can join
// now. Only a completed conversation can leave an invitation for later.
function host(hot, a, b, t, canWait = false) {
  if (!a.bonds || !b.bonds || a.mood < -0.2 || b.mood < -0.2) return;
  let best, weight = -1, ready = false;
  for (const edge of a.bonds) {
    if (edge.peer === b.id || !b.ties[edge.peer]) continue;
    const c = hot.get(edge.peer);
    if (!c?.visit) continue;
    const wait = minutesLeft(a, b, c, t);
    if (!Number.isFinite(wait)) continue;
    if (wait > 0 && (!canWait || ready || waiting(hot, c.visit.invitation, t))) continue;
    const score = willing(a, b, c, t, wait);
    if (score < 0.55 || (canWait && !metAgain(a, b, c, t))) continue;
    if ((wait <= 0 && !ready) || score > weight || (score === weight && c.id < best.id)) {
      best = c;
      weight = score;
      ready = wait <= 0;
    }
  }
  return best;
}

export function circleScore(hot, a, b, t, includeHost = false) {
  if (!a.bonds || !b.bonds) return 0;
  if (includes(a, b.id) && includes(b, a.id) && remembersCircle(a, t) && remembersCircle(b, t)) {
    return includeHost && a.circle.at === b.circle.at ? RECALL : RECALL.score;
  }
  // Even one witness can recognise someone from the last gathering.
  // Do not award a first introduction when an older direct tie fades.
  if (a.ties[b.id] || b.ties[a.id] || (includes(a, b.id) && attendedCircle(a, t)) ||
      (includes(b, a.id) && attendedCircle(b, t))) return 0;
  const c = host(hot, a, b, t);
  if (!c) return 0;
  // A rupture can remove both support ties. Let them reconnect on their
  // own terms while either still remembers the other.
  if (relationship(a, b.id, t) || relationship(b, a.id, t)) return 0;
  return includeHost ? { score: 0.24, via: c.id } : 0.24;
}

// After a voluntary conversation, check one remembered companion only
// if all three still remember that exact break. No new introduction,
// invitation on another day, or trust for the person who just joined.
function familiarGuest(hot, a, b, t) {
  const g = a.circle;
  if (!g || g.at !== b.circle?.at || !attendedCircle(a, t) || g.at >= Math.floor(t / 24) * 24 ||
      !includes(a, b.id) || a.mood < -.2 || b.mood < -.2) return;
  const c = hot.get(g.one === b.id ? g.two : g.one);
  if (!c?.visit || c.circle?.at !== g.at || !includes(b, a.id) || !includes(b, c.id) ||
      !includes(c, a.id) || !includes(c, b.id) || waiting(hot, c.visit.invitation, t)) return;
  const wait = minutesLeft(a, b, c, t);
  if (metAgain(a, b, c, t) && willing(a, b, c, t, wait, receptive) >= .55) return c;
}

export function meetNeighbors(hot, a, b, t) {
  if (!knows(a, b.id, t) || !knows(b, a.id, t)) return;
  const mutual = host(hot, a, b, t, true);
  const c = mutual || familiarGuest(hot, a, b, t);
  if (!c) return;
  if (minutesLeft(a, b, c, t) > 0) {
    // A single, optional invitation. All three lose it on leaving.
    // The guest stays free to speak to someone else instead.
    const chat = a.visit.chat = b.visit.chat = {};
    c.visit.invitation = { one: a.id, two: b.id, chat, at: t };
    if (!mutual) c.visit.invitation.breakAt = a.circle.at;
    return;
  }
  return gather(a, b, c, t, !mutual);
}

export function joinLater(hot, c, t) {
  const q = c.visit?.invitation;
  if (!q || t <= q.at) return;
  if (!waiting(hot, q, t) || !atStop(c, t)) {
    c.visit.invitation = null;
    return;
  }
  const a = hot.get(q.one), b = hot.get(q.two);
  if (Math.min(a.observedAt, b.observedAt, c.observedAt) <= q.at || minutesLeft(a, b, c, t) > 0) return;
  c.visit.invitation = null;
  if (!knows(a, b.id, t) || !knows(b, a.id, t)) return;
  if (q.breakAt != null) {
    // The remembered guest may move on, decline or remember a different group.
    if (a.circle?.at === q.breakAt && familiarGuest(hot, a, b, t) === c) return gather(a, b, c, t, true);
    return;
  }
  if (a.mood < -0.2 || b.mood < -0.2 || willing(a, b, c, t) < 0.55) return;
  return gather(a, b, c, t);
}

function recallsGroup(m, a, b, t) {
  return includes(m, a.id) && includes(m, b.id) && remembersCircle(m, t);
}

function gather(a, b, c, t, recognized = false) {
  // At least one dyad has come back on a different day and all three
  // have actually spoken in pairs. No additional trust or mood points.
  if (!metAgain(a, b, c, t)) return;
  // Any one neighbour can remember all three. The other two may have a
  // more recent group in their single memory slot.
  const reunion = recognized || recallsGroup(c, a, b, t) || recallsGroup(a, b, c, t) || recallsGroup(b, c, a, t);
  // Only a live break can use this distinction. Keep the saved triple unchanged.
  a.circle = { one: b.id, two: c.id, at: t, reunion };
  b.circle = { one: a.id, two: c.id, at: t, reunion };
  c.circle = { one: a.id, two: b.id, at: t, reunion };
  return reunion ? 'reunion' : 'gathering';
}

function present(m, at, t) {
  const v = m?.visit;
  return !!v && m.circle?.at === at && t < v.end && m.observedAt <= t &&
    t - m.observedAt <= MAX_AGE && receptive(m, m.circle.one, t) && receptive(m, m.circle.two, t);
}

function spokeHere(a, b, at) {
  // With a waiting guest the conversation predates the shared break.
  // Both records have to place it on these visits, within the invitation.
  const last = a.bonds?.find(r => r.peer === b.id)?.last;
  return last >= Math.max(a.visit.start, b.visit.start) && last <= at && at - last <= MAX_AGE &&
    b.bonds?.some(r => r.peer === a.id && r.last === last);
}

// The reunion cue is ephemeral. A restored break needs three matching
// visits. If a guest's chats have faded, the other two must still recall
// their opening conversation. No remembered seat keeps a departed guest here.
export function sharingBreak(m, t, hot) {
  const group = m.circle;
  if (!group || t < group.at || t >= group.at + BREAK || !present(m, group.at, t)) return false;
  const a = hot?.get(group.one), b = hot?.get(group.two);
  return present(a, group.at, t) && present(b, group.at, t) &&
    includes(a, m.id) && includes(a, b.id) && includes(b, m.id) && includes(b, a.id) &&
    (spokeHere(a, b, group.at) || spokeHere(m, a, group.at) || spokeHere(m, b, group.at) ||
      (remembersCircle(m, t) && remembersCircle(a, t) && remembersCircle(b, t))) &&
    minutesLeft(m, a, b, group.at) <= 0;
}

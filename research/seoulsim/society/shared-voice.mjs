// No names, peer IDs, scores, job samples or meeting places leave the service.
import { relationship } from './shared-ties.mjs';
import { attendedCircle, remembersCircle, sharingBreak } from './shared-circle.mjs';
import { activeWorkChoice, comparingJobs, preference } from './shared-work.mjs';

export function socialFacts(m, t, hot) {
  const circle = attendedCircle(m, t) && m.circle;
  if (!m.bonds?.length && !circle) return;
  const facts = {};
  const today = circle && Math.floor(t / 24) * 24;
  let caughtUp = false;
  for (const bond of m.bonds || []) {
    const status = relationship(m, bond.peer, t);
    if (status?.friend) facts.companion = true;
    if (status?.avoiding) facts.apart = true;
    // Only a completed, mutual conversation advances last. A greeting
    // can also set encounter.at, and a break may follow a talk that day.
    if (circle && circle.at < today && status?.last >= today &&
        (bond.peer === circle.one || bond.peer === circle.two)) caughtUp = true;
  }
  const job = activeWorkChoice(m, t);
  if (job) {
    facts.career = { field: job.field, stage: job.stage, reason: job.reason, estimated: true };
    if (comparingJobs(m, t)) facts.career.focus = 'compare';
    const choice = preference(m, t);
    if (choice) facts.career.preference = choice;
  }
  if (circle) {
    const live = sharingBreak(m, t, hot);
    facts.circle = live ? 'together' : 'known';
    // Returning from the cold cache loses the live cue. sharingBreak has
    // already verified both witnesses, the time, and their matching visits.
    if (live && (circle.reunion || hot.get(circle.one).circle.reunion || hot.get(circle.two).circle.reunion)) {
      facts.circleEvent = 'reunion';
    } else if (!live && caughtUp && remembersCircle(m, t)) facts.circleEvent = 'catchup';
  }
  return facts;
}

// Derive these at read time. Caching by hour would make a five-minute
// conversation appear to continue after someone leaves.
export function presentMoment(facts) {
  if (facts?.circle === 'together') return '셋이 이렇게 쉬는 것도 좋네.';
  if (facts?.career?.focus === 'compare') {
    const c = facts.career;
    const reason = { pay: '월급', fit: '적성', commute: '출퇴근 시간' }[c.reason];
    return `${c.field}직 쪽은 ${reason} 면에서 어떨까?`;
  }
}

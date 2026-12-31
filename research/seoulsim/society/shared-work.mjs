// A trusted worker can explain a line of work. This estimate can change the
// next person to ask and the focus of a search. It grants no opening, licence,
// income or change of address. All observations stay on the mind server.
import { readFileSync } from 'node:fs';
import { sampleKoPersona } from '../../../public/npc/ko-personas.js';
import { OCC_MEAN } from '../../../public/lib/kr-wage.js';
import { citizen, relationship } from './shared-ties.mjs';

const DAY = 24;
export const REVIEW_HOURS = 8 / 60;
const duration = { ask: 7 * DAY, seek: 28 * DAY };
// Only broad fields with entry-level work. We have no credentials or training
// history to justify switching to a specialist, manager or equipment role.
const entry = new Set(['사무', '서비스', '판매', '단순노무']);
const validTime = t => Number.isFinite(t) && t >= 0 && t + 28 * DAY <= Number.MAX_SAFE_INTEGER;
const cell = n => Number.isInteger(n) && Math.abs(n) <= 2000;
let tables;

function fieldOf(s, age) {
  if (typeof s.ksco === 'string' && Object.hasOwn(OCC_MEAN, s.ksco)) return s.ksco;
  // Never silently replace a server card with a different simulated job.
  if (s.serverCard || s.ksco != null || !Number.isInteger(s.seed) ||
      s.seed < 0 || s.seed > 0xffffffff || typeof s.sido !== 'string' || !s.sido) return;
  // Same seed, sex bit and province table as npc-sim.nsPerson for replica 0.
  tables ??= JSON.parse(readFileSync(new URL('../../../public/data/npc/ko-personas-tables.json', import.meta.url)));
  return sampleKoPersona(tables, { sido: s.sido, age, sex: (s.seed >>> 9) & 1, seed: s.seed, employed: true }).ksco;
}

export function activeWorkChoice(m, t) {
  const c = m.workChoice;
  return c && c.at <= t && t < c.until && relationship(m, c.peer, t)?.friend ? c : null;
}

// Income and travel are noisy proxies. A cautious worker wants a larger
// margin before pursuing a different field. A second opinion can reduce
// that uncertainty. This is an intention, never a job offer or higher pay.
export function preference(m, t) {
  const c = activeWorkChoice(m, t);
  if (c?.check == null || t < c.check + REVIEW_HOURS) return;
  const margin = 20 + (c.review === 'done' ? 50 : 100) * (1 - m.psyche.traits.openness);
  return c.value >= margin ? 'pursue' : 'stay';
}

// Choice of whom to approach uses only remembered information. In particular
// it cannot inspect the jobs of strangers at this stop.
export function seeksAdvice(m, peer, t) {
  const c = m.workChoice;
  if (!c || t < c.at || t >= c.until) return false;
  if (c.stage === 'ask') return c.peer === peer.id;
  if (c.review !== peer.id || !activeWorkChoice(m, t) || preference(m, t) === 'stay') return false;
  const prior = relationship(m, peer.id, t);
  return !!(prior?.friend && prior.last > c.at && Math.floor(prior.last / DAY) < Math.floor(t / DAY) &&
    relationship(peer, m.id, t)?.friend);
}

// Comparing a friend's suggestion uses free time, once per search. It must
// not take over a meal, a conversation or a journey. A tired or lonely
// resident can prefer a break even if the opportunity looks attractive.
function spendFreeTime(m, t) {
  const c = m.workChoice, v = m.visit;
  if (!v.leisure || !c || c.check != null ||
      Math.floor(t / DAY) <= Math.floor(c.at / DAY) || t + REVIEW_HOURS > Math.min(v.end, c.until) ||
      t - v.start < 1 / 60 || m.encounter?.until > t || m.circle?.at >= v.start ||
      m.mood < -0.2 || !m.psyche || !activeWorkChoice(m, t)) return;
  const drive = c.value / 250 + 0.5 * m.psyche.traits.conscientiousness;
  const rest = 0.15 + (m.psyche.stress ? 0.22 : 0) + (m.psyche.lonely ? 0.35 : 0);
  // A promising lead and enough initiative can make someone research it
  // on their own. Others prefer to ask again in person before committing.
  const hesitation = c.stage === 'ask' ? 0.2 + 0.5 * (1 - m.psyche.traits.openness) : 0;
  if (drive <= rest + hesitation) return;
  c.stage = 'seek';
  c.until = c.at + duration.seek;
  c.check = t;
}

export function comparingJobs(m, t) {
  const c = m.workChoice, v = m.visit;
  return !!(v?.leisure && c?.check >= v.start && c.check <= t && t < c.check + REVIEW_HOURS &&
    t < v.end && m.observedAt <= t && t - m.observedAt <= 10 / 60 && activeWorkChoice(m, t));
}

// Called only on a private /tick with the original profile. Do not use m.p,
// which also accepts chat updates. Grid cells are 1 km across and never saved.
export function observeWork(m, p, t) {
  if (!citizen.test(m.id) || !validTime(t) || m.observedAt !== t) return;
  m.workSample = null;
  if (!p || p.seenAt !== t || !Number.isSafeInteger(p.nsim) || m.id !== 'nsim:' + p.nsim + ':0') return;
  const employee = p.job === '회사원';
  const adult = Number.isInteger(p.age) && p.age >= 20 && p.age <= 100;
  // The bridge sends no work sample for retirees. A missing sample alone
  // says nothing about retirement. Keep this fact local to the current visit.
  if (m.visit) m.visit.retired = adult && p.job === '은퇴';
  if (m.workChoice && t >= m.workChoice.at && (!employee || !adult || !activeWorkChoice(m, t))) m.workChoice = null;
  // A new observation can disprove the assumed uninterrupted break.
  const c = m.workChoice;
  if (c?.check != null && t >= c.check && t < c.check + REVIEW_HOURS &&
      (!m.visit?.leisure || m.visit.start > c.check || m.visit.end < c.check + REVIEW_HOURS)) delete c.check;
  if (!adult || (!employee && p.job !== '자영업') || (!m.visit && !m.workChoice)) return;
  const s = p.workSample;
  if (!s || !cell(s.homeX) || !cell(s.homeZ) || !cell(s.workX) || !cell(s.workZ)) return;
  const field = fieldOf(s, p.age);
  if (!field) return;
  if (m.workChoice?.field === field && t >= m.workChoice.at) m.workChoice = null;
  if (!m.visit) return;
  m.workSample = { employee, field, homeX: s.homeX, homeZ: s.homeZ, workX: s.workX, workZ: s.workZ };
  if (m.workChoice) spendFreeTime(m, t);
}

export function packWorkChoice(m) {
  const c = m.workChoice;
  if (!c) return;
  const row = [c.peer, c.field, c.at, c.stage, c.reason, c.value];
  if (c.check != null) row.push(c.review ?? null, c.check);
  else if (c.review) row.push(c.review);
  return row;
}

export function readWorkChoice(id, row) {
  if (typeof id !== 'string' || !citizen.test(id) || !Array.isArray(row) || ![6, 7, 8].includes(row.length)) return;
  const [peer, field, at, stage, reason, value, review, check] = row;
  if (typeof peer !== 'string' || !citizen.test(peer) || peer === id || !entry.has(field) ||
      !validTime(at) || (stage !== 'ask' && stage !== 'seek') ||
      !['pay', 'commute', 'fit'].includes(reason) ||
      !Number.isInteger(value) || value < 1 || value > 390) return;
  if (row.length === 8 && (!validTime(check) || stage !== 'seek' ||
      Math.floor(check / DAY) <= Math.floor(at / DAY) || check + REVIEW_HOURS > at + duration.seek)) return;
  if ((row.length === 7 || row.length === 8 && review !== null) &&
      (stage !== 'seek' || typeof review !== 'string' || review === id ||
      review === peer || (review !== 'done' && !citizen.test(review)))) return;
  return { peer, field, at, until: at + duration[stage], stage, reason, value, estimated: true,
    ...(review && { review }), ...(check != null && { check }) };
}

function compare(m, peer, advice) {
  const own = m.workSample, lead = peer.workSample;
  if (!own.employee || !entry.has(lead.field) || lead.field === own.field) return;

  // Compare to staying put. Broad wage priors from kr-wage, never a peer's
  // pay. Straight-line cell distances are a proxy for travel time. All
  // weights and cutoffs below are model assumptions, not measurements.
  const km = s => Math.hypot(own.homeX - s.workX, own.homeZ - s.workZ);
  const here = km(own), there = km(lead);
  const pay = Math.min(0.20, OCC_MEAN[lead.field] / OCC_MEAN[own.field] - 1);
  if (pay < -0.15 || there > 30 || there > here + 10) return;
  const commute = Math.min(0.15, 0.015 * (here - there));
  const learning = 0.08 + 0.13 * (1 - m.psyche.traits.openness);
  const value = Math.round(1000 * (pay + commute + advice - learning));
  if (value <= 0) return;
  const reason = advice > Math.max(pay, commute) ? 'fit' : pay >= commute ? 'pay' : 'commute';
  return { value, reason, field: lead.field };
}

function consider(m, peer, t, advice) {
  if (t <= m.workChoice?.at) return;
  const prev = activeWorkChoice(m, t);
  // A conversation can replace this lead before the same round considers
  // a group break. That cannot free time already spent on this visit.
  if (prev?.check >= m.visit?.start) m.visit.reviewAt = prev.check;
  if (prev?.stage === 'seek' && prev.peer !== peer.id) {
    const sameField = peer.workSample?.field === prev.field;
    if (sameField && preference(m, t) === 'stay') return;
    // A different friend in the field can offer one second opinion. Their
    // commute or change of job cannot invalidate the original opportunity.
    if (prev.review === peer.id) {
      if (advice > 0 && sameField) prev.review = 'done';
      else if (advice <= 0 || peer.workSample || peer.visit?.retired) delete prev.review;
      return;
    }
    if (sameField) {
      // The eight direct memories can evict a prospective adviser while
      // this search is still open. Replace only a forgotten, pending name.
      if (advice > 0 && prev.review !== 'done' &&
          (!prev.review || !relationship(m, prev.review, t))) prev.review = peer.id;
      return;
    }
  }
  // A first question needs a current worker. Once the search has
  // started, the source's retirement does not undo the advice given.
  if (prev?.stage === 'ask' && prev.peer === peer.id && peer.visit?.retired) {
    m.workChoice = null;
    return;
  }
  if (advice <= 0) {
    if (m.workChoice?.peer === peer.id) m.workChoice = null;
    return;
  }
  if (!m.workSample || !peer.workSample) return;
  const lead = compare(m, peer, advice);
  if (!lead) {
    if (prev?.peer === peer.id) m.workChoice = null;
    return;
  }
  const fromSource = prev?.peer === peer.id;
  const follow = fromSource && prev.field === lead.field;
  if (follow && Math.floor(prev.at / DAY) === Math.floor(t / DAY)) return;
  if (follow && prev.stage === 'seek') {
    // Revise the estimate after a conversation. Keep the original deadline,
    // the break already spent comparing jobs and any second opinion.
    prev.value = lead.value;
    prev.reason = lead.reason;
    return;
  }
  // Switching advisers has a cost. If the same person changed fields,
  // their old suggestion no longer competes with their new one.
  if (!fromSource && prev && lead.value <= prev.value + (prev.stage === 'seek' ? 60 : 25)) return;
  const stage = follow ? 'seek' : 'ask';
  m.workChoice = { peer: peer.id, ...lead, at: t, until: t + duration[stage], stage, estimated: true };
}

// Run only after a real exchange. No scan for jobs among other residents.
export function considerWork(a, b, t) {
  if (!validTime(t) || a.encounter?.at !== t || b.encounter?.at !== t ||
      a.encounter.peer !== b.id || b.encounter.peer !== a.id || t < a.observedAt || t < b.observedAt) return;
  const ab = relationship(a, b.id, t), ba = relationship(b, a.id, t);
  if (ab?.last !== t || ba?.last !== t) return;
  const advice = ab.friend && ba.friend
    ? 0.12 * (Math.min(ab.trust, ba.trust) - Math.max(ab.tension, ba.tension)) : 0;
  consider(a, b, t, advice);
  consider(b, a, t, advice);
}

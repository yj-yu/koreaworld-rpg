#!/usr/bin/env node
// Hold stops and people fixed, vary only their history and working conditions.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { circleScore } from '../research/seoulsim/society/shared-circle.mjs';
import { atStop, observeVisit, sharedMinutes } from '../research/seoulsim/society/shared-plans.mjs';
import { relationship } from '../research/seoulsim/society/shared-ties.mjs';
import { TOPIC_IDS, runSocialRound } from '../research/seoulsim/society/social-loop.mjs';
import {
  activeWorkChoice, considerWork, observeWork, packWorkChoice, preference, readWorkChoice, seeksAdvice,
} from '../research/seoulsim/society/shared-work.mjs';

const worker = (i, ksco, workX = 4) => ({
  id: 'nsim:' + i + ':0',
  p: {
    age: 37, job: '회사원', nsim: i, inc: 340, activity: 'out', plan: '출근, 점심, 퇴근',
    workSample: { homeX: 0, homeZ: 0, workX, workZ: 0, ksco },
  },
  opinions: Object.fromEntries(TOPIC_IDS.map(k => [k, 0])),
});
function stop(m, t, minutes = 9) {
  const p = { stopX: 0, stopZ: 0, seenAt: t, stopStart: t - minutes / 60, stopEnd: t + 0.4, ...m.p };
  observeVisit(m, p, t);
  observeWork(m, p, t);
}
function meet(people, t, minutes) {
  for (const m of people) stop(m, t, minutes);
  return runSocialRound(people, { t, onEncounter: considerWork });
}
function becomeFriends(a, b) {
  for (const t of [12, 36, 60]) assert.equal(meet([a, b], t).pairs, 1);
  assert.ok(relationship(a, b.id, 60).friend);
}

const a = worker(0, '판매'), b = worker(1, '사무');
const original = structuredClone([a.p, b.p]);
for (const t of [12, 36]) {
  assert.equal(meet([a, b], t).pairs, 1);
  assert.equal(activeWorkChoice(a, t), null);
}
assert.equal(meet([a, b], 60).pairs, 1);
const first = activeWorkChoice(a, 60);
assert.equal(first.stage, 'ask');
assert.equal(first.field, '사무');
assert.equal(first.reason, 'pay');
assert.equal(first.estimated, true);
assert.equal(activeWorkChoice(b, 60), null, 'advice need not be reciprocal');
assert.equal(activeWorkChoice(a, 59), null);
assert.equal(activeWorkChoice(a, first.until), null);

// Waiting to ask a current worker is different from an ongoing search.
// Learn about a retirement only when the friend has time to tell us.
for (const retired of [false, true]) {
  const [person, source] = structuredClone([a, b]);
  delete source.p.workSample;
  source.p.age = 65;
  if (retired) source.p.job = '은퇴';
  stop(source, 82);
  assert.ok(seeksAdvice(person, source, 83));
  meet([person, source], 84, 2);
  assert.ok(seeksAdvice(person, source, 84), 'a greeting disclosed no change of job');
  meet([person, source], 108);
  assert.equal(person.encounter.at, 108);
  assert.ok(relationship(person, source.id, 109).friend);
  assert.equal(seeksAdvice(person, source, 132), !retired, 'stop waiting only after explicit retirement');
  assert.deepEqual(person.workChoice, retired ? null : first);
}

assert.equal(meet([b, a], 62).pairs, 0);
assert.equal(meet([b, a], 84, 2).pairs, 1); // less than two minutes after walking
assert.deepEqual(a.workChoice, first, 'a greeting did not become a consultation');

const row = packWorkChoice(a);
assert.deepEqual(readWorkChoice(a.id, JSON.parse(JSON.stringify(row))), first);
assert.doesNotMatch(JSON.stringify(row), /homeX|workX|출근|340|판매/);
for (const bad of [
  null, [], [...row, 1], row.with(0, a.id), row.with(0, 'nsim:1:1'), row.with(1, '관리자'),
  row.with(2, Infinity), row.with(3, 'hired'), row.with(4, 'salary'), row.with(5, -4),
]) assert.equal(readWorkChoice(a.id, bad), undefined);
a.workChoice = readWorkChoice(a.id, row);
meet([b, a], 108);
const choice = structuredClone(activeWorkChoice(a, 108));
{
  const [searcher, source] = structuredClone([a, b]);
  delete source.p.workSample;
  Object.assign(source.p, { age: 65, job: '은퇴' });
  meet([source, searcher], 132);
  assert.equal(searcher.encounter.at, 132);
  assert.deepEqual(searcher.workChoice, choice, 'an existing search can continue after retirement');
}
assert.equal(choice.stage, 'seek');
assert.equal(choice.peer, b.id);
assert.equal(activeWorkChoice(a, choice.until), null);
meet([a, b], 132);
assert.equal(a.workChoice.at, choice.at);
assert.equal(a.workChoice.until, choice.until, 'another chat cannot extend the deadline indefinitely');
assert.deepEqual([a.p, b.p], original, 'no changes to pay, current work or schedule');

// One side withdraws. The other side still feels close but loses the lead.
Object.assign(a.opinions, { tax: 1, jobs: 1 });
Object.assign(b.opinions, { tax: -1, jobs: -1 });
for (const t of [156, 180]) {
  a.psyche.na = 0;
  b.psyche.na = 5;
  meet([a, b], t);
}
assert.ok(relationship(a, b.id, 180).friend);
assert.ok(relationship(b, a.id, 180).avoiding);
assert.equal(activeWorkChoice(a, 180), null);

// A closer job with only a small expected pay difference can beat staying.
const local = worker(10, '기능원', 16), contact = worker(11, '사무', 1);
becomeFriends(local, contact);
assert.equal(local.workChoice.reason, 'commute');
{
  const [x, y] = structuredClone([local, contact]);
  x.psyche.traits.openness = 0.9;
  x.psyche.lonely = false;
  meet([x, y], 84);
  assert.equal(x.workChoice.reason, 'commute');
  y.p.workSample.workX = 13;
  meet([x, y], 108);
  assert.equal(x.workChoice.reason, 'fit', 'the commute is no longer the main advantage');
}
contact.p.workSample.workX = 40;
meet([local, contact], 84);
assert.equal(activeWorkChoice(local, 84), null, 'the new commute is too long');

// Refusals use the same encounters and never skip the friendship check.
for (const [field, patch = {}, lead = '사무', location = 2] of [
  ['판매', { age: 19 }], ['판매', { job: '학생' }], ['판매', { job: '자영업' }],
  ['판매', {}, '전문가'], ['판매', {}, '판매'], ['판매', {}, '사무', 15],
  ['사무', {}, '서비스'], ['판매', { workSample: null }],
]) {
  const m = worker(10, field);
  Object.assign(m.p, patch);
  becomeFriends(m, worker(11, lead, location));
  assert.equal(activeWorkChoice(m, 60), null);
}

// A second, independent route. The same first lead can wait, be rejected,
// or merit a real search. No fourth conversation or vacancy is implied.
function decide(openness, conscientiousness, interrupt = false) {
  const x = worker(31, '판매'), y = worker(32, '사무');
  becomeFriends(x, y);
  assert.equal(x.workChoice.stage, 'ask');
  // A marginal 7% modelled advantage, identical time and commute.
  x.workChoice.value = 70;
  Object.assign(x.psyche.traits, { openness, conscientiousness });
  x.mood = 0;
  x.psyche.stress = x.psyche.lonely = false;
  x.p.stopKind = 'leisure';
  stop(x, 90);
  assert.equal(preference(x, 90.1), undefined);
  if (interrupt) {
    x.p.activity = 'transit';
    stop(x, 90.1);
    assert.equal(x.workChoice.check, undefined);
  }
  return x;
}
const staying = decide(0.25, 1), looking = decide(0.8, 1), unsure = decide(0.25, 0);
assert.equal(staying.workChoice.check, 90);
assert.equal(preference(staying, 91), 'stay');
assert.equal(preference(looking, 91), 'pursue');
assert.equal(unsure.workChoice.stage, 'ask');
assert.equal(preference(unsure, 91), undefined);
assert.equal(preference(decide(0.8, 1, true), 91), undefined);
for (const x of [staying, looking, unsure]) {
  const restored = readWorkChoice(x.id, packWorkChoice(x));
  assert.deepEqual(restored, x.workChoice);
  assert.equal(x.p.job, '회사원');
  assert.equal(x.p.inc, 340);
}

// A second opinion can be pending longer than a worker remembers the
// person they meant to ask. Do not leave that search tied to an old ID.
{
  const person = worker(0, '판매'), source = worker(1, '사무'), former = worker(2, '사무');
  const colleague = worker(3, '사무');
  const lunch = (day, ...guests) => meet([person, ...guests], 24 * day + 12);
  for (const day of [0, 1, 2, 3]) lunch(day, source);
  for (const day of [4, 5, 6]) lunch(day, former);
  assert.equal(person.workChoice.review, former.id);
  lunch(10, source);
  const lead = structuredClone(person.workChoice);
  const [stillKnown, extra] = structuredClone([person, colleague]);
  for (const day of [11, 12, 13]) meet([stillKnown, extra], 24 * day + 12);
  assert.ok(relationship(stillKnown, extra.id, 13 * 24 + 12).friend);
  assert.deepEqual(stillKnown.workChoice, lead, 'keep a remembered adviser');
  for (let day = 15; day <= 20; day++) lunch(day, worker(day, '판매'));
  lunch(21, colleague); // Ninth contact displaces the older, weaker tie.
  assert.equal(relationship(person, former.id, 21 * 24 + 12), null);
  person.workChoice = readWorkChoice(person.id, packWorkChoice(person));
  lunch(22, colleague);
  assert.equal(seeksAdvice(person, colleague, 23 * 24 + 12), false);
  lunch(23, colleague);
  const next = 24 * 24 + 12;
  assert.equal(seeksAdvice(person, colleague, next), true, 'remember the new friend after a real exchange');
  assert.deepEqual(person.workChoice, { ...lead, review: colleague.id });
  // Ask the same friend whether the server sees the greeting first or
  // observes both people only after enough time to talk has passed.
  for (const seconds of [20, 30, 400]) {
    const group = structuredClone([person, source, colleague]);
    const [seeker, , adviser] = group;
    let conversations = 0;
    for (let elapsed = 0; elapsed <= 400; elapsed += seconds) {
      const t = next + elapsed / 3600;
      for (const m of group) {
        m.p.stopStart = next;
        m.p.stopEnd = next + .5;
        stop(m, t);
      }
      const result = runSocialRound(group, { t, onEncounter: considerWork });
      conversations += result.tieUpdates;
      if (result.pairs) {
        assert.equal(seeker.encounter.peer, adviser.id, 'greet the intended adviser at ' + seconds + 's');
        if (seconds < 400) {
          assert.equal(conversations, 0);
          assert.equal(seeker.workChoice.review, adviser.id, 'the hello gives no advice');
        }
      }
    }
    assert.equal(conversations, 1);
    assert.deepEqual(seeker.workChoice, { ...lead, review: 'done' });
  }
  colleague.p.stopX = 1;
  lunch(24, source, colleague);
  assert.equal(person.encounter.peer, colleague.id);
  assert.deepEqual(person.workChoice, { ...lead, review: 'done' });
  for (const day of [25, 26, 27]) lunch(day, former);
  assert.equal(person.workChoice.review, 'done', 'a second opinion remains final');
}

// No injected lead values. The fourth exchange makes the same suggestion
// more credible. The fifth can reveal a longer commute or new tension.
{
  const person = worker(70, '서비스'), source = worker(71, '사무'), other = worker(72, '사무', 50);
  for (const t of [12, 36]) {
    meet([person, source], t);
    meet([person, other], t + 2);
  }
  person.psyche.lonely = false;
  Object.assign(person.psyche.traits, { openness: 0.29, conscientiousness: 0.92 });
  function research(x) {
    x.mood = 0;
    x.psyche.stress = x.psyche.lonely = false;
    x.p.stopKind = 'leisure';
    stop(x, 100);
    x.p.stopKind = 'shop';
    assert.equal(x.workChoice.check, 100);
    return preference(x, 101);
  }
  meet([person, source], 60);
  assert.equal(research(structuredClone(person)), 'stay');
  meet([person, source], 84);
  meet([person, other], 86);
  assert.equal(research(person), 'pursue');
  const lead = structuredClone(person.workChoice);
  assert.equal(lead.review, other.id);
  assert.equal(seeksAdvice(person, other, 132), true);
  for (const condition of ['commute', 'tension']) {
    const [x, y] = structuredClone([person, source]);
    if (condition === 'commute') y.p.workSample.workX = 7;
    else {
      Object.assign(x.opinions, { tax: 1, jobs: 1 });
      Object.assign(y.opinions, { tax: -1, jobs: -1 });
      y.psyche.na = 5;
    }
    stop(y, 107);
    assert.deepEqual(x.workChoice, lead, 'observation alone cannot revise a decision');
    assert.equal(meet([x, y], 108).pairs, 1);
    assert.ok(relationship(y, x.id, 108).friend);
    assert.equal(preference(x, 108), 'stay', condition);
    assert.ok(x.workChoice.value < lead.value);
    assert.deepEqual(x.workChoice, { ...lead, value: x.workChoice.value });
    assert.equal(seeksAdvice(x, other, 132), false);
  }
  // A source now working in another field no longer supports the old
  // suggestion. The new lead starts without that search's endorsements.
  Object.assign(source.p.workSample, { ksco: '판매', workX: 8 });
  meet([person, source], 108);
  assert.equal(person.workChoice.field, '판매');
  assert.ok(person.workChoice.value < lead.value);
  assert.equal(person.workChoice.stage, 'ask');
  assert.equal(person.workChoice.at, 108);
  assert.equal(person.workChoice.check, undefined);
  assert.equal(person.workChoice.review, undefined);
}

// The search lasts from minute zero through minute eight. A dinner
// companion cannot turn that time into a conversation once it is over.
function sharedBreak(arrival, now, observed = now) {
  const x = structuredClone(looking), y = worker(33, '판매');
  x.p.stopStart = x.visit.start;
  y.p.stopStart = 90 + arrival / 60;
  stop(x, 90 + observed / 60);
  stop(y, 90 + now / 60);
  return runSocialRound([x, y], { t: 90 + now / 60 }).pairs;
}
assert.equal(sharedBreak(0.6, 9), 0, 'only a minute free after research');
assert.equal(sharedBreak(0.6, 15, 6), 0, 'no new observation after research');
assert.equal(sharedBreak(-2.65, 10.65), 0, 'do not stitch together two short gaps');
assert.equal(sharedBreak(-6, 9), 1, 'enough shared time before research');
assert.equal(sharedBreak(0.6, 15), 1, 'enough shared time after research');

// Intervals [0, 8] and [3, 11] overlap. A third person comparing from
// minute 13 cuts the seven remaining minutes to two, regardless of order.
{
  const t = 90 + 18 / 60;
  const reviews = [3, 0, 13].map(min => ({
    observedAt: t, visit: { start: 90 - 2 / 60 }, workChoice: { check: 90 + min / 60 },
  }));
  const [x, y, z] = reviews;
  assert.ok(Math.abs(sharedMinutes(x, y, t) - 7) < 1e-8);
  assert.ok(Math.abs(sharedMinutes(z, x, t, y) - 2) < 1e-8);
}

// The same constraint applies to a possible introducer. The two guests
// cannot use time the host spent comparing jobs as a three-way break.
{
  const host = worker(40, '판매'), left = worker(41, '사무'), right = worker(42, '판매');
  becomeFriends(host, left);
  meet([host, right], 62);
  Object.assign(host.psyche.traits, { openness: 1, conscientiousness: 1 });
  host.psyche.stress = host.psyche.lonely = false;
  host.mood = left.mood = right.mood = 0;
  Object.assign(host.p, { stopKind: 'leisure', stopStart: 89.85 });
  stop(host, 90);
  assert.equal(host.workChoice.check, 90);
  left.p.stopStart = right.p.stopStart = 90.01;
  // A follow-up can end the lead before group selection in the same
  // round. That does not give back the eight minutes already spent.
  const [person, adviser] = structuredClone([host, left]);
  adviser.p.workSample.ksco = '판매';
  assert.equal(meet([person, adviser], 90.2).pairs, 1);
  assert.equal(person.workChoice, null);
  assert.ok(Math.abs(sharedMinutes(person, adviser, 90.2) - 4) < 1e-8);
  const hot = new Map([host, left, right].map(m => [m.id, m]));
  for (const t of [90.15, 90.25]) {
    for (const m of hot.values()) stop(m, t);
    assert.equal(circleScore(hot, left, right, t) > 0, t === 90.25);
  }
}

// With the same three citizens and memories, asking about work can change
// the actual conversation partner. The other person must still choose freely.
function choosePartner(withLead) {
  const m = worker(0, '판매'), near = worker(2, '판매'), advice = worker(1, '사무');
  for (const t of [12, 36, 60]) {
    meet([m, near], t);
    meet([m, advice], t + 2);
  }
  assert.equal(m.workChoice.peer, advice.id);
  if (!withLead) m.workChoice = null;
  advice.p.stopX = 1;
  meet([m, near, advice], 84);
  return m.encounter.peer;
}
assert.equal(choosePartner(false), 'nsim:2:0');
assert.equal(choosePartner(true), 'nsim:1:0');

// A stronger alternative can replace a pending lead. It still takes a
// separate conversation before the person starts exploring the new field.
const seeker = worker(3, '서비스', 8), far = worker(4, '판매', 9), close = worker(5, '사무', 1);
for (const t of [12, 36]) {
  meet([seeker, far], t);
  meet([seeker, close], t + 2);
}
meet([seeker, far], 60);
assert.equal(seeker.workChoice.field, '판매');
meet([seeker, close], 84);
assert.equal(seeker.workChoice.field, '사무');
assert.equal(seeker.workChoice.stage, 'ask');
meet([seeker, far], 108);
assert.equal(seeker.workChoice.field, '사무');
meet([seeker, close], 132);
assert.equal(seeker.workChoice.stage, 'seek');

// A second opinion requires a conversation about that field with another
// friend. After asking once, there is no more priority for this search.
const colleague = worker(6, '사무', 50);
for (const t of [156, 180]) meet([seeker, colleague], t);
assert.equal(seeksAdvice(seeker, colleague, 204), false);
meet([seeker, colleague], 204);
assert.equal(seeksAdvice(seeker, colleague, 206), false);
seeker.workChoice = readWorkChoice(seeker.id, packWorkChoice(seeker));
assert.equal(seeksAdvice(seeker, colleague, 228), true);
assert.equal(seeksAdvice(seeker, close, 228), false);
// A friend can retire without leaving a work sample. The seeker learns
// this only in conversation. Missing details are not a retirement notice.
for (const retired of [false, true]) {
  const [person, friend] = structuredClone([seeker, colleague]);
  const lead = structuredClone(person.workChoice);
  delete friend.p.workSample;
  friend.p.age = 65;
  if (retired) friend.p.job = '은퇴';
  stop(friend, 227);
  assert.ok(seeksAdvice(person, friend, 228), 'a profile alone cannot tell a friend about a retirement');
  assert.deepEqual(person.workChoice, lead);
  meet([person, friend], 228);
  assert.equal(person.encounter.peer, friend.id);
  assert.equal(person.encounter.at, 228);
  assert.ok(relationship(person, friend.id, 229).friend);
  if (retired) delete lead.review;
  assert.deepEqual(person.workChoice, lead);
  person.workChoice = readWorkChoice(person.id, packWorkChoice(person));
  assert.equal(seeksAdvice(person, friend, 252), !retired);
  const next = worker(7, lead.field, 50);
  for (const t of [252, 276, 300]) meet([person, next], t);
  assert.equal(person.workChoice.review, retired ? next.id : friend.id);
  friend.p.stopX = 1;
  meet([person, friend, next], 324);
  assert.equal(person.encounter.at, 324);
  assert.equal(person.encounter.peer, retired ? next.id : friend.id);
  assert.equal(person.workChoice.review, retired ? 'done' : friend.id);
  assert.equal(person.workChoice.until, lead.until);
}

// The adviser they intended to ask can no longer confirm this field.
// A missing profile or a new occupation must not change a prior decision.
for (const ksco of ['판매', undefined]) {
  const [person, source] = structuredClone([seeker, colleague]);
  Object.assign(person.workChoice, {check: 190, value: 60});
  person.psyche.traits.openness = 0.5;
  source.p.workSample.ksco = ksco;
  assert.equal(preference(person, 227), 'stay');
  meet([person, source], 228);
  assert.equal(person.encounter.at, 228);
  assert.equal(preference(person, 228), 'stay', 'no corroboration for a job the friend cannot describe');
  assert.notEqual(person.workChoice.review, 'done');
}
meet([seeker, colleague], 228);
assert.equal(activeWorkChoice(seeker, 228).peer, close.id);
assert.equal(activeWorkChoice(seeker, 228).stage, 'seek');
assert.equal(seeksAdvice(seeker, colleague, 252), false);
meet([seeker, colleague], 252);
assert.equal(seeksAdvice(seeker, colleague, 276), false);
const reviewed = structuredClone(seeker.workChoice);
assert.equal(reviewed.review, 'done');
{
  const [person, friend] = structuredClone([seeker, colleague]);
  friend.p.job = '은퇴';
  delete friend.p.workSample;
  meet([person, friend], 276);
  assert.equal(person.encounter.at, 276);
  assert.deepEqual(person.workChoice, reviewed, 'retirement does not erase advice already given');
}
close.p.workSample.workX = 8;
meet([seeker, close], 276);
assert.ok(seeker.workChoice.value < reviewed.value);
assert.deepEqual(seeker.workChoice, { ...reviewed, value: seeker.workChoice.value });

// A real server card overrides the browser fallback. An unavailable one
// cannot silently change occupation. Missing fields never reuse older cells.
const replica = worker(7, undefined);
Object.assign(replica.p.workSample, { sido: '서울', seed: 123 });
stop(replica, 12);
assert.ok(replica.workSample.field);
replica.p.workSample.serverCard = true;
stop(replica, 13);
assert.equal(replica.workSample, null);
replica.p.workSample.ksco = '판매';
stop(replica, 14);
assert.equal(replica.workSample.field, '판매');
delete replica.p.workSample.workZ;
stop(replica, 15);
assert.equal(replica.workSample, null);

// Full service round trip. These are names.mix(agent * 64, 2026) from
// minds_bridge for the two synthetic agents, without optional server cards.
const ms = new MindService({ personaCorpusPath: null });
const ids = ['nsim:3:0', 'nsim:4:0'];
for (const t of [12, 36, 60, 84]) {
  const profiles = ids.map((id, i) => [id, {
    ...worker(i + 3).p, stopX: 0, stopZ: 0, stopStart: t - 0.2, stopEnd: t + 0.5, seenAt: t,
    workSample: { homeX: 0, homeZ: 0, workX: 4, workZ: 0, sido: '서울', seed: [1203111768, 1374759464][i] },
  }]);
  await ms.tick(t, ids, Object.fromEntries(profiles));
  for (const m of ms.hot.values()) for (const topic of TOPIC_IDS) m.opinions[topic] = 0;
  assert.equal(ms.socialTick(t).pairs, 1);
  const career = ms.snapshot(ids)[ids[0]].career;
  if (t < 60) assert.equal(career, undefined);
  else assert.deepEqual(career, { field: '사무', stage: t === 60 ? 'ask' : 'seek', reason: 'pay', estimated: true });
  if (t === 60) {
    for (const id of ids) {
      assert.equal(ms.mind(id).p.workSample, undefined);
      ms.demote(id);
      assert.doesNotMatch(JSON.stringify(ms.cold.get(id)), /"workSample"|"homeX"|"workZ"/);
    }
  }
}


// Search spends eight real game minutes of a later, sufficiently long
// leisure stop. It cannot claim a meal, interrupt travel or repeat itself.
const seekerId = ids[0];
function freeTime(at, patch = {}) {
  return {
    ...worker(3, '판매').p, seenAt: at, stopX: 0, stopZ: 0, stopKind: 'leisure',
    stopStart: at - 0.1, stopEnd: at + 0.45, ...patch,
  };
}
async function revisit(t, patch) {
  return (await ms.tick(t, [seekerId], { [seekerId]: freeTime(t, patch) }))[seekerId];
}
for (const [t, patch] of [
  [90, {}], [108, { stopKind: 'shop' }], [110, { activity: 'transit' }],
  [112, { stopEnd: 112.1 }], [114, { stopStart: 114 }],
]) {
  assert.equal((await revisit(t, patch)).career.focus, undefined);
  assert.equal(ms.hot.get(seekerId).workChoice.check, undefined);
}
const mind = ms.hot.get(seekerId);
const before = mind.mood;
mind.mood = -0.4;
assert.equal((await revisit(116)).career.focus, undefined);
mind.mood = before;
const searching = await revisit(118);
assert.equal(searching.career.focus, 'compare');
assert.match(searching.thought, /사무직.*월급/);
const whileSearching = (await ms.chat(seekerId, 118, '다른 일자리 알아보고 있나요?')).reply;
assert.match(whileSearching, /사무직.*비교/);
assert.doesNotMatch(whileSearching, /nsim:|취직했|출근해|채용됐|[0-9]/);
assert.match((await ms.chat(seekerId, 118, 'Are you changing jobs?')).reply, /break.*compare.*office work/);
assert.doesNotMatch((await ms.chat(seekerId, 118, '안녕하세요')).reply, /비교/);
assert.equal(mind.p.stopKind, undefined);
assert.equal(atStop(mind, 118), false);
const saved = packWorkChoice(mind);
assert.equal(saved.length, 8);
assert.deepEqual(readWorkChoice(seekerId, saved), mind.workChoice);
for (const invalid of [saved.with(3, 'ask'), saved.with(6, seekerId), saved.with(7, 85),
  saved.with(7, null), saved.with(7, 84 + 28 * 24)]) {
  assert.equal(readWorkChoice(seekerId, invalid), undefined);
}
ms.demote(seekerId);
ms.mind(seekerId);
assert.equal(ms.snapshot(ids)[seekerId].career.focus, undefined, 'load cannot invent a live visit');
assert.equal((await revisit(118.05)).career.focus, 'compare');
assert.equal((await revisit(118.15, { stopStart: 117.9 })).career.focus, undefined);
assert.ok(atStop(ms.mind(seekerId), 118.15), 'free again');
const later = await revisit(132);
assert.equal(later.career.focus, undefined, 'only once per search');
assert.ok(['stay','pursue'].includes(later.career.preference));
assert.match((await ms.chat(seekerId, 132, 'What about your job?')).reply, /openings|switch/);
assert.equal(ms.mind(seekerId).p.job, '회사원');
assert.match((await ms.chat(seekerId, 132, '이직해요?')).reply, /친구 얘길 듣고/);

// Replaying a visit after a restart cannot be counted as another review.
{
  const profiles = km => Object.fromEntries(ids.map((id, i) => [id, {
    ...freeTime(156, { stopKind: 'shop' }), ...worker(i + 3, i ? '사무' : '판매', i ? km : 4).p,
  }]));
  const old = structuredClone(ms.mind(seekerId).workChoice);
  await ms.tick(156, ids, profiles(8));
  assert.deepEqual(ms.mind(seekerId).workChoice, old);
  for (const m of ms.hot.values()) for (const topic of TOPIC_IDS) m.opinions[topic] = 0;
  assert.equal(ms.socialTick(156).pairs, 1);
  const updated = structuredClone(ms.mind(seekerId).workChoice);
  assert.ok(updated.value < old.value);
  assert.equal(updated.check, old.check);
  const dir = mkdtempSync(join(tmpdir(), 'mind-work-'));
  try {
    const file = join(dir, 'minds.jsonl');
    ms.save(file);
    const restarted = new MindService({ personaCorpusPath: null });
    restarted.load(file);
    assert.deepEqual(restarted.mind(seekerId).workChoice, updated);
    await restarted.tick(156, ids, profiles(4));
    assert.equal(restarted.socialTick(156).pairs, 0);
    assert.deepEqual(restarted.mind(seekerId).workChoice, updated);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('mind-work-choices ok');

#!/usr/bin/env node
// End-to-end choices in the mind service. Time and the opportunity to meet
// are controlled. The service chooses partners; the test never creates ties.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { runSocialRound } from '../research/seoulsim/society/social-loop.mjs';
import { observeVisit, sharedPairs } from '../research/seoulsim/society/shared-plans.mjs';
import { rememberExchange, relationship, saveBonds } from '../research/seoulsim/society/shared-ties.mjs';
import { readCircle, circleScore, joinLater, meetNeighbors } from '../research/seoulsim/society/shared-circle.mjs';

// Use three volunteers with different but sufficiently social model traits.
const citizen = i => [0, 5, 2, 6, 7][i];
const id = i => 'nsim:' + citizen(i) + ':0';
const at = d => d * 24 + 12;
const abc = [1, 2, 3], keys = abc.map(id);
const make = () => new MindService({ personaCorpusPath: null });
const visit = async (ms, day, people = abc, patches = {}, minutes = 0) => {
  const t = at(day) + minutes / 60;
  const profiles = Object.fromEntries(people.map(i => [id(i), {
    nsim: citizen(i), activity: 'out', age: 39, job: '회사원', region: '서울/영등포구',
    stopX: -341, stopZ: 282, stopStart: at(day) - 0.3, stopEnd: at(day) + 0.4, seenAt: t, ...patches[i],
  }]));
  await ms.tick(t, people.map(id), profiles);
};
const choose = (ms, d) => ms.socialTick(at(d), { maxPairs: 2, seed: 9, eps: 2 });
const init = async (legs = [[1, 2], [1, 3], [2, 3]]) => {
  const ms = make();
  for (const [d, pair] of legs.entries()) {
    await visit(ms, d, pair);
    assert.equal(choose(ms, d).pairs, 1);
  }
  return ms;
};

// The two people who start talking may have shared another meal since
// this group last met. Let the only remaining witness take any seat.
{
  const group = [2, 1, 3], choices = new Set();
  for (const aside of [0, ...group]) {
    const ms = make();
    for (const [d, diners] of [[2, 1], [2, 3], [1, 3], [2, 4], [1, 4], group, [2, 1, 4], group].entries()) {
      await visit(ms, d, diners, Object.fromEntries(diners.map(i => [i, {
        age: 32, stopKind: 'shop', stopX: d === 7 && i === aside ? 3 : 0, stopZ: 0,
      }])));
      const t = at(d);
      if (d === 7) assert.deepEqual(diners.filter(i => ms.hot.get(id(i)).circle?.at === at(5)), [3]);
      const result = ms.socialTick(t, { maxPairs: 2, seed: 42 });
      if (d < 5) continue;
      assert.equal(result.gatherings, 1);
      assert.equal(result.reunions || 0, Number(d === 7), 'last seat ' + aside + ', day ' + d);
      if (d === 7) {
        choices.add(diners.find(i => ms.hot.get(id(i)).encounter?.at !== t));
        for (const k of keys) assert.equal(ms.hot.get(k).circle.reunion, true);
      }
    }
  }
  assert.equal(choices.size, 3);
}

// Three former lunch companions can all pick someone different. Hold the
// visits fixed. A job question changes the choice, never the work itself.
{
  const samples = {
    1: { workSample: { ksco: '단순노무', homeX: 0, homeZ: 1, workX: 4, workZ: 0 } },
    2: { workSample: { ksco: '사무', homeX: 0, homeZ: 1, workX: 4, workZ: 0 } },
  };
  for (const mode of ['question', 'reversed', 'no question', 'mutual', 'stronger preference', 'no common break', 'own question']) {
    const fourth = mode === 'own question';
    const work = fourth ? {
      ...samples,
      2: { workSample: { ...samples[2].workSample, ksco: '판매' } },
      4: { ...samples[2], stopX: -340 },
    } : samples;
    const ms = await init(Array.from({ length: 3 }, () => [[1, 2], [1, 3], [2, 3]]).flat());
    let day = 9;
    const stop = async (people, profiles) => {
      if (fourth && day >= 10 && day < 15) {
        // Meet a colleague one cell away at 08:00, separately from lunch.
        const morning = day - 4 / 24;
        await visit(ms, morning, [2, 4], day === 14 ? work : { 4: { stopX: -340 } });
        assert.equal(choose(ms, morning).pairs, 1);
      }
      await visit(ms, day, people, profiles);
      return choose(ms, day++);
    };
    const shared = mode !== 'no common break';
    assert.equal(!!(await stop(shared ? abc : [2, 3])).gatherings, shared);
    for (const pair of [[1, 3], [2, 3], [1, 3]]) await stop(pair);
    if (mode !== 'mutual') await stop([1, 3]);
    if (mode === 'stronger preference') await stop([1, 3]);
    if (mode === 'mutual' || mode === 'stronger preference') await stop([2, 3]);
    await stop([1, 2], mode === 'no question' ? {} : work);
    const [first, second, third] = keys.map(k => ms.hot.get(k));
    assert.equal(first.workChoice?.stage, mode === 'no question' ? undefined : 'ask', mode);
    const previous = saveBonds(third);
    const now = at(day);
    if (fourth) assert.equal(second.workChoice?.stage, 'ask');
    const people = fourth ? [...abc, 4] : mode === 'reversed' ? [...abc].reverse() : abc;
    const result = await stop(people, work);
    if (fourth) {
      // The listener prefers a second option of their own to a third
      // person's question, even though that person is a lunch companion.
      assert.equal(second.encounter.peer, id(4));
      assert.equal(second.workChoice.stage, 'seek');
      assert.equal(first.workChoice.stage, 'ask');
    } else if (mode === 'question' || mode === 'reversed') {
      assert.equal(result.pairs, 1, mode);
      assert.equal(result.tieUpdates, 1);
      assert.equal(first.encounter.peer, second.id);
      assert.equal(first.workChoice.stage, 'seek');
      assert.equal(first.circle.at, now);
      assert.ok(first.circle.reunion);
      assert.deepEqual(saveBonds(third), previous, 'joining the break does not earn a conversation');
    } else if (mode === 'no question' || mode === 'mutual') {
      assert.equal(result.pairs, 1);
      assert.equal(third.encounter.peer, mode === 'mutual' ? second.id : first.id);
      assert.notEqual(first.workChoice?.stage, 'seek');
    } else {
      assert.equal(result.pairs, 0, mode);
      assert.equal(first.workChoice.stage, 'ask');
    }
  }
}

// The first two can finish talking before a third neighbour has had
// four minutes together. Sampling the same lunch more often must not
// stop the three from sitting down. No conversation is replayed.
const lunch = Object.fromEntries(abc.map(i => [i, { stopStart: at(3), stopEnd: at(3) + .5 }]));
{
  for (const step of [20, 30, 300]) {
    const ms = await init();
    let contacts = 0, conversations = 0, groups = 0, firstAt;
    for (let s = 0; s <= 600; s += 10) {
      await visit(ms, 3, abc, lunch, s / 60);
      if (s % step) continue;
      const r = ms.socialTick(at(3) + s / 3600, { maxPairs: 1 });
      contacts += r.pairs;
      conversations += r.tieUpdates;
      groups += r.gatherings || 0;
      if (r.gatherings) firstAt = s;
    }
    assert.deepEqual([contacts, conversations, groups], [1, 1, 1], 'lunch sampled every ' + step + ' seconds');
    assert.equal(firstAt, 300);
    assert.ok(keys.every(k => ms.hot.get(k).circle.at === at(3) + 5 / 60));
  }
}

// Absolute hours on different days straddle the same five-minute
// boundary. Shortening just one stop by a second must still cancel it.
for (const day of [3, 5]) {
  for (const seconds of [599, 600, 601]) {
    const ms = await init();
    const stop = Object.fromEntries(abc.map(i => [i, {
      stopStart: at(day), stopEnd: at(day) + (i === 2 ? seconds : 601) / 3600,
    }]));
    for (const minute of [3, 5]) {
      await visit(ms, day, abc, stop, minute);
      const r = ms.socialTick(at(day) + minute / 60, { maxPairs: 1 });
      assert.equal(r.tieUpdates, minute === 3 ? 1 : 0);
      assert.equal(r.gatherings || 0, +(minute === 5 && seconds >= 600), 'day ' + day + ', ' + seconds + ' seconds');
    }
  }
}

// A clock alone is not a sighting. Every participant must stay on the
// same stop, including the guest and the two original speakers.
const after = minutes => at(3) + minutes / 60;
async function waitingForLunch() {
  const ms = await init();
  await visit(ms, 3, abc, lunch, 3);
  const r = ms.socialTick(after(3), { maxPairs: 1 });
  assert.equal(r.tieUpdates, 1);
  assert.equal(r.gatherings, undefined);
  const guest = abc.find(i => ms.hot.get(id(i)).visit.invitation);
  assert.ok(guest);
  return { ms, guest, pair: abc.filter(i => i !== guest) };
}
for (const what of ['leave', 'move', 'change plans', 'missing', 'stale', 'cold']) {
  const { ms, guest, pair } = await waitingForLunch();
  const subject = what === 'move' || what === 'cold' ? guest : pair[0];
  if (what === 'cold') ms.demote(id(subject));
  else if (what !== 'stale') {
    const change = {
      leave: { activity: 'transit' }, move: { stopX: -340 },
      'change plans': { stopEnd: at(3) + .45 }, missing: { seenAt: 0 },
    }[what];
    await visit(ms, 3, [subject], { [subject]: { ...lunch[subject], ...change } }, 4);
  }
  // Returning before the next decision does not restore an invitation.
  const minutes = what === 'stale' ? 14 : 5;
  await visit(ms, 3, abc, lunch, minutes);
  assert.equal(ms.socialTick(after(minutes)).gatherings, undefined, what);
  assert.ok(!ms.hot.get(id(guest)).visit.invitation, what);
}
{
  const { ms, guest, pair } = await waitingForLunch();
  const q = ms.hot.get(id(guest)).visit.invitation;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'break-invitation-'));
  try {
    const file = path.join(dir, 'minds.jsonl');
    ms.save(file);
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /invitation|stopX|stopZ|seenAt/);
    const next = make();
    assert.equal(next.load(file).loaded, 3);
    await visit(next, 3, abc, lunch, 5);
    assert.equal(next.socialTick(after(5)).gatherings, undefined);
  } finally { fs.rmSync(dir, { recursive: true }); }
  await visit(ms, 3, pair, lunch, 5);
  assert.equal(ms.socialTick(after(5)).gatherings, undefined, 'two fresh observations are not three');
  await visit(ms, 3, [guest], lunch, 5);
  assert.equal(ms.socialTick(after(5), {}, true).gatherings, undefined);
  assert.equal(ms.socialTick(after(5), { maxPairs: 0 }).gatherings, undefined);
  assert.equal(ms.socialTick(after(5), { dialogueEnabled: false }).gatherings, undefined);
  assert.equal(ms.hot.get(id(guest)).visit.invitation, q);
  for (const view of Object.values(ms.snapshot(keys))) assert.doesNotMatch(JSON.stringify(view), /invitation|nsim:|stopX|stopZ/);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  const r = ms.socialTick(after(5));
  assert.equal(r.gatherings, 1);
  assert.equal(r.pairs, 0);
  assert.deepEqual(keys.map(k => saveBonds(ms.hot.get(k))), before);
  assert.equal(ms.socialTick(after(5)).gatherings, undefined);
  for (const state of Object.values(ms.snapshot(keys))) assert.equal(state.circle, 'together');
  assert.match((await ms.chat(id(guest), after(5), '동네에 친구가 있어요?')).reply, /지금 셋이서/);
  await visit(ms, 3, [pair[0]], { [pair[0]]: { activity: 'transit' } }, 6);
  assert.equal(ms.snapshot(keys)[id(guest)].circle, 'known');
  await visit(ms, 4);
  assert.equal(choose(ms, 4).reunions, 1, 'tomorrow the three can remember having shared lunch');
}

// Two conversations can have one guest in common. A first introduction
// cannot form a circle, and an earlier invitation ends on departure even
// when a later conversation starts in that very same round.
for (const interrupted of [false, true]) for (const reverse of [false, true]) {
  const minds = (reverse ? [4, 5, 3, 1, 2] : [1, 2, 3, 4, 5]).map(n => ({
    id: 'nsim:' + n + ':0', n, mood: 0, ties: {}, psyche: { traits: { openness: .8, agreeableness: .8 } },
  }));
  const hot = new Map(minds.map(m => [m.id, m]));
  const [a, b, guest, d, e] = minds;
  function chat(x, y, t) {
    x.ties[y.id] = rememberExchange(x, y.id, t).trust;
    y.ties[x.id] = rememberExchange(y, x.id, t).trust;
  }
  const pairs = [[a, guest], [b, guest], [d, guest], [e, guest], [d, e]];
  if (interrupted) pairs.push([a, b]);
  pairs.forEach(([x, y], i) => chat(x, y, at(i)));
  const start = at(6);
  for (const sec of [240, 300, 640]) {
    const t = start + sec / 3600;
    for (const m of minds) {
      const left = interrupted && sec >= 300 && m === a;
      const early = m === a || m === b;
      if (interrupted && sec < 300 && !early && m !== guest) continue;
      observeVisit(m, {
        activity: left ? 'transit' : 'out', nsim: m.n, seenAt: t,
        stopX: early ? -3 : m === guest ? 0 : 3, stopZ: 0,
        stopStart: start + (m === guest ? 230 : interrupted && !early ? 60 : 0) / 3600,
        stopEnd: start + .5,
      }, t);
    }
    for (const [x, y, , talk] of sharedPairs(minds, t, 2, (u, v, now) => circleScore(hot, u, v, now, true))) {
      if (!talk) continue;
      chat(x, y, t);
      meetNeighbors(hot, x, y, t);
    }
    if (guest.visit.invitation) joinLater(hot, guest, t);
  }
  assert.ok(!a.circle && !b.circle);
  assert.ok(d.circle && e.circle && guest.circle, 'the eligible pair can invite their neighbour regardless of ID or departure order');
}

for (const bad of [null, {}, [id(1), id(2), 0], [id(2), id(2), 1],
  [id(2), id(3), NaN], [id(2), 'nsim:6:1', 1], [id(2), id(3), 2, 3]]) {
  assert.equal(readCircle(id(1), bad), undefined);
}
const strangers = make();
await visit(strangers, 0);
assert.equal(choose(strangers, 0).gatherings, undefined);
assert.ok(keys.every(k => !strangers.hot.get(k).circle));

// Two people have not yet spoken to each other. Only an acquaintance
// who is actually there can help, and the introduction itself grants nothing.
const open = await init([[1, 3], [2, 3]]);
await visit(open, 2);
const a = open.hot.get(id(1)), b = open.hot.get(id(2)), c = open.hot.get(id(3));
const bonus = () => circleScore(open.hot, a, b, at(2));
assert.ok(bonus() > 0);
assert.equal(relationship(a, b.id, at(2)), null);
c.visit.x += 8;
assert.equal(bonus(), 0);
c.visit.x -= 8;
c.observedAt -= 0.2;
assert.equal(bonus(), 0);
c.observedAt = at(2);
c.mood = -0.4;
assert.equal(bonus(), 0);

// An unavailable introducer cannot change anyone's ranking. Even a
// willing one cannot displace a close friend or speak for a reluctant guest.
for (const situation of ['far', 'rushed', 'friends', 'declined']) {
  const legs = [[1, 3], [2, 3]];
  if (situation === 'friends') legs.push([1, 3], [2, 3], [1, 3], [2, 3]);
  const ms = await init(legs), day = legs.length;
  const patches = {
    far: { 2: { stopX: -338 }, 3: { stopX: -342 } },
    rushed: { 3: { stopEnd: at(day) + 3 / 60 } },
    declined: { 2: { stopX: -338 }, 3: { stopX: -340, stopZ: 285 } },
  };
  await visit(ms, day, abc, patches[situation]);
  const [a, b, c] = keys.map(k => ms.hot.get(k));
  if (situation === 'declined') {
    a.psyche.traits.openness = a.psyche.traits.agreeableness = 1;
    b.psyche.traits.openness = b.psyche.traits.agreeableness = 0;
    b.psyche.lonely = false;
  }
  assert.equal(circleScore(ms.hot, a, b, at(day)) > 0, ['friends', 'declined'].includes(situation));
  const r = choose(ms, day);
  assert.equal(r.pairs, 1, situation);
  assert.equal(c.encounter.at, at(day), situation);
  assert.equal(relationship(a, b.id, at(day)), null, situation);
}

// Two strained conversations erase both support ties. After cooling off,
// neither participant is a stranger who could benefit from an introduction.
{
  const ms = make();
  for (const day of [0, 1]) {
    await visit(ms, day, [1, 2]);
    for (const i of [1, 2]) {
      const m = ms.hot.get(id(i));
      m.psyche.stress = true;
      m.psyche.na = 3.5;
      m.opinions.bike = m.opinions.local = i === 1 ? -0.6 : 0.6;
    }
    assert.equal(ms.socialTick(at(day), { eps: 0.45 }).pairs, 1);
  }
  for (const day of [2, 3]) {
    await visit(ms, day, [day - 1, 3]);
    assert.equal(choose(ms, day).pairs, 1);
  }
  await visit(ms, 4, abc, { 3: { stopX: -338, stopZ: 284 } });
  const [a, b, c] = keys.map(k => ms.hot.get(k));
  for (const m of [a, b, c]) {
    m.mood = 0;
    m.psyche.lonely = false;
    m.psyche.traits.openness = m.psyche.traits.agreeableness = 0.5;
  }
  for (const [m, other] of [[a, b], [b, a]]) {
    assert.equal(m.ties[other.id], undefined);
    const r = relationship(m, other.id, at(4));
    assert.ok(r.tension > 0 && !r.avoiding);
    assert.equal(circleScore(ms.hot, m, other, at(4)), 0);
  }
  assert.equal(choose(ms, 4).pairs, 1);
  assert.equal(c.encounter.at, at(4));
  assert.equal(relationship(a, b.id, at(4)).last, at(1));
}

// In an idle 40 m square the visitors are at most one 20 m cell apart
// on each axis. Check both ends of that range and the wider street case.
// Only the history with an introduction leads to a group tomorrow.
for (const [dx, dz] of [[0, 0], [1, 1], [3, 0]]) for (const introduce of [false, true]) {
  const ms = await init([[1, 3], [2, 3]]);
  await visit(ms, 2, abc, { 3: { stopX: -341 + dx, stopZ: 282 + dz } });
  const before = saveBonds(ms.hot.get(id(3)));
  const r = introduce ? choose(ms, 2) : runSocialRound(ms.hot, {
    t: at(2), maxPairs: 2, seed: 9, eps: 2,
    onEncounter: (a, b, t) => meetNeighbors(ms.hot, a, b, t),
  });
  assert.equal(r.pairs, 1);
  assert.equal(ms.hot.get(id(1)).encounter.peer, introduce ? id(2) : id(3));
  assert.ok(keys.every(k => !ms.hot.get(k).circle));
  if (introduce) assert.deepEqual(saveBonds(ms.hot.get(id(3))), before);
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings ?? 0, Number(introduce));
  if (introduce) {
    await visit(ms, 4);
    assert.equal(choose(ms, 4).reunions, 1);
  }
}

// An older conversation can expire the day after the three meet.
// Keep the fact that they took a break, never a new introduction or
// friendship credit. The two who met first have not spoken for 13 days.
{
  const ms = make();
  for (const [d, pair] of [[1, [2, 3]], [3, [1, 3]], [10, [1, 2]]]) {
    await visit(ms, d, pair);
    assert.equal(choose(ms, d).pairs, 1);
  }
  await visit(ms, 14);
  assert.equal(choose(ms, 14).gatherings, 1);
  const [, b, c] = keys.map(k => ms.hot.get(k));
  assert.equal(relationship(b, c.id, at(14)).last, at(1));
  const saved = keys.map(k => saveBonds(ms.hot.get(k)));
  for (const k of keys) ms.demote(k);
  await visit(ms, 15, abc, {}, 60);
  const residents = keys.map(k => ms.hot.get(k));
  for (const m of residents) {
    const fact = ms.snapshot([m.id])[m.id];
    assert.equal(fact.circle, 'known');
    assert.equal(fact.companion, undefined);
  }
  const [, one, two] = residents;
  assert.equal(relationship(one, two.id, at(15) + 1), null);
  assert.equal(circleScore(ms.hot, one, two, at(15) + 1), 0);
  assert.equal(circleScore(ms.hot, two, one, at(15) + 1), 0);
  assert.equal(one.ties[two.id], undefined);
  assert.equal(two.ties[one.id], undefined);
  for (const [i, m] of residents.entries()) {
    for (const row of saveBonds(m) || []) assert.deepEqual(row, saved[i].find(x => x[0] === row[0]));
  }
  for (const k of keys) ms.demote(k);
  await visit(ms, 27);
  for (const k of keys) {
    assert.equal(ms.snapshot([k])[k].circle, 'known');
  }
  assert.equal(ms.hot.get(c.id).bonds?.length || 0, 0);
  await visit(ms, 28);
  assert.ok(keys.every(k => !ms.snapshot([k])[k].circle));
}

// The last chat can fade before the last shared break. A new voluntary
// exchange may bring the same three back together without reviving any
// expired friendship. The third person has their own time and choice.
for (const variant of ['hot', 'restored', 'late', 'elsewhere', 'tired', 'stranger', 'opposed', 'quiet', 'expired']) {
  const ms = make();
  for (const [day, pair] of [[1, [2, 3]], [3, [1, 3]], [10, [1, 2]]]) {
    await visit(ms, day, pair);
    assert.equal(choose(ms, day).pairs, 1);
  }
  await visit(ms, 14);
  assert.equal(choose(ms, 14).gatherings, 1);
  if (variant !== 'hot') for (const k of keys) ms.demote(k);
  const day = variant === 'expired' ? 28 : 27;
  const patch = variant === 'elsewhere' ? { stopX: -160 } : variant === 'late' ? { stopEnd: at(day) + 4 / 60 } : {};
  await visit(ms, day, abc, { 3: patch });
  const [a, b, c] = keys.map(k => ms.hot.get(k));
  assert(!c.bonds?.length);
  assert.equal(circleScore(ms.hot, a, c, at(day)), 0);
  if (variant === 'tired') c.mood = -.6;
  if (variant === 'stranger') c.circle.one = id(4);
  if (variant === 'opposed') {
    c.mood = -.7;
    const exchange = rememberExchange(c, a.id, at(day), 5);
    assert(exchange.tension > .35);
    c.mood = 0;
  }
  if (variant === 'quiet') c.psyche.traits = { ...c.psyche.traits, openness: 0, agreeableness: 0 };
  const prior = saveBonds(c);
  const result = choose(ms, day);
  const met = variant === 'hot' || variant === 'restored';
  assert.equal(result.reunions ?? 0, Number(met), variant);
  assert.equal(result.gatherings ?? 0, Number(met), variant);
  if (met) {
    assert.equal(result.pairs, 1);
    assert.equal(a.encounter.peer, b.id);
    assert.deepEqual(saveBonds(c), prior);
    for (const row of Object.values(ms.snapshot(keys))) {
      assert.equal(row.circle, 'together');
      assert.equal(row.circleEvent, 'reunion');
    }
    assert.equal(ms.snapshot(keys)[c.id].companion, undefined);
    assert(!a.ties[c.id] && !b.ties[c.id]);
    if (variant === 'restored') {
      for (const i of abc) {
        ms.demote(id(i));
        await visit(ms, day, [i], {}, i);
      }
      for (const row of Object.values(ms.snapshot(keys))) {
        assert.equal(row.circle, 'together', 'the witnessed conversation still supports the break');
        assert.equal(row.circleEvent, undefined, 'the live reunion cue is deliberately not stored');
      }
    }
    await visit(ms, day, abc, { 1: { activity: 'transit' } }, 4);
    assert.equal(ms.snapshot(keys)[c.id].circleEvent, undefined);
  }
}

async function neighboursAfterThirteenDays() {
  const ms = make();
  for (const [day, pair] of [[1, [2, 3]], [3, [1, 3]], [10, [1, 2]], [14, abc]]) {
    await visit(ms, day, pair);
    const first = choose(ms, day);
    if (day === 14) assert.equal(first.gatherings, 1);
  }
  return ms;
}

// Frequent observations can keep the same visits current after a specific
// invitation has lapsed. A reunion must still be visible to all three.
for (const arrival of [16, 17]) {
  const ms = await neighboursAfterThirteenDays();
  const day = 27, t = at(day);
  const stops = Object.fromEntries(abc.map(i => [i, {
    stopStart: t + (i === 3 ? 5.5 : 0) / 60, stopEnd: t + .5,
  }]));
  for (const minute of [6, 9, arrival]) {
    await visit(ms, day, abc, stops, minute);
    const r = ms.socialTick(t + minute / 60, { maxPairs: 2, seed: 9, eps: 2 });
    const joined = minute === 16;
    assert.equal(r.reunions || 0, Number(joined), 'minute ' + minute);
    assert.equal(!!ms.hot.get(id(3)).visit.invitation, minute < arrival);
    for (const row of Object.values(ms.snapshot(keys))) {
      assert.equal(row.circle, joined ? 'together' : 'known');
    }
  }
}

// A conversation can finish while the guest is still settling in.
// Observing the street more often must not make that break impossible.
for (const variant of ['one sample', 'frequent', 'refused', 'left', 'conflict', 'different break']) {
  const ms = await neighboursAfterThirteenDays();
  for (const k of keys) ms.demote(k);
  const day = 27, t = at(day);
  const stops = Object.fromEntries(abc.map(i => [i, { stopStart: t, stopEnd: t + .5 }]));
  let talks = 0, returns = 0, invited = false;
  for (let s = variant === 'one sample' ? 360 : 20; s <= 360; s += 20) {
    if (invited && variant === 'left') stops[3].activity = 'transit';
    await visit(ms, day, abc, stops, s / 60);
    const guest = ms.hot.get(keys[2]);
    if (invited && variant === 'different break') guest.circle.at = at(15);
    if (invited && variant === 'refused') guest.mood = -.7;
    if (guest.visit?.invitation && variant === 'conflict' && !guest.bonds?.length) {
      guest.mood = -.7;
      assert(rememberExchange(guest, id(1), t + s / 3600, 5).tension > .35);
      guest.mood = 0;
    }
    const r = ms.socialTick(t + s / 3600, { maxPairs: 2, seed: 9, eps: 2 });
    invited ||= !!guest.visit?.invitation;
    talks += r.tieUpdates;
    returns += r.reunions || 0;
  }
  assert.equal(talks, 1, variant);
  assert.equal(invited, variant !== 'one sample', variant);
  const met = variant === 'one sample' || variant === 'frequent';
  assert.equal(returns, Number(met), variant);
  if (!met) continue;
  assert(!ms.hot.get(keys[2]).bonds?.length);
  for (const row of Object.values(ms.snapshot(keys))) assert.equal(row.circle, 'together', variant);
  for (const k of keys) ms.demote(k);
  await visit(ms, day, abc, stops, 7);
  for (const row of Object.values(ms.snapshot(keys))) assert.equal(row.circle, 'together', variant);
}

// Restoring just one member cannot hold a live break open. All three
// observations must still support the meeting. Any departure ends it.
{
  const ms = await init();
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings, 1);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  for (const k of keys) ms.demote(k);
  const states = () => Object.values(ms.snapshot(keys)).map(s => s.circle);
  await visit(ms, 3, [1], {}, 1);
  assert.deepEqual(states(), ['known']);
  await visit(ms, 3, [2, 3], { 3: { stopX: -320 } }, 2);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  await visit(ms, 3, [3], { 3: { stopStart: at(3) - 1 / 60 } }, 2.5);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  await visit(ms, 3, [3], {}, 3);
  assert.deepEqual(states(), ['together', 'together', 'together']);
  await visit(ms, 3, [2], { 2: { activity: 'transit' } }, 4);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  assert.deepEqual(keys.map(k => saveBonds(ms.hot.get(k))), before);
}

for (const patch of [{ activity: 'home' }, { stopX: -200 }, { stopStart: at(3) - 0.01 },
                     { stopEnd: at(3) + 0.01 }, { seenAt: 0 }]) {
  const ms = await init();
  await visit(ms, 3, abc, { 3: patch });
  assert.equal(choose(ms, 3).gatherings, undefined);
}
// At 19:00 the difference from 18:50 can round up a fraction of
// a microsecond. The invitation expires after ten full minutes.
for (const delay of [599, 600, 601]) {
  const m = { id: id(3), bondsAt: 0 };
  const p = { activity: 'out', nsim: citizen(3), stopStart: 90, stopEnd: 92, stopX: 0, stopZ: 0 };
  for (const t of [91 - delay / 3600, 91]) {
    observeVisit(m, { ...p, seenAt: t }, t);
    if (t < 91) m.visit.invitation = {};
  }
  assert.equal(!!m.visit.invitation, delay <= 600, String(delay));
}

// A, B and C had a break together yesterday. C arrives six minutes
// earlier today. Only a live sighting while the others are also at rest
// can extend the time all three were together.
for (const refreshed of [false, true]) {
  const ms = await init();
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings, 1);
  const stops = Object.fromEntries(abc.map(i => [i, {
    stopKind: 'leisure', stopStart: at(4) - (i === 3 ? 13 : 7) / 60,
  }]));
  await visit(ms, 4, [3], stops, -6);
  assert.equal(ms.socialTick(at(4) - 6 / 60).pairs, 0);
  await visit(ms, 4, refreshed ? abc : [1, 2], stops);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  const r = choose(ms, 4);
  assert.equal(r.pairs, 1);
  assert.equal(r.reunions || 0, +refreshed);
  assert.equal(keys.filter((k, i) => JSON.stringify(before[i]) !== JSON.stringify(saveBonds(ms.hot.get(k)))).length, 2);
  for (const k of keys) assert.equal(ms.snapshot(keys)[k].circleEvent === 'reunion', refreshed);
  assert.equal(choose(ms, 4).pairs, 0);
}

for (const order of [abc, [...abc].reverse()]) {
  const ms = await init();
  await visit(ms, 3, order);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  const result = choose(ms, 3);
  assert.equal(result.pairs, 1);
  assert.equal(result.gatherings, 1);
  assert.equal(result.reunions, 0);
  const snap = ms.snapshot(keys);
  assert.match(snap[keys[0]].thought, /셋이/);
  assert.match((await ms.chat(keys[0], at(3), '동네에 친구가 있어요?')).reply, /지금 셋이서/);
  assert.match((await ms.chat(keys[1], at(3), 'Are you here together?')).reply, /three of us/);
  const changed = keys.filter((k, i) => JSON.stringify(before[i]) !== JSON.stringify(saveBonds(ms.hot.get(k))));
  assert.equal(changed.length, 2, 'no free friendship for joining');
  for (const k of keys) {
    assert.equal(snap[k].circle, 'together');
    assert.equal(snap[k].circleEvent, undefined, 'first time these three take a break');
    assert.doesNotMatch(JSON.stringify(snap[k]), /nsim:|stopX|stopZ|peer/);
    ms.demote(k);
    assert.doesNotMatch(JSON.stringify(ms.cold.get(k)), /stopX|stopZ|seenAt|homeX|workX/);
  }
  await visit(ms, 3, order);
  assert.equal(choose(ms, 3).pairs, 0);
  await visit(ms, 4, order);
  assert.equal(ms.snapshot(keys)[keys[0]].circle, 'known');
  assert.match((await ms.chat(keys[0], at(4), '친한 이웃이 있어요?')).reply, /이웃이 둘/);
  assert.ok(circleScore(ms.hot, ms.hot.get(keys[0]), ms.hot.get(keys[1]), at(4)) > 0);
  assert.equal(choose(ms, 4).reunions, 1);
  for (const s of Object.values(ms.snapshot(keys))) {
    assert.equal(s.circle, 'together');
    assert.equal(s.circleEvent, 'reunion');
    assert.doesNotMatch(JSON.stringify(s), /nsim:|stopX|stopZ|peer|"at"|"last"/);
  }
  assert.match((await ms.chat(keys[0], at(4), '친한 이웃이 있어요?')).reply, /두 분을 또 만났어요/);
  assert.match((await ms.chat(keys[1], at(4), 'Are you here together?')).reply, /same two neighbors again/);
  // A participant may leave the hot cache while their chair is still
  // occupied. A live witness can confirm this exact break, not a past one.
  ms.demote(keys[0]);
  assert.equal(ms.snapshot(keys)[keys[1]].circleEvent, undefined);
  await visit(ms, 4, order, {}, 1);
  assert.equal(ms.snapshot(keys)[keys[0]].circleEvent, 'reunion');
  assert.match((await ms.chat(keys[0], at(4) + 1 / 60, '친한 이웃이 있어요?')).reply, /두 분을 또 만났어요/);
  await visit(ms, 4, order, {}, 4.9);
  assert.equal(ms.snapshot(keys)[keys[2]].circleEvent, 'reunion');
  await visit(ms, 4, order, {}, 5);
  for (const s of Object.values(ms.snapshot(keys))) {
    assert.equal(s.circle, 'known');
    assert.equal(s.circleEvent, undefined, 'the pair that opened the break is not a later conversation');
  }
  await visit(ms, 5, abc, { 1: { activity: 'transit' } });
  assert.notEqual(ms.snapshot(keys)[keys[0]].circle, 'together');
  assert.equal(choose(ms, 5).gatherings, undefined);
  await visit(ms, 21);
  assert.ok(keys.every(k => !ms.snapshot(keys)[k].circle));
}
// A hello takes a visit but leaves last unchanged. Only the two who
// actually talked on a later day have an update, until game midnight.
{
  const ms = await init(), pair = [1, 2], [a, b, c] = keys;
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings, 1);
  const before = relationship(ms.hot.get(a), b, at(3)).last;
  await visit(ms, 4, pair, { 1: { stopStart: at(4) - 2 / 60 } });
  assert.equal(choose(ms, 4).pairs, 1);
  assert.equal(ms.hot.get(a).encounter.at, at(4));
  assert.equal(relationship(ms.hot.get(a), b, at(4)).last, before);
  assert.equal(ms.snapshot(keys)[a].circleEvent, undefined);
  await visit(ms, 5, pair);
  assert.equal(choose(ms, 5).pairs, 1);
  const snap = ms.snapshot(keys);
  assert.equal(snap[a].circle, 'known');
  assert.equal(snap[a].circleEvent, 'catchup');
  assert.equal(snap[b].circleEvent, 'catchup');
  assert.equal(snap[c].circleEvent, undefined);
  assert.doesNotMatch(JSON.stringify(snap[a]), /nsim:|stopX|stopZ|peer|"at"|"last"/);
  assert.match((await ms.chat(a, at(5), '친구가 있어요?')).reply, /오늘은 그중 한 분이랑/);
  assert.match((await ms.chat(b, at(5), 'Do you know your neighbors?')).reply, /one of them today/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mind-circle-'));
  try {
    const file = path.join(dir, 'minds.jsonl');
    ms.save(file);
    for (const line of fs.readFileSync(file, 'utf8').trim().split('\n')) {
      const [, row] = JSON.parse(line);
      assert.equal(row.circle.length, 3);
      assert.ok(!('circleEvent' in row));
    }
    const next = make();
    assert.equal(next.load(file).loaded, 3);
    await visit(next, 5, [1], {}, 1);
    assert.equal(next.snapshot(keys)[a].circleEvent, 'catchup', 'no other mind needs to be loaded');
    next.socialTick(6 * 24 - 1 / 60, { maxPairs: 0 });
    assert.equal(next.snapshot(keys)[a].circleEvent, 'catchup');
    next.socialTick(6 * 24, { maxPairs: 0 });
    assert.equal(next.snapshot(keys)[a].circleEvent, undefined);
    assert.match((await next.chat(a, 6 * 24, 'Any neighbors?')).reply, /two neighbors recently/);
    await visit(next, 6);
    assert.equal(choose(next, 6).reunions, 1);
    assert.equal(next.snapshot(keys)[a].circleEvent, 'reunion');
    await visit(next, 6, [3], { 3: { activity: 'transit' } }, 1);
    assert.equal(next.snapshot(keys)[a].circleEvent, undefined, 'leaving ends the live reunion');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// A strained exchange cannot become an upbeat update about the group.
{
  const ms = await init();
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings, 1);
  for (const day of [4, 5]) {
    await visit(ms, day, [1, 2]);
    for (const i of [1, 2]) {
      const m = ms.hot.get(id(i));
      m.psyche.stress = true;
      m.psyche.na = 3.5;
      m.opinions.bike = m.opinions.local = i === 1 ? -0.6 : 0.6;
    }
    assert.equal(ms.socialTick(at(day), { eps: 0.45 }).pairs, 1);
    const s = ms.snapshot(keys)[id(1)];
    assert.equal(s.circle, 'known');
    assert.equal(s.circleEvent, undefined);
    if (day === 5) assert.equal(s.apart, true);
  }
}
console.log('mind-circle ok: introductions, consent, break, reunion, catch-up, privacy, expiry and cold restore');

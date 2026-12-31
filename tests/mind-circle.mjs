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
const citizen = i => [0, 5, 2, 6][i];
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

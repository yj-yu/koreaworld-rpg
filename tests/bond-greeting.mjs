import assert from 'node:assert/strict';
import { bondGreeting, finishFriendWalk, inviteOnFoot } from '../public/npc/bond-greeting.js';
const at = 1797242400000, day = 86400000;
const see = (last,fields = {},delay = 10) => bondGreeting({at,last,...fields},at+delay,'Mapo');
assert.equal(bondGreeting(undefined,at,'Mapo'),undefined);
assert.equal(see('accept',{},-1),undefined);
assert.equal(see('cheer',{need:'quiet'}),undefined);
assert.equal(see('keep',{greeted:true}),undefined);
assert.equal(see('accept',{},7*day),undefined);
assert.equal(see('invite',{plan:{place:'Songpa',at}}),undefined);
assert.equal(see('invite',{plan:{place:'Mapo',at}},day),undefined);
assert.ok(see('invite',{plan:{place:'Mapo',at}},day-1).line.includes('안부'));
assert.deepEqual(see('tease',{status:'hurt'},day),{quiet:true});
assert.deepEqual(see('space',{status:'cooling'},179999),{quiet:true});
assert.ok(see('space',{status:'cooling'},180000).line);
const offers = new Set(), memories = new Set();
for (const last of ['keep','accept','befriend','askQuiet','askJoke','askCheer']) {
  const offer = inviteOnFoot(see(last,{friends:true}));
  assert.equal(offer.event.walk,true);
  offers.add(offer.line);
  if (last.startsWith('ask')) memories.add(see(last,{friends:true,walked:true}).line);
  assert.equal(inviteOnFoot(see(last,{friends:true,walked:true})),undefined);
  const b = {at,last,friends:true,revision:4}, actor = {bondRevision:4};
  assert.equal(finishFriendWalk(b,actor,1),undefined);
  actor.bondRead = true;
  b.saidHi = true;
  assert.ok(inviteOnFoot(bondGreeting(JSON.parse(JSON.stringify(b)),at+20,'Mapo')), 'walking away leaves the invitation open');
  assert.equal(finishFriendWalk(b,{bondRevision:3,bondRead:true},1),undefined);
  assert.equal(finishFriendWalk({...b,greeted:true},actor,1),undefined);
  assert.ok(!b.walked);
  const reply = finishFriendWalk(b,actor,2);
  assert.equal(reply === '',last === 'askQuiet');
  assert.equal(actor.nodAt,last === 'askQuiet' ? 2 : undefined);
  if (last === 'askJoke') assert.match(reply,/휴대폰/);
  if (last === 'askCheer') assert.match(reply,/한 걸음씩/);
  assert.ok(b.walked && !b.greeted && actor.bondLeave);
  assert.equal(finishFriendWalk(b,actor,3),undefined);
  assert.equal(inviteOnFoot(bondGreeting(b,at+100,'Mapo')),undefined);
}
assert.equal(offers.size,6,'the reason for walking survives the invitation');
assert.equal(memories.size,3,'different kinds of support leave different memories');
assert.equal(see('later'),undefined);
assert.ok(!inviteOnFoot(see('space',{status:'cooling'})));
assert.ok(!inviteOnFoot(see('apology')));
const lines = new Set();
for (const last of ['apology','quiet','note','pass','cheer','joke','keep','accept','befriend']) {
  const b = {last,at}, other = {...b};
  const {line,event} = bondGreeting(b,at,'Mapo');
  assert.ok(line && !lines.has(line));
  lines.add(line);
  assert.equal(event.wave,['cheer','joke','keep','accept','befriend'].includes(last));
  // A closer speaker can take the bubble. Only a displayed greeting counts.
  assert.deepEqual(b,other);
  assert.equal(bondGreeting(b,at+100,'Mapo').line,line);
  event.bond.greeted = true;
  assert.equal(bondGreeting(JSON.parse(JSON.stringify(b)),at+200,'Mapo'),undefined);
  assert.ok(bondGreeting(other,at+200,'Mapo').line);
}
console.log('[PASS] Return greetings follow the actual reply, district, privacy, clock and visibility');

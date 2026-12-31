import assert from 'node:assert/strict';
import { createHouseholds } from '../public/npc/households.js';

const adult = id => ({
  uuid:'census:'+id, npc_id:id, age:28, marital_status:'미혼',
  sim:{pop:'census', agent:id, household_id:id}
});
const a = adult(1), b = adult(2), c = adult(3);
const life = createHouseholds();
const meal = (x,y,day) => life.complete(x,y,'nb',day,true);
const talk = (x,y,day) => life.complete(x,y,'nb',day,false);
const next = (day) => life.preview(a,b,'nb',day);
const restore = () => {
  const before = life.save();
  life.load(JSON.parse(JSON.stringify(before)));
  assert.deepEqual(life.save(),before);
};
for (let d = 0; d < 10; d++) talk(a,b,d);
assert.equal(life.save().friends.length,0);
meal(a,b,10);
meal(b,a,10);
assert.equal(next(11),null);
talk(a,b,11);
meal(b,a,11);
assert.equal(next(11),null);
restore();
const invitation = next(12);
assert.equal(invitation.stage,'dating');
assert.deepEqual(life.preview(b,a,'nb',12),invitation);
assert.equal(life.save().couples.length,0, 'walking away before a reply changes nothing');
assert.equal(life.complete(a,b,'nb',12,true,false),'friends', 'a scheduled meal must not imply consent');
meal(a,c,12);
assert.equal(talk(b,a,13),'dating');
restore();
assert.equal(meal(a,c,14),null);
assert.equal(meal(c,b,14),null);
assert.equal(next(14),null);
assert.equal(life.household(a.uuid),null);
meal(a,b,14);
meal(b,a,14);
assert.equal(next(20),null, 'one date is not enough');
meal(b,a,15);
assert.equal(next(19),null);
assert.equal(next(20).stage,'family');
assert.equal(life.household(a.uuid),null, 'proposal is still pending');
assert.equal(talk(a,b,20),'family');
assert.equal(next(21),null, 'a family can still have ordinary meals');
const home = {members:[a.uuid,b.uuid],formed:20,plan:'market'};
assert.deepEqual(life.household(b.uuid),home);
restore();
assert.equal(meal(c,b,21),null);
meal(b,a,21);
assert.match(next(22).lines[1],/설거지/);
talk(a,b,22);
assert.equal(life.household(a.uuid).plan,'kitchen');
assert.equal(talk(a,b,19),null);
restore();
assert.equal(life.complete(a,b,'fam',23,true),null);
assert.equal(life.complete(a,b,'sch',23,true),null);
for (const patch of [
  {age:19}, {age:undefined}, {age:NaN}, {syntheticChildCompanion:true},
  {marital_status:'배우자있음'}, {family_type:'부부 가구'}, {uuid:a.uuid},
  {sim:{...b.sim,household_id:1}}, {sim:{...b.sim,spouse_id:12}},
  {sim:{...b.sim,mother_id:1}}, {sim:{...b.sim,father_id:1}}, {sim:{...b.sim,nsim:true}}
]) {
  const altered = {...b,...patch};
  assert.equal(life.preview(a,altered,'nb',24),null);
  assert.equal(meal(altered,a,24),null);
}
const fresh = createHouseholds();
const sibling = n => ({...n,sim:{...n.sim,father_id:42}});
assert.equal(fresh.complete(sibling(a),sibling(b),'nb',1,true),null);
const sample = replica => ({uuid:'sim:local:'+replica,age:20,sim:{agent:0,replica,pop:'local'}});
assert.equal(fresh.complete(sample(0),sample(1),'cow',1,true),null);
assert.equal(fresh.complete(sample(0),sample(2),'cow',1,true),'friends');
for (let i=0; i<300; i++) fresh.complete(adult(i+5),adult(i+1000),'nb',1,true);
assert.equal(fresh.save().friends.length,64);
for (let i=0; i<49; i++) {
  const x = adult(i+5), y = adult(i+1000);
  for (const d of [2,3]) fresh.complete(x,y,'cow',d,true);
  fresh.complete(y,x,'cow',4,false);
}
assert.equal(fresh.save().couples.length,48);
assert.equal(fresh.preview(adult(53),adult(1048),'cow',5),null);
const [row] = life.save().couples;
fresh.load({version:1,couples:[null, {...row,plan:99}, {...row,formed:1}, row, {...row,b:c.uuid}]});
assert.equal(fresh.save().couples.length,1);
assert.equal(fresh.household(c.uuid),null);
assert.equal(fresh.household(a.uuid).plan,'kitchen');
console.log('Household consent, meal history, shared plans, family safety, and save limits passed');
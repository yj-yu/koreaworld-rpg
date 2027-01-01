// Deliberately small. Verify the actual fittings after any web edit even
// on builders without WebGL. The full costume and native tests are separate.
import assert from 'node:assert/strict';
import { knownFittings,skateBindings } from './skate-bindings.mjs';

for (const inline of [false,true]) {
  const {counts,people}=skateBindings(inline);
  assert.ok(people.length>0);
  const indices=counts.map(()=>[]);
  for (const person of people) {
    for (const group of Object.values(person)) {
      if (!Array.isArray(group)) continue;
      for (const [type,slots] of group.entries()) for (const slot of slots) {
        assert.equal(slot.type,type);
        indices[type].push(slot.index);
      }
    }
    assert.ok(knownFittings(person));
    for (const [key,kind] of [['face1',2],['suit0',0],['arm-1',1],['head0',1],['leg1',2],
      ['cap0',2],['skate-1',0]]) {
      const altered=structuredClone(person);
      altered[key][kind].push({});
      assert.ok(!knownFittings(altered));
    }
    assert.ok(!knownFittings({...person,bag0:[[],[],[]]}));
  }
  for (const [type,n] of counts.entries())
    assert.deepEqual(indices[type].sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i));
}
console.log('[PASS] Original ice and inline batch coverage, order and extra fittings');

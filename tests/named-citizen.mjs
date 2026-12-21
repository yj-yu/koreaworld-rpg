import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RECORDS, cleanName, newId, canResume, loadNamed, makeNamed, saveNamedLook } from '../public/npc/named-citizen.js';
import { citizenAvatar, lookFor } from '../public/npc/citizen-avatar.js';
import { setNpcTemplates, planAt } from '../public/npc/core.js';
import { swap, seedOf } from '../public/god/body.js';

const data = file => JSON.parse(readFileSync(new URL('../public/data/npc/' + file + '.json', import.meta.url)));
const { plans, plansRest, hikes = {}, hikesRest = {} } = data('routines');
setNpcTemplates(data('templates'));
const initial = () => data('seoul-citizens').citizens.map(n => ({ ...n, anchors: { ...n.anchors, ...(hikes[n.uuid] ? { hike: hikes[n.uuid] } : {}), ...(hikesRest[n.uuid] ? { hikeR: hikesRest[n.uuid] } : {}) }, planW: plans[n.uuid], planR: plansRest[n.uuid] })); // 산행 장소는 런타임(npc.js)처럼 routines.json hikes에서
const db = new Map(), ls = {
  getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, String(v)), removeItem: k => db.delete(k),
};
const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
try {
  const all = initial(), count = all.length, original = structuredClone(all);
  const point = { lat: 37.4812, lon: 126.9527 }, intent = { id: newId(), name: '한여름' }, look = { body: 'f', face: 3, colors: { top: '#876543' } };
  assert.equal(cleanName('<한여름>'), intent.name);
  assert.equal(canResume({ __spawnPick: point }, false), true);
  assert.equal(canResume({ __namedSpawn: intent, __spawnPick: point }, false), false);
  assert.equal(canResume({ __bootSpawn: {} }, false), false);
  assert.equal(canResume({}, true), false);
  const { citizen: c, saved, fresh } = makeNamed(all, intent, point, look, true);
  assert.ok(saved && fresh);
  assert.equal(c.displayName, intent.name);
  assert.equal(c.sex, '여자');
  assert.equal(c.plan, c.planR);
  assert.equal(c.uuid, intent.id);
  assert.equal(citizenAvatar(c).face, 3);
  assert.equal(lookFor(c, 'kr-office-f', 1, 1.6).c, 0x876543);
  assert.equal(makeNamed(all, intent, point, look, false).citizen, c);
  assert.equal(all.length, count + 1);
  assert.deepEqual(all.slice(0, count), original);
  const base = all.find(n => n.uuid === c.pattern);
  assert.notEqual(base.anchors.home, c.anchors.home);
  assert.notEqual(base.planW[0], c.planW[0]);
  for (const plan of [c.planW, c.planR]) {
    for (let i = 0; i < 1440; i++) {
      const row = planAt({ plan }, i / 60);
      assert.ok(row && c.anchors[row[3]]);
    }
    assert.equal(plan.at(-1)[1], 24);
  }
  swap(ls, base.uuid, () => seedOf(base));
  ls.setItem('seoulworld.quests.v1', JSON.stringify({ won: 123456 }));
  swap(ls, c.uuid, () => seedOf(c));
  swap(ls, base.uuid, () => seedOf(base));
  assert.equal(JSON.parse(ls.getItem('seoulworld.quests.v1')).won, 123456);
  saveNamedLook(c, { ...look, face: 8 });
  const second = makeNamed(all, { ...intent, id: newId() }, point, look, false).citizen;
  assert.notEqual(second.uuid, c.uuid);
  const reloaded = initial();
  loadNamed(reloaded);
  loadNamed(reloaded);
  assert.equal(reloaded.length, count + 2);
  const again = makeNamed(reloaded, intent, point, look, false);
  assert.equal(again.fresh, false);
  assert.equal(again.citizen.profile.face, 8);
  assert.deepEqual(again.citizen.plan, c.planW);
  assert.equal(second.profile.face, 3);
  assert.equal(ls.getItem('univ.passport.v1'), null);
  assert.equal(JSON.parse(ls.getItem(RECORDS)).length, 2);
  ls.setItem(RECORDS, '{');
  assert.equal(makeNamed(all, { ...intent, id: newId() }, point, look, false).saved, false);
  assert.equal(ls.getItem(RECORDS), '{');
} finally {
  if (old) Object.defineProperty(globalThis, 'localStorage', old);
  else delete globalThis.localStorage;
}
console.log('OK: named citizens, fresh and resumed identity, routines, wardrobe and wallet isolation');

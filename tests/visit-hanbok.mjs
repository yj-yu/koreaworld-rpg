// Hanbok rental: prices, how long a set stays on, whose body it is on, the saved avatar, and visitors round the palaces.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as R from '../public/visit/hanbok-core.js';
import { lookFrom } from '../public/people/wardrobe.js';
import { createHands } from '../public/interact/hands.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';

const H = 36e5, now = Date.UTC(2026, 11, 24, 3), kept = {};
// every set can be worn: the pieces exist for that body, and its look is that outfit and nothing else
for (const s of R.SETS) {
  for (const p of [...s.wear, s.shoes]) assert.ok(existsSync(new URL(`../public/people-packs/${p.split(' ')[0]}-${s.sex}.kpl`, import.meta.url)), `${p} for ${s.sex}`);
  for (const top of ['king', 'spacesuit', 'casual2']) { const mine = { body: s.sex, version: 2, ...(s.sex === 'm' && { head: `m-${top}-head`, top: `m-${top}-top` }), acc: { back: ['backpack', '#222222'], hat: ['cap', '#222222'], glasses: ['round', '#222222'] }, colors: { hair: '#222222' } }, before = JSON.stringify(mine), look = lookFrom(R.under(mine), { gear: { outfit: R.outfitOf(s) } });
    assert.equal(JSON.stringify(mine), before, 'the saved avatar is not touched'); assert.deepEqual(look.wear.map(w => w.name), s.wear.map(w => w.split(' ')[0])); assert.equal(look.shoes.name, 'gomusin'); assert.ok(!look.costume);
    assert.deepEqual(look.props.map(p => p.name).filter(n => !/^beard/.test(n)), ['glasses-round'], 'glasses stay, bag, cap and armour do not'); assert.equal(look.hair.colour, 0x222222); }
}
assert.ok(R.fits('f').length >= 4 && R.fits('m').length >= 2 && R.fits('f').some(s => s.warm) && R.fits('m').some(s => s.warm));
// prices and hours
assert.deepEqual(R.HOURS.map(h => R.price(h)), [15000, 20000, 35000]); assert.equal(R.price(2, R.setOf('warm-m')), 20000); assert.equal(R.lasts(2, 12), 2); assert.equal(R.lasts(0, 10), 10); assert.equal(R.lasts(0, 19), 4); assert.ok(R.isOpen(9) && !R.isOpen(20) && !R.isOpen(3));
// rented, worn by one body only, over by itself
R.rent(kept, { set: 'rose', hours: 2, h: 12, sex: 'f', body: 'me', now }); assert.equal(kept.on, now + 2 * H); assert.equal(R.worn(kept, 'me', now + H).id, 'rose'); assert.equal(R.worn(kept, 'someone', now), null); assert.equal(R.worn(kept, 'me', now + 2 * H), null);
assert.equal(R.settle(kept, 'me', now + H), false); assert.equal(R.settle(kept, 'someone', now + H), true); assert.equal(kept.on, 0); assert.equal(R.worn(kept, 'me', now), null); assert.equal(R.settle(kept, 'me', now), false); assert.equal(R.settle(undefined, 'me', now), false);
R.rent(kept, { set: 'indigo', hours: 4, h: 12, sex: 'm', body: 'me', now }); assert.equal(kept.n, 2); assert.ok(R.giveBack(kept) && !R.giveBack(kept));
// visitors: many in the palace, some in Bukchon, none elsewhere or at night, the same person always the same
const share = (x, z, sex, age, h) => { let n = 0; for (let i = 0; i < 4000; i++) if (R.passer('citizen-' + i, sex, age, x, z, h)) n++; return n / 4000; };
assert.ok(Math.abs(share(-100, -1400, 'f', 24, 13) - .62) < .04); assert.ok(share(-100, -1400, 'm', 24, 13) < .36); assert.ok(share(-100, -1400, 'f', 70, 13) < .1); assert.ok(share(400, -1600, 'f', 24, 13) < .3); assert.equal(share(3000, 2000, 'f', 24, 13), 0); assert.equal(share(-100, -1400, 'f', 24, 23), 0);
assert.deepEqual(R.passer('citizen-3', 'f', 20, -100, -1400, 13), R.passer('citizen-3', 'f', 20, -90, -1300, 11));
// the body and the street really read these rules,
const text = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'); assert.match(text('people/player.js'), /hanbok-core\.js/); assert.match(text('people/street.js'), /passer\(/); assert.ok(!/[\u2013\u2014\u00b7]/.test(text('visit/hanbok.js') + text('visit/hanbok-core.js')));
// the shops: four, each within 80 m of a real rental shop of the shop data, so that nobody finds one where there are none
const { SHOPS } = await import('../public/visit/hanbok.js'); assert.equal(SHOPS.length, 4); const real = [];
for (let a = -2; a < 3; a++) for (let b = -4; b < 0; b++) { const f = new URL(`../public/chunks/s_${a}_${b}.json`, import.meta.url); if (existsSync(f)) for (const s of JSON.parse(readFileSync(f, 'utf8'))) if (/한복/.test(s[4])) real.push(s); }
for (const s of SHOPS) assert.ok(real.some(q => Math.hypot(q[0] - s.x, q[1] - s.z) < 80), `a rental shop near ${s.x}, ${s.z}`);
// A rotated shop. Walk to the rack, a payment card and the return slot.
{
  const THREE = await import('three'), { makeKit } = await import('../public/visit/kit.js'), { create } = await import('../public/visit/hanbok.js');
  const scene = new THREE.Scene(), shop = SHOPS[1], pos = new THREE.Vector3(shop.x, 0, shop.z);
  const old = [globalThis.__game, globalThis.__god, globalThis.document];
  const ctx = new Proxy({}, { get:(o,k) => o[k] ?? (() => {}) });
  const K = makeKit({ THREE, scene, place:{ id:'hanbok' } });
  try {
    globalThis.document = { createElement:() => ({ getContext:() => ctx }) };
    globalThis.__god = { s:{}, sv() {} };
    const st = { pos, yaw:0, mode:'walk', onGround:true, walkPhase:0 }, debits = [];
    const g = globalThis.__game = { st, heightAt:() => 0, surfaceAt:() => 0, avatar:{ profile:{ body:'f' } },
      ensureQuests:async () => ({ stats:() => ({ won:100000 }), addWon:v => debits.push(-v) }),
      ensureSearch:async () => ({ visit:p => g.teleport(p[3], p[4]) }),
      teleport(x,z,_,options) { st.tpFrom = pos.clone(); pos.set(x,0,z); options?.onMove?.(); return true; } };
    K.person = async () => null;
    const m = create(K); g.visit = { get:id => id === 'hanbok' ? m : null };
    const [what,,[pin]] = THINGS.flatMap(t => t[1]).find(t => t[2]?.[0]?.[1] === 'hanbok');
    assert.ok(await goThing(g, what, pin));
    assert.equal(m.destination(), null); m.step(.6);
    for (let i = 0; i < 12 && !m.shops[1].mesh; i++) await new Promise(r => setTimeout(r, 8));
    const action = () => {
      const out = []; m.step(.6); m.near(pos.x, pos.z, out);
      for (const o of out) o.placeId = 'hanbok';
      return st.activityTrip.select(out);
    };
    K.hour = () => 12;
    const guide = action(); assert.match(guide.label, /꺼내기 위치로 이동/);
    await guide.run(); assert.match(action().label, /꺼내기$/);
    const follow = (hour, pattern) => {
      K.hour = () => hour; m.step(.6);
      const goal = m.destination(), out = []; assert.match(goal.label, pattern);
      pos.set(goal.x, 0, goal.z); m.near(pos.x, pos.z, out);
      assert.ok(out.some(q => q.label === goal.label && q.d <= q.r));
      return out[0];
    };
    follow(8, /9시/);
    await follow(12, /꺼내기/).run(); assert.ok(m.held);
    const price = R.price(2, R.setOf(m.held));
    const acts = [];
    g.life = { act:k => acts.push(k) };
    g.getPerson = () => ({ children:[{ userData:{ look:{ wear:[{ name:'jeogori' }] } } }] });
    await follow(12, /2시간 빌리기/).run(); assert.ok(m.wearing);
    delete g.getPerson;
    assert.deepEqual(acts, ['fun'], 'wearing the rental completes the activity');
    follow(12, /한복 돌려주기/); await follow(21, /반납함/).run();
    assert.deepEqual(debits, [price]); debits.length = 0;

    // After the app's first jump, the selected hanger and card must follow the
    // player's footsteps. A distant prompt must move only, never charge.
    g.hands = createHands({ st, keys:new Set(), velVec:new THREE.Vector3() });
    const prizes = [];
    K.reward = xp => prizes.push(xp);
    const stand = (x,z) => pos.set(shop.x + Math.cos(shop.yaw)*x + Math.sin(shop.yaw)*z, 0,
      shop.z - Math.sin(shop.yaw)*x + Math.cos(shop.yaw)*z);
    async function use(o) {
      const done = o.run();
      for (let i = 0; st.seat && i < 180; i++) st.seat(.05);
      assert.ok(!st.seat); await done;
    }
    K.hour = () => 12;
    for (const [i, set] of R.SETS.entries()) {
      g.avatar.profile.body = set.sex;
      assert.ok(await goThing(g, what, pin)); await use(action());
      stand(-1.93 + .37*i, 1.30);
      const take = action(); assert.equal(take.label, set.name + ' 꺼내기');
      if (i === 0) {
        stand(-1.93, 4);
        await use(take);
        assert.equal(m.held, null, 'an old action cannot walk back for a garment');
        stand(-1.93, 1.30);
        const earlier = action();
        st.tpFrom = pos.clone();
        await use(earlier);
        assert.equal(m.held, null, 'an old visit cannot take a garment');
        assert.ok(await goThing(g, what, pin)); await use(action());
      }
      await use(action()); assert.equal(m.held, set.id);
      const next = action(); assert.match(next.label, /빌리기/);
      if (next.label.endsWith('위치로 이동')) await use(next);
      assert.equal(debits.length, i);
      const n = i % R.HOURS.length, h = R.HOURS[n], won = R.price(h, set);
      const counter = () => stand(1.52 + .27*(n - 1), 1.31);
      counter(); const pay = action();
      assert.equal(pay.label, (h ? h + '시간' : '문 닫을 때까지') + ' 빌리기, ' + won.toLocaleString('ko-KR') + '원');
      if (set.warm) {
        stand(1.52, 3.5); await use(pay); assert.equal(debits.length, i);
        counter(); const wallet = g.ensureQuests;
        g.ensureQuests = () => { stand(1.52, 3.5); return wallet(); };
        await use(action()); assert.equal(debits.length, i); assert.equal(m.held, set.id);
        g.ensureQuests = wallet; counter();
      }
      await use(action()); assert.equal(m.wearing.id, set.id); assert.equal(K.kept.hours, h);
      await use(pay); assert.equal(debits.length, i + 1); assert.equal(debits[i], won);
      const back = action(), secondCopy = action();
      assert.equal(back.label, '한복 돌려주기');
      await use(back); assert.equal(m.wearing, null);
      await use(back); await use(secondCopy);
      assert.equal(prizes.length, i + 1, 'the same return slip can earn only one thank-you');
    }
    g.npc = { life:{ n:{ uuid:'first' } } };
    assert.ok(await goThing(g, what, pin)); await use(action()); await use(action());
    assert.ok(m.held); stand(1.52, 1.31);
    const stale = action(); assert.match(stale.label, /4시간 빌리기/);
    g.npc.life.n.uuid = 'next'; await use(stale); m.step(.6);
    assert.equal(m.held, null); assert.equal(debits.length, R.SETS.length);
    assert.deepEqual(acts, ['fun'], 'no second reward on return, cancelled rental or pending outfit');
    m.dispose(); assert.equal(m.destination(), null);
  } finally {
    K.clear(); [globalThis.__game, globalThis.__god, globalThis.document] = old;
  }
}
console.log(`visit-hanbok ok: ${R.SETS.length} sets, ${R.HOURS.map(h => R.price(h)).join(' / ')} won`);

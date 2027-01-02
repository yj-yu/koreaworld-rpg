// Palace tickets and the stamp booklet (public/visit/tickets-core.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../public/visit/tickets-core.js';

const at = (d, h = 12) => Date.parse(d + 'T00:00:00+09:00') + h * 36e5, S = (d, h, p) => C.ticketState(at(d, h), p);
// 2026-12-24 is a Thursday
let s = S('2026-12-24', 10, 'gyeongbokgung'); assert.equal(s.phase, 'open'); assert.equal(s.close, 17); assert.equal(s.last, 16); assert.equal(s.won, 3000); assert.equal(s.free, '');
assert.equal(S('2026-12-24', 16.2, 'gyeongbokgung').phase, 'last'); assert.equal(S('2026-12-24', 16.2, 'changdeokgung').phase, 'open', 'half an hour longer');
assert.equal(S('2026-12-24', 19, 'deoksugung').phase, 'open', 'evenings'); assert.equal(S('2026-12-24', 21, 'changgyeonggung').phase, 'after');
s = S('2026-12-24', 8, 'jongmyo'); assert.equal(s.phase, 'before'); assert.equal(s.next, at('2026-12-24', 9)); assert.equal(s.guided, true);
assert.equal(S('2026-12-25', 12, 'jongmyo').guided, false, 'free walk on Christmas');
// weekly closing days differ
for (const [p, d] of [['gyeongbokgung', '2026-12-22'], ['jongmyo', '2026-12-22'], ['changdeokgung', '2026-12-21'], ['changgyeonggung', '2026-12-21'], ['deoksugung', '2026-12-21']]) {
  assert.equal(S(d, 12, p).shut, 'weekly', p); assert.equal(S(d, 12, p).canEnter, false);
}
assert.equal(S('2026-12-20', 23, 'deoksugung').next, at('2026-12-22', 9), 'over the closed Monday');
// a holiday on the closing day: 2026-08-17 is the substitute Monday for Liberation Day
assert.equal(S('2026-08-17', 12, 'changdeokgung').shut, ''); assert.equal(S('2026-08-18', 12, 'changdeokgung').shut, 'moved'); assert.equal(S('2026-08-19', 12, 'changdeokgung').shut, '');
assert.equal(S('2026-08-18', 12, 'gyeongbokgung').shut, 'weekly', 'its own Tuesday stays');
// summer and winter
assert.equal(S('2026-07-01', 12, 'gyeongbokgung').close, 18.5); assert.equal(S('2027-01-02', 12, 'changdeokgung').close, 17.5); assert.equal(S('2027-02-03', 12, 'changdeokgung').close, 18); assert.equal(S('2027-02-03', 12, 'gyeongbokgung').close, 17);
for (const p in C.PALACES) for (let m = 1; m < 13; m++) assert.ok(S(`2027-${String(m).padStart(2, '0')}-15`, 12, p).close >= 17, p + m);
// free Wednesdays: every week at four of them, the last one of the month at Gyeongbokgung
assert.equal(S('2026-12-23', 12, 'deoksugung').free, 'culture'); assert.equal(S('2026-12-23', 12, 'gyeongbokgung').free, ''); assert.equal(S('2026-12-30', 12, 'gyeongbokgung').free, 'culture');
assert.equal(S('2026-09-09', 12, 'jongmyo').free, '', 'not before October'); assert.equal(S('2026-09-25', 12, 'gyeongbokgung').free, 'festival', 'Chuseok');
// who pays
s = S('2026-12-24', 10, 'changdeokgung');
assert.deepEqual(C.fareOf(s), { won: 3000, why: '' }); assert.deepEqual(C.fareOf(s, { age: 30, hanbok: true }), { won: 0, why: 'hanbok' });
assert.equal(C.fareOf(s, { age: 24 }).why, 'young'); assert.equal(C.fareOf(s, { age: 25 }).won, 3000); assert.equal(C.fareOf(s, { age: 64 }).won, 3000); assert.equal(C.fareOf(s, { age: 65 }).why, 'old');
// the game clock on the real date, also just after midnight
assert.equal(C.gameNow(at('2026-12-24', .5), 10), at('2026-12-24', 10)); assert.equal(C.gameNow(5, undefined), 5); assert.equal(C.clock(17.5), '17:30');
// tickets
let k = {}; const D = '2026-12-24'; assert.equal(C.show(k, 'deoksugung', D), ''); C.buyDay(k, 'deoksugung', D); assert.equal(C.show(k, 'deoksugung', D), 'day'); assert.equal(C.show(k, 'deoksugung', D), 'again');
assert.equal(C.show(k, 'deoksugung', '2026-12-25'), '', 'one day only');
k = {}; C.buyCombi(k, '2026-08-31'); assert.equal(C.show(k, 'jongmyo', D), 'combi'); assert.equal(C.holds(k, 'jongmyo', '2026-12-26'), '', 'once each'); assert.equal(C.combiLeft(k, D).length, 4);
assert.equal(C.combiLeft(k, '2027-02-27').length, 4); assert.equal(C.combiLeft(k, '2027-02-28').length, 0, 'six months'); assert.equal(C.show(k, 'gyeongbokgung', D, true), 'free'); assert.equal(C.combiLeft(k, D).length, 4, 'a free visit costs no part');
assert.ok(C.COMBINED.won < Object.values(C.PALACES).reduce((a, p) => a + p.won, 0));
// stamps
k = {}; const all = C.PAGES.flatMap(p => p.of); assert.equal(new Set(all).size, 14); let full = 0, r;
for (const id of all) { r = C.press(k, id, D, { tilt: .1234, ink: .8 }); assert.equal(r.first, true); full += r.full; }
assert.equal(full, 3); assert.equal(r.all, true); assert.equal(C.press(k, 'jongmyo', '2026-12-25').first, false); assert.deepEqual(k.stamps.jongmyo, [D, .12, .8]);
assert.equal(k.pass, '2027-01-23'); assert.equal(C.holds(k, 'jongmyo', '2027-01-23'), 'pass'); assert.equal(C.holds(k, 'jongmyo', '2027-01-24'), '');
// words and marks
const files = ['tickets.js', 'tickets-core.js'].map(f => 'public/visit/' + f).filter(f => fs.existsSync(f)); for (const f of files) assert.ok(!/[\u2014\u2013\u00B7]/.test(fs.readFileSync(f, 'utf8')), f);
// Exercise actual activity jumps, offers, hand contact, receipts, stamp book and the moving Jongmyo booth.
// Stand-ins are the graphics context, clear flat paving, the attendant's body and the wallet.
{
  const THREE = await import('three');
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const { createHands } = await import('../public/interact/hands.js'), { makeKit } = await import('../public/visit/kit.js');
  const [title, , options] = THINGS.flatMap(([, rows]) => rows).find(([name]) => name.includes('궁궐 입장권'));
  const pins = options.filter(pin => pin[3] === 'tickets');
  assert.equal(pins.length, 5);
  assert.deepEqual(options.filter(pin => pin[1] === 'guards'), [['광화문', 'guards']]);
  const env = ['document','window','innerWidth','innerHeight','devicePixelRatio','__game','__god','__i18n','setTimeout'];
  const old = env.map(key => globalThis[key]), real = Date.now;
  const ctx = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}) });
  const el = () => ({ children: [], classList:{ add() {}, contains() { return false; } }, style:{}, append() {}, setAttribute() {}, remove() {}, getContext: () => ctx });
  const pos = new THREE.Vector3(), st = { pos, mode:'walk', yaw:0, walkPhase:0, onGround:true };
  const scene = new THREE.Scene(), player = { uuid:'one', age:32 };
  let clock = 12, spent = 0, shift = false, rewards = 0;
  const collider = { addExtra() {}, removeExtra() {}, hits: p =>
    Math.hypot(p.x + 57, p.z + 1103) < 2.5 || shift && Math.hypot(p.x - 1449, p.z + 606) < 3.5 };
  function move(x,z,prepared=false,options) {
    st.tpFrom = [pos.x,pos.z,performance.now(),'travel',x,z];
    pos.set(x,0,z);
    // The real teleport gives the local trip its new origin before
    // awaiting scenery. A different trip must still release the hotkey.
    options?.onMove?.();
    return true;
  }
  const fun = [];
  const game = {
    life: { act: name => { if (name === 'fun') fun.push(player.uuid); } },
    st, scene, camera:new THREE.PerspectiveCamera(), npc:{ life:{ n:player } },
    hands:createHands({st,keys:new Set(),velVec:new THREE.Vector3()}), streamer:{ collider },
    heightAt: () => 0, surfaceAt: () => 0, clockH: () => clock,
    ensureSearch: async () => ({visit: row => move(row[3],row[4])}), teleport:move,
    ensureQuests: async () => ({ stats:() => ({ won:100000 }), addWon: d => { spent -= d; } }),
  };
  Object.assign(globalThis,{ window:globalThis, document:{ head:el(), body:el(), createElement:el, getElementById() {} },
    innerWidth:390, innerHeight:844, devicePixelRatio:1, __god:{ s:{}, sv() {} }, __game:game });
  const K = makeKit({ THREE,scene,place:{id:'tickets'} });
  K.person = async p => ({...p,y:0,step() {},leave() {}});
  let site;
  try {
    const { create } = await import('../public/visit/tickets.js');
    const english = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
    const timers = [], flush = () => timers.splice(0).forEach(fn=>fn());
    globalThis.setTimeout = fn => timers.push(fn);
    site = create(K); game.visit = {get: id => id === 'tickets' ? site : null};
    K.reward = () => { rewards++; };
    const tick = async (dt = 8) => { flush(); site.step(dt); flush(); await Promise.resolve(); };
    const pick = () => {
      const out = []; site.near(pos.x,pos.z,out);
      return st.activityTrip.select(out.map(o => ({ ...o, placeId:'tickets' })));
    };
    const press = async action => {
      assert.ok(action?.run);
      const job = action.run();
      for (let i=0; i<140 && st.seat; i++) { st.seat(.05); await Promise.resolve(); }
      assert.ok(!st.seat);
      await job;
    };
    const jump = async pin => { assert.ok(await goThing(game,title,pin)); await tick(); return pick(); };
    const follow = async () => {
      const a = pick(), trip = st.activityTrip;
      assert.equal(a?.icon,'📍');
      const moving = press(a);
      assert.ok(trip.pending(), 'the palace still owns input immediately after its own move');
      await moving;
      assert.ok(st.activityTrip && st.activityTrip !== trip, 'next palace action is attached');
      // Arrive in the first frame, while the previous ticket can still be visible.
      await tick(.05);
      return pick();
    };

    Date.now = () => at('2026-12-24');
    for (const pin of pins) {
      const id = Object.keys(C.PALACES).find(id => C.PALACES[id].name === pin[0]);
      const en = id === 'changdeokgung'; globalThis.__i18n = en ? {tr:s => english[s] ?? s} : null;
      const before = spent, price = C.PALACES[id].won, initial = fun.length;
      shift = id === 'jongmyo';
      const palace = site.palaces.find(p => p.id === id);
      let ticket = await jump(pin);
      if (shift) {
        assert.equal(ticket.icon,'📍', 'Jongmyo redirects to the relocated window');
        ticket = await follow();
      }
      assert.equal(ticket?.s, palace.windows[0], id);
      assert.ok(ticket.d < .02 && ticket.label.includes(price.toLocaleString('en-US')), ticket.label);
      assert.equal(spent,before);
      if (id === 'gyeongbokgung') {
        player.uuid = 'other'; await press(ticket); player.uuid = 'one';
        assert.equal(spent,before,'the window still belongs to the visitor who saw the price');
      }
      await press(ticket);
      assert.equal(spent,before+price);
      assert.equal(K.kept.day[id],'2026-12-24');
      await ticket.run();
      assert.equal(spent,before+price,'a stale ticket cannot charge twice');
      assert.ok(site.show.card);
      assert.equal(pick()?.icon,'📍','no dead time behind the ticket receipt');
      const show = await follow();
      assert.equal(site.show.card,null,'put away the receipt on arrival at the gate');
      assert.equal(show?.label,en?'Show your ticket':'표 보여 주기');
      await press(show);
      assert.equal(pick()?.icon,'📍','the torn ticket already points to the stamp');
      await tick(.05);
      assert.equal(K.kept.shown[id],'2026-12-24');
      const after = rewards;
      await show.run(); assert.equal(rewards,after);
      const stamp = await follow();
      assert.equal(site.show.card,null,'put away the torn ticket on arrival at the desk');
      if (id === 'gyeongbokgung') assert.ok(Math.hypot(stamp.s.X - stamp.s.x, stamp.s.Z - stamp.s.z) >= 2.5);
      assert.equal(stamp?.label,en?'Press the stamp':'기념 도장 찍기');
      assert.equal(fun.length,initial,'a fare and gate check are not stamps');
      if (id === 'gyeongbokgung') {
        const interrupted = stamp.run();
        assert.ok(st.seat);
        st.seat(.05);
        player.uuid = 'two';
        for (let i=0; i<140 && st.seat; i++) { st.seat(.05); await Promise.resolve(); }
        await interrupted;
        assert.equal(K.kept.stamps?.[id],undefined,'a change of player cancels the stamp');
        assert.equal(rewards,after);
        assert.equal(fun.length,initial);
        player.uuid = 'one';
      }
      await press(pick());
      assert.ok(K.kept.stamps?.[id]);
      assert.deepEqual(fun.slice(initial),['one'],'one new stamp, even on page completion');
      if (id === 'gyeongbokgung') {
        player.uuid = 'two'; flush();
        assert.equal(site.show.card,null,'the delayed page belongs to the stamp owner');
        player.uuid = 'one';
      } else {
        flush(); assert.ok(site.show.card);
      }
      await tick();
      const stale = stamp.run();
      assert.ok(!st.seat,'a stale prompt cannot start the hand again');
      await stale;
      assert.equal(fun.length,initial+1,'an old press cannot award the same stamp');
      assert.equal(pick()?.label,en?'Look at the stamp book':'도장 수첩 보기');
      await press(pick());
      assert.equal(fun.length,initial+1,'reading the stamp book never awards a stamp');
      await tick();
      await jump(pin); assert.equal((await follow()).icon,'📖');
      assert.equal(spent,before+price);
    }
    assert.equal(K.kept.pass,'2027-01-23');
    const total = spent;
    for(const pin of pins) {
      const id = Object.keys(C.PALACES).find(id => C.PALACES[id].name === pin[0]);
      Date.now = () => at(C.PALACES[id].shut===1?'2026-12-21':'2026-12-22');
      let closed = await jump(pin); if (closed?.icon==='📍') closed=await follow();
      assert.equal(closed.label,'매표소에 물어보기');
      await press(closed);
    }
    Date.now = () => at('2027-02-04');
    const changed = await jump(pins[0]); clock = 8;
    await press(changed); assert.equal(pick().label,'매표소에 물어보기');
    clock = 12;
    const abandoned = pick().run();
    st.tpFrom = {};
    for (let i = 0; i < 120 && st.seat; i++) st.seat(.05);
    await abandoned;
    assert.equal(spent, total, 'leaving before card contact cancels payment');
    player.age = 20;
    const freePath = await jump(pins[0]);
    assert.equal(freePath.icon,'📍','a qualifying visitor can bypass the window');
    assert.match(freePath.label,/검표원/);
    const windowOffers = [];
    site.near(pos.x,pos.z,windowOffers);
    const free = windowOffers.find(o => o.label === '무료 입장권 받기');
    assert.ok(free,'a visitor can still choose a paper ticket in person');
    player.age = 32; await press(free); assert.equal(spent,total,'a stale free offer must not charge');
    player.age = 20; await press(free); assert.equal(spent,total);
    assert.equal(K.kept.day.gyeongbokgung,'2027-02-04');

    // The combined ticket covers each palace once. Go through the real
    // attendant on free visits, then use that same ticket on a paying day.
    await tick();
    C.buyCombi(K.kept, '2027-02-18');
    for (const [day, age, hanbok, label] of [
      ['2027-02-19', 24, false, '신분증 보여 주기'],
      ['2027-02-20', 65, false, '신분증 보여 주기'],
      ['2027-02-21', 32, true, '한복 입고 들어가기'],
      ['2027-02-24', 32, false, '무료로 들어가기'],
    ]) {
      Date.now = () => at(day);
      player.age = age;
      globalThis.__god.s.visit.hanbok = { on: hanbok ? at(day, 13) : 0 };
      await jump(pins[0]);
      const gate = await follow();
      assert.equal(gate.label, label, day);
      await press(gate);
      assert.equal(K.kept.shown.gyeongbokgung, day);
      assert.deepEqual(K.kept.combi.used, [], day);
    }
    Date.now = () => at('2027-02-25');
    globalThis.__god.s.visit.hanbok.on = Date.now() + 1000;
    await jump(pins[0]);
    const inHanbok = await follow();
    assert.equal(inHanbok.label, '한복 입고 들어가기');
    Date.now = () => at('2027-02-25', 12.01);
    await press(inHanbok);
    assert.deepEqual(K.kept.combi.used, [], 'a stale free prompt must not redeem a ticket');
    const paid = pick();
    assert.equal(paid.label, '표 보여 주기');
    await press(paid);
    assert.equal(K.kept.shown.gyeongbokgung, '2027-02-25');
    assert.deepEqual(K.kept.combi.used, ['gyeongbokgung']);
    assert.equal(spent, total);

    // Losing the attendant's model must not strand a visitor who just paid.
    await tick();
    let loads = 0;
    const gestures = [];
    K.person = async p => ++loads === 1 ? null : { ...p, y:0, step() {}, leave() {},
      d:{ acts:{ start: name => gestures.push(name) } } };
    Date.now = () => at('2027-02-26');
    await press(await jump(pins[0]));
    await tick();
    const post = await follow();
    assert.equal(post.label, '표 보여 주기');
    player.uuid = 'other'; await press(post); player.uuid = 'one';
    clock = 8; await press(post); clock = 12;
    assert.equal(K.kept.shown.gyeongbokgung, '2027-02-25');
    await press(post);
    assert.equal(K.kept.shown.gyeongbokgung, '2027-02-26');
    assert.equal(spent, total + 3000);
    site.step(1);
    assert.equal(loads, 1, 'no retry every frame');
    await tick();
    assert.equal(loads, 2);
    Date.now = () => at('2027-02-27');
    C.buyDay(K.kept, 'gyeongbokgung', '2027-02-27');
    await press(pick());
    assert.deepEqual(gestures, ['nod', 'take'], 'recovered attendant receives the ticket by hand');
    assert.equal(K.kept.shown.gyeongbokgung, '2027-02-27');
    await tick();

    // A lasting failure is bounded. Neither leaving nor disposal may let
    // a late model take the place of a new attendant at the same gate.
    loads = 0;
    K.person = async () => { loads++; throw Error('model unavailable'); };
    Date.now = () => at('2027-02-28');
    C.buyDay(K.kept, 'gyeongbokgung', '2027-02-28');
    await jump(pins[0]); await follow();
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(loads, 3);
    assert.equal(pick().label, '표 보여 주기');
    let released = 0;
    for (const dispose of [false, true]) {
      const pending = Promise.withResolvers();
      loads = 0;
      K.person = () => { loads++; return pending.promise; };
      await jump(pins[0]); await follow();
      await tick();
      assert.equal(loads, 1, 'only one load in progress');
      if (dispose) { site.dispose(); site = null; }
      else { move(0, 0); await tick(); }
      pending.resolve({ leave: () => released++ });
      await Promise.resolve();
      assert.equal(released, dispose ? 2 : 1);
    }
  } finally {
    site?.dispose(); Date.now=real; env.forEach((key,i)=>{ globalThis[key]=old[i]; });
  }
}
console.log('visit tickets ok');

// 응급실(public/life/er-room.js, er-build.js): 병원비, 침대와 통로, 삼각형 수.
// Emergency room: the bill, the way from the bed past the cashier to the door, and what the room costs to draw.
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import * as THREE from 'three';
import { SERIOUS, feeOf, settle, WEAR } from '../public/life/er-room.js';
import { buildEr, BEDS, DOOR, DESK, W, D } from '../public/life/er-build.js';
import { findPath } from '../public/traffic-ext/emergency-crew.js';
import { inside } from '../public/life/stay-room.js';
import * as look from '../public/avatar/look.js';

// 병원비: 등급마다 다르고, 모자라면 나라가 먼저 내고 남는다. 빚은 다음에 함께 낸다
{ const fee = o => [1, 2, 3, 4, undefined, '지역응급의료센터'].map(grade => feeOf({ grade, name: '병원' }, o));
  assert.deepEqual(fee({ sick: true, hp: 100 }), [130000, 60000, 40000, 40000, 40000, 60000], '실려 온 사람');
  assert.deepEqual(fee({ hp: SERIOUS }), [220000, 100000, 40000, 40000, 40000, 100000], '걸어 들어온 가벼운 증상'); assert.deepEqual(fee({ hp: SERIOUS - 1 }), fee({ sick: true })); }
assert.deepEqual(settle(100000, 60000), { pay: 60000, owe: 0 }); assert.deepEqual(settle(25000, 60000), { pay: 25000, owe: 35000 }); assert.deepEqual(settle(0, 60000, 35000), { pay: 0, owe: 95000 }); assert.deepEqual(settle(1e6, 60000, 35000), { pay: 95000, owe: 0 });

const x = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const page = { createElement: () => ({ getContext: () => x }) }, R = buildEr(THREE, { full: [4, 6], mine: 1, name: '병원', D: page });
assert.ok(R.triangles() < 60000, `${R.triangles()} triangles`); assert.ok(R.group.children.length <= 5, '그리기 다섯 번');
const wall = (a, b) => Math.abs(a) > W / 2 - .28 || Math.abs(b) > D / 2 - .28 || inside(R.solid, a, b, .28), end = (from, to) => findPath(from, to, wall, { cell: .2, margin: 4, limit: 20000 })?.at(-1);
const pay = [DESK.x, DESK.z - .75];
for (const b of BEDS) { const s = [b.x - b.head * .3, b.z + .86]; assert.ok(!wall(...s), '침대 옆에 설 자리'); const p = end(s, pay); assert.ok(p && Math.hypot(p[0] - pay[0], p[1] - pay[1]) < .5, `침대 ${b.x}, ${b.z}에서 수납 창구까지`); }
{ const p = end(pay, DOOR); assert.ok(Math.hypot(p[0] - DOOR[0], p[1] - DOOR[1]) < .5, '수납 창구에서 문까지'); }
for (let i = 0; i < BEDS.length; i++) for (let k = i + 1; k < BEDS.length; k++) if (BEDS[i].head === BEDS[k].head) assert.ok(Math.abs(BEDS[i].z - BEDS[k].z) - .84 > 1.5, '병상 사이 1.5 m');
for (const k in WEAR) for (const id of ['a', 'b', 'c', 'd']) { const { profile, opts } = WEAR[k](look, id); assert.ok(profile.top && opts.gear.chest.includes('name')); }
R.dispose();

// 카드의 둘째 버튼: E는 내고 나가기, Q는 그냥 나가기. 둘째가 없는 카드에서는 Q가 아무 일도 하지 않는다
{
  const node = () => { const n = { dataset: {}, style: {}, on: {}, addEventListener: (t, f) => { n.on[t] = f; } }; return n; }, keys = [];
  const spans = [node(), node()], buttons = spans.map(t => Object.assign(node(), { querySelector: () => t })), a = node(), b = node();
  const box = Object.assign(node(), { setAttribute() {}, querySelector: q => ({ button: buttons[0], '.alt': buttons[1], strong: a, p: b })[q] });
  globalThis.document = { body: { append() {} }, head: { append() {} }, activeElement: null, createElement: t => t === 'div' ? box : node() }; globalThis.addEventListener = (t, f) => { if (t === 'keydown') keys.push(f); };
  const { card } = await import('../public/life/carried.js'), hit = code => { for (const f of keys) f({ code, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }); }; let L = '';
  card.show({ title: 'a', button: 'pay', onPress: () => { L += 'E'; }, alt: { button: 'run', run: () => { L += 'Q'; } } }); hit('KeyE'); hit('KeyQ'); hit('KeyW'); assert.equal(L, 'EQ'); assert.equal(buttons[1].hidden, false); assert.equal(spans[1].textContent, 'run');
  card.show({ title: 'b', button: 'pay', onPress: () => { L += 'E'; } }); hit('KeyQ'); assert.equal(L, 'EQ'); assert.equal(buttons[1].hidden, true); card.hide(); hit('KeyE'); hit('KeyQ'); assert.equal(L, 'EQ');

  // Switch players with a treatment/exit button still up, or while the
  // cashier awaits the wallet. A walk-in has no ambulance trip to cancel.
  const { switchTo, swap, ER_DEBT, STORE } = await import('../public/god/body.js');
  const { createCasualties } = await import('../public/life/casualties.js');
  const { createEr } = await import('../public/life/er-room.js');
  document.body.classList = { add() {}, remove() {}, toggle() {} };
  document.createElement = page.createElement; document.getElementById = () => box;
  const prior = globalThis.__koopCasualties;
  for (const action of ['skip', 'unpaid', 'walk-in', 'owe', 'retry', 'desk', 'balance', 'handoff', 'storage', 'defer', 'delayed', 'forced', 'recover', 'escort', 'blocked-id', 'other-tab', 'both-tabs', 'early-exit', 'rejoin', 'return-early']) {
    const ev = new EventTarget(), db = new Map(), charges = [], wanted = [];
    globalThis.addEventListener = ev.addEventListener.bind(ev); globalThis.dispatchEvent = ev.dispatchEvent.bind(ev);
    globalThis.removeEventListener = ev.removeEventListener.bind(ev);
    globalThis.localStorage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, String(v)), removeItem: k => db.delete(k) };
    const st = { mode: 'walk', pos: new THREE.Vector3() }, C = globalThis.__koopCasualties = createCasualties();
    let payNow, signal;
    globalThis.__game = { THREE, st, renderer: { render() {} }, getPerson: () => null, heightAt: () => 0,
      traffic: { wanted: { add: n => wanted.push(n) } },
      ensureQuests: () => new Promise(r => { payNow = () => r({ stats: () => ({ won: 200000 }), addWon: v => charges.push(v) }); }) };
    const walk = !['skip', 'unpaid'].includes(action), er = createEr();
    switchTo('a');
    if (action === 'other-tab') db.set(ER_DEBT, '60000');
    const ls = globalThis.localStorage, read = ls.getItem;
    if (action === 'blocked-id' || action === 'both-tabs') ls.getItem = k => {
      if (k === STORE) throw Error('permission denied');
      return read(k);
    };
    if (!walk) {
      const e = C.collapse({ who: 'player', key: 'player', pos: st.pos }); signal = e.rescue;
      assert.ok(C.claim(e.id, 'amb') && C.finish(e.id, 'amb', { away: true }));
    }
    C.setHp('player', 40);
    const onSave = () => getEventListeners(ev, 'koop:body-save'), count = onSave().length;
    const opening = er.arrive({ base: { name: '병원', grade: 2, x: 0, z: 0 }, by: walk ? 'walk' : 'ambulance', signal });
    if (action === 'early-exit') {
      // The seat already accepts E while the staff are still getting dressed.
      for (let i = 0; i < 32 && !er.stay?.tick; i++) await Promise.resolve();
      const first = er.stay;
      assert.ok(first?.tick);
      first.tick(.1);
      assert.equal(spans[0].textContent, '밖으로 나가기');
      hit('KeyE');
      await opening;
      assert.ok(first.over && !st.seat);
      assert.equal(onSave().length, count);
      assert.deepEqual(charges, []);
      continue;
    }
    assert.ok(await opening);
    const s = er.stay;
    assert.equal(onSave().length, count + 1);
    if (walk) { s.near = x => x === pay[0]; s.tick(.1); assert.equal(spans[0].textContent, '진료받기'); hit('KeyE'); }
    s.tick(.1); assert.equal(spans[0].textContent, '건너뛰기');
    if (action !== 'skip') {
      hit('KeyE'); s.tick(3); s.near = x => x === DOOR[0]; s.tick(.1);
      assert.equal(spans[0].textContent, '내고 나가기'); assert.equal(buttons[1].hidden, false);
      if (action === 'rejoin' || action === 'return-early') {
        db.set(ER_DEBT, '60000');
        swap(ls, 'b', () => ({ [ER_DEBT]: 9000 }));
        switchTo('b');
        assert.equal(db.get(ER_DEBT), '9000');
        if (action === 'return-early') switchTo('a');
        er.frame();
        assert.ok(s.over && !st.seat);
        if (action === 'rejoin') switchTo('a');
        dispatchEvent(new Event('pagehide'));
        assert.equal(db.get(ER_DEBT), '160000');
        assert.equal(onSave().length, count);
        continue;
      }
      if (['escort','blocked-id','other-tab','both-tabs'].includes(action)) {
        db.set(ER_DEBT, '60000');
        hit('KeyE');
        if (action === 'other-tab' || action === 'both-tabs') {
          ls.getItem = read;
          // Another tab replaced the live wallet without a local body-save event.
          swap(ls, 'b', () => ({ [ER_DEBT]: 9000 }));
          dispatchEvent(Object.assign(new Event('storage'), { key: ER_DEBT }));
        }
        if (action === 'escort') s.indoor().out();
        payNow(); await new Promise(r => setImmediate(r));
        assert.deepEqual([charges, wanted], [[], []], action);
        if (action !== 'escort') {
          assert.ok(!s.over); s.tick(.1);
          if (action === 'other-tab') assert.equal(b.textContent, '본인 부담 160,000원');
          assert.equal(spans[1].textContent, '나중에 내기'); hit('KeyQ');
          if (action === 'other-tab' || action === 'both-tabs') {
            dispatchEvent(new Event('pagehide'));
            assert.equal(db.get(ER_DEBT), '9000');
            swap(ls, 'a');
          }
          ls.getItem = read; dispatchEvent(new Event('pagehide'));
        }
        assert.ok(s.over);
        assert.equal(db.get(ER_DEBT), '160000', action);
        switchTo('me'); dispatchEvent(new Event('pagehide'));
        assert.equal(db.get(ER_DEBT), '0');
        switchTo('a'); assert.equal(db.get(ER_DEBT), '160000');
        assert.equal(onSave().length, count);
        continue;
      }
      if (['defer','delayed','forced','recover'].includes(action)) {
        db.set(ER_DEBT, '60000');
        const ls = globalThis.localStorage, write = ls.setItem;
        ls.setItem = (k,v) => { if (k === ER_DEBT) throw Error('storage full'); write(k,v); };
        if (action === 'forced') {
          st.seat = null;
          er.frame();
        } else {
          hit('KeyE');
          if (action === 'delayed') s.tick(8);
          else { payNow(); await new Promise(r => setImmediate(r)); }
          s.tick(.1);
          assert.equal(spans[1].textContent,'나중에 내기');
          hit('KeyQ');
          if (action === 'delayed') { payNow(); await new Promise(r => setImmediate(r)); }
        }
        assert.ok(!st.seat && s.over);
        assert.deepEqual([charges,wanted,db.get(ER_DEBT)],[[],[],'60000']);
        assert.throws(() => switchTo('b'), /Could not save/);
        ls.setItem = write;
        if (action === 'recover') {
          const again = createEr();
          assert.ok(await again.arrive({base:{name:'병원',grade:2,x:0,z:0},by:'walk'}));
          const visit = again.stay;
          visit.near = x => x === pay[0]; visit.tick(.1);
          assert.equal(spans[0].textContent,'갚기');
          hit('KeyE'); payNow(); await new Promise(r => setImmediate(r));
          assert.deepEqual(charges,[-160000]);
          visit.close();
        }
        switchTo('b');
        assert.equal(db.get(ER_DEBT),'0');
        switchTo('a');
        assert.equal(db.get(ER_DEBT),action === 'recover' ? '0' : '160000');
        assert.equal(onSave().length,count);
        continue;
      }
      if (action === 'handoff') {
        db.set(ER_DEBT, '60000');
        hit('KeyE'); assert.ok(payNow);
        switchTo('b');
        payNow(); await new Promise(r => setImmediate(r));
        er.frame();
        assert.ok(s.over && !charges.length && !wanted.length);
        assert.equal(onSave().length, count);
        assert.equal(db.get(ER_DEBT), '0');
        switchTo('a');
        assert.equal(db.get(ER_DEBT), '160000');
        continue;
      }
      if (action === 'storage') {
        const ls = globalThis.localStorage, write = ls.setItem, g = globalThis.__game;
        const bill = debit => async () => ({ stats: () => ({ won: 50000 }), addWon: debit });
        g.ensureQuests = bill(v => charges.push(v));
        const pay = async () => { s.tick(.1); hit('KeyE'); await new Promise(r => setImmediate(r)); };
        const held = amount => {
          assert.ok(!s.over && !charges.length && !wanted.length);
          assert.equal(db.get(ER_DEBT), amount);
          assert.equal(spans[0].textContent, '내고 나가기');
        };
        ls.setItem = (k,v) => { if (k === ER_DEBT) throw Error('no storage'); write(k,v); };
        hit('KeyQ'); held(undefined);
        await pay(); held(undefined);
        db.set(ER_DEBT, '60000');
        await pay(); held('60000');
        assert.throws(() => switchTo('b'), /save/); held('60000');
        ls.setItem = write;
        db.set(ER_DEBT, String(Number.MAX_SAFE_INTEGER));
        await pay(); held(String(Number.MAX_SAFE_INTEGER));
        db.set(ER_DEBT, '60000');
        g.ensureQuests = bill(() => false);
        await pay(); held('60000');
        g.ensureQuests = bill(() => { throw Error('wallet unavailable'); });
        await pay(); held('60000');
        // A different save listener stops a switch after billing succeeded.
        ev.addEventListener('koop:body-save', e => e.preventDefault(), { once:true });
        assert.throws(() => switchTo('b'), /save/); held('160000');
        g.ensureQuests = bill(v => charges.push(v));
        await pay();
        assert.ok(s.over);
        assert.deepEqual(charges, [-50000]);
        assert.equal(db.get(ER_DEBT), '110000');
        continue;
      }
      if (action === 'balance') {
        let wallet = 35000;
        globalThis.__game.ensureQuests = async () => ({ stats: () => ({ won: wallet }), addWon: v => { charges.push(v); wallet += v; } });
        s.near = x => x === pay[0]; s.tick(.1);
        hit('KeyE'); await Promise.resolve();
        assert.equal(db.get(ER_DEBT), '65000');
        s.tick(.1);
        assert.equal(spans[0].textContent, '갚기');
        wallet = 200000;
        hit('KeyE'); await Promise.resolve(); hit('KeyE'); await Promise.resolve();
        assert.deepEqual(charges, [-35000, -65000]);
        assert.equal(db.get(ER_DEBT), '0');
        s.close(); continue;
      }
      if (action === 'desk') {
        s.near = x => x === pay[0]; s.tick(.1);
        assert.equal(spans[0].textContent, '병원비 내기');
        globalThis.__game.ensureQuests = async () => ({ stats: () => ({ won: 200000 }), addWon: v => charges.push(v) });
        // A second touch can arrive before the next rendered card.
        hit('KeyE'); await Promise.resolve(); hit('KeyE'); await Promise.resolve();
        assert.deepEqual(charges, [-100000]);
        s.close(); continue;
      }
      if (action === 'owe') {
        hit('KeyQ');
        assert.equal(db.get(ER_DEBT), '100000');
        assert.deepEqual(wanted, [1]);
        switchTo('b');
        assert.equal(db.get(ER_DEBT), '0');
        switchTo('a');
        assert.equal(db.get(ER_DEBT), '100000');
        continue;
      }
      if (action === 'retry') {
        const g = globalThis.__game, open = g.ensureQuests;
        g.ensureQuests = async () => { throw Error('wallet offline'); };
        hit('KeyE'); await new Promise(r => setImmediate(r));
        assert.ok(!s.over && !charges.length);
        g.ensureQuests = open;
        s.tick(.1); hit('KeyE'); payNow(); await new Promise(r => setImmediate(r));
        assert.deepEqual(charges, [-100000]);
        assert.ok(s.over && !db.has(ER_DEBT));
        assert.equal(onSave().length, count);
        continue;
      }
      if (walk) { hit('KeyE'); assert.ok(payNow); }
    }
    const completed = s.job.cured, due = s.job.due;
    assert.equal(completed, action !== 'skip');
    switchTo('b'); C.setHp('player', 31);
    if (walk) { payNow(); await new Promise(r => setImmediate(r)); } else hit(action === 'skip' ? 'KeyE' : 'KeyQ');
    er.frame();
    assert.deepEqual([C.hp('player'), charges, wanted, db.get(ER_DEBT)], [31, [], [], completed ? '0' : undefined], action);
    assert.ok(!st.seat, action);
    switchTo('a');
    if (completed) assert.ok(due > 0);
    assert.equal(db.get(ER_DEBT), completed ? String(due) : undefined);
  }
  delete globalThis.__game; delete globalThis.localStorage; delete globalThis.dispatchEvent; globalThis.__koopCasualties = prior;
  delete globalThis.document; delete globalThis.addEventListener; delete globalThis.removeEventListener;
}
// Cancel while the renderer is still preparing its first frame. The delayed
// room cannot take the camera and seat after the player has gone elsewhere.
{
  const { openStay, staying } = await import('../public/life/stay-room.js');
  const st = { mode: 'walk', pos: new THREE.Vector3(3, 0, 0) }, button = { focus() {} };
  const panel = { setAttribute() {}, querySelector: k => k === 'button' ? button : {}, addEventListener() {}, showModal() {}, close() {}, remove() {} };
  const render = () => {}, renderer = { render, isWebGLRenderer: true, compile: () => [{}], properties: { get: () => ({ currentProgram: { isReady: () => false } }) } };
  const tick = () => new Promise(ok => setImmediate(ok)); let show, finish, freed = 0;
  const env = {
    HTMLDialogElement: class {}, window: new EventTarget(),
    __game: { THREE, st, renderer, camera: new THREE.PerspectiveCamera(), heightAt: () => 0, getPerson: () => null },
    document: { hidden: true, body: { append() {}, classList: { add() {}, remove() {}, toggle() {} } }, createElement: () => panel, getElementById: () => ({ setAttribute() {} }) },
    setTimeout(fn, ms) { if (!ms) queueMicrotask(fn); else if (ms > 1000) show = fn; else finish = fn; },
  };
  const old = Object.keys(env).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const enter = (ready, signal) => openStay({ ready, signal, kind: 'er', name: '병원', room: { group: new THREE.Mesh(), W: 2, D: 2, solid: [], dispose() { freed++; } }, start: { x: 0, z: 0 } });
  try {
    Object.assign(globalThis, env);
    const late = enter(); await tick(); show(); assert.equal(button.hidden, false); button.onclick();
    await assert.rejects(late, /called off/); st.pos.x = 800; finish(); await tick();
    assert.equal(st.pos.x, 800); assert.ok(!staying()); assert.ok(!st.seat); assert.equal(renderer.render, render); assert.equal(freed, 1);
    let ready;
    const occupants = enter(() => new Promise(resolve => { ready = resolve; })); await tick();
    show(); finish(); await tick(); assert.ok(st.seat); button.onclick();
    await assert.rejects(occupants, /called off/); st.pos.x = 810; ready(); await tick();
    assert.equal(st.pos.x, 810); assert.ok(!staying()); assert.ok(!st.seat); assert.equal(renderer.render, render); assert.equal(freed, 2);
    // Switching patients must release the loading dialog too, before
    // the old camera or shader callback has a chance to finish.
    const controller = new AbortController();
    const changing = enter(null, controller.signal);
    await tick(); const wasPending = finish;
    controller.abort();
    assert.equal(await Promise.race([changing.then(()=>false, e=>e.message==='called off'), tick().then(()=>false)]), true);
    st.pos.x = 820;
    const next = enter(); await tick(); finish(); const admitted = await next;
    wasPending(); await tick();
    assert.equal(staying(), admitted);
    assert.equal(st.pos.x, 820);
    assert.ok(admitted && st.seat); admitted.close(); assert.equal(renderer.render, render); assert.equal(freed, 4);
    // Preparing a room must not displace a new seat or teleport.
    for (const field of ['seat','tpFrom']) {
      const before = freed, lost = enter();
      await tick();
      const replacement = st[field] = {};
      st.pos.x += 10; const x = st.pos.x;
      finish();
      assert.equal(await lost, null);
      assert.equal(st[field], replacement);
      assert.equal(st.pos.x, x);
      assert.equal(renderer.render, render);
      assert.ok(!staying()); assert.equal(freed, before + 1);
      delete st[field];
    }
    const before = freed, travel = new AbortController();
    const last = enter(null, travel.signal); await tick(); finish();
    const current = await last;
    let closed = 0;
    current.onClose = () => closed++;
    travel.abort(); st.pos.x = 900;
    assert.equal(current.check(), false);
    current.close();
    assert.equal(st.pos.x, 900); assert.equal(closed, 1);
    assert.equal(freed, before + 1); assert.ok(!st.seat && !staying());
  } finally {
    for (const [k, d] of old) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
}
console.log('emergency room ok: bill, way out, size, second button');

// 물수제비(public/journey/skip-core.js, city-discovery.js checkSkip,skipNow,skipCard, quests.js J 카드):
// 물가를 걸을 때 Shift+K(또는 칸의 단추) 두 번: 힘 막대(1.2초 왕복) 꼭대기에 가까울수록 많이 튐(0~12), 비,눈이면 하나 덜. 자리마다 최고 기록, 새 기록이면 +XP
// Run: node tests/stone-skipping.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { power, skipsFor, nearWater, createSkips, SKIP_KEY, PERIOD, MAX_SKIPS, WIND_MAX_S, REC_XP } = await import('../public/journey/skip-core.js');

// 1. 규칙
assert.deepEqual([PERIOD, MAX_SKIPS, REC_XP, SKIP_KEY.code, SKIP_KEY.shift], [1.2, 12, 10, 'KeyK', true]);
assert.equal(power(0), 0); assert.ok(Math.abs(power(0.6) - 1) < 1e-9); assert.ok(Math.abs(power(0.3) - .5) < 1e-9); assert.ok(power(1.2) < 1e-9); assert.ok(Math.abs(power(1.8) - 1) < 1e-9);
assert.equal(skipsFor(1, () => 0), 10); assert.equal(skipsFor(1, () => .999), 12); assert.equal(skipsFor(.2, () => 0), 0, 'a low release is a plop');
assert.equal(skipsFor(1, () => 0, 1), 9, 'rough water: one fewer'); assert.equal(skipsFor(0, () => 0, 1), 0);
for (let q = 0; q <= 1.0001; q += .05) for (const r of [0, .5, .999]) { const n = skipsFor(q, () => r); assert.ok(Number.isInteger(n) && n >= 0 && n <= MAX_SKIPS); }
// 물가: 발밑은 땅, 10 m 안에 물. 물 위나 먼 곳은 아님
const river = (x, z) => z > 5;
assert.equal(nearWater(river, 0, 0), true); assert.equal(nearWater(river, 0, 8), false, 'standing in water'); assert.equal(nearWater(river, 0, -20), false, 'too far'); assert.equal(nearWater(null, 0, 0), false);
{
  const sv = {}, s = createSkips(sv, () => 0);
  assert.deepEqual(s.press('부산', 0), { wind: true }); assert.ok(Math.abs(s.winding(300) - .5) < 1e-9);
  const a = s.press('부산', 600);
  assert.deepEqual([a.n, a.rec, a.prev, a.best], [10, true, 0, 10]);
  assert.equal(s.winding(700), null);
  s.press('부산', 1000); const b = s.press('부산', 1100);
  assert.deepEqual([b.n, b.rec, b.best], [0, false, 10], 'a plop keeps the record');
  // 감고 오래 두면(6초 넘게) 처음부터
  s.press('부산', 5000); assert.deepEqual(s.press('부산', 5000 + WIND_MAX_S * 1000 + 1), { wind: true });
  s.press('seoul', 20000); s.press('seoul', 20300);
  assert.deepEqual(s.places(), [['부산', 10], ['seoul', 2]]);
  assert.equal(s.throws, 3); assert.deepEqual(sv.skips.best, { '부산': 10, seoul: 2 });
  const bad = { skips: { best: [3], throws: -2 } }; createSkips(bad); assert.deepEqual(bad.skips, { best: {}, throws: 0 });
}

// 2. 게임: 실제 city-discovery, 부산 물가(남쪽 5 m 너머가 물)
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let T = Date.parse('2026-12-14T15:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const keyL = new Set();
globalThis.addEventListener = (t, f) => { if (t === 'keydown') keyL.add(f); }; globalThis.removeEventListener = (t, f) => { if (t === 'keydown') keyL.delete(f); };
const [px, pz] = toXZ(35.1577, 129.0596);
const G = { st: { pos: { x: px, z: pz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { riding: null, agents: [] }, coverAt: (x, z) => (z > pz + 5 ? 3 : 1) };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const fun = [];
G.life = { act: name => fun.push(name) };
const { interruptVisitors } = await import('../public/lib/visitor.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-skip');
assert.ok(box, 'skip box made');
const key = (shift = true) => { let stop = false; const e = { code: 'KeyK', shiftKey: shift, preventDefault() {}, stopImmediatePropagation() { stop = true; } }; for (const f of [...keyL]) f(e); return stop; };
const before = keyL.size;
assert.equal(cd.checkSkip(px, pz), true, 'at the water edge');
assert.equal(keyL.size, before + 1, 'Shift+K is caught only at the water edge');
assert.ok(box.classList.contains('on') && box.innerHTML.includes('Shift+K 로 돌 던지기') && box.innerHTML.includes('data-skip'), box.innerHTML);
assert.equal(key(false), false, 'plain K is left alone');
const R0 = Math.random; Math.random = () => 0;
const oldContains = document.body.classList.contains;
document.body.classList.contains = name => name === 'mb-touch';
cd.checkSkip(px, pz);
assert.ok(!box.innerHTML.includes('Shift+K') && box.innerHTML.includes('막대가 꽉 차면 놓기를'));
document.body.classList.contains = oldContains;
assert.equal(key(), true); assert.ok(box.innerHTML.includes('한 번 더 누르면 놓기') && box.innerHTML.includes('class="bar"'));
T += 600; key();
assert.ok(box.innerHTML.includes('🪨 10번 튀었어요!'), box.innerHTML);
assert.equal(all.length, 1); assert.match(all[0], /^🪨 .+ 물수제비 새 기록: 10번 \+10 XP$/);
assert.deepEqual(paid, [[REC_XP, 0]]);
assert.deepEqual(fun, ['fun']);
assert.ok(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"skips"')))).skips.throws === 1);
// 단추(누리집 칸 누르기)도 같은 일: 낮게 놓으면 퐁당, 기록 그대로, 알림 없음
T += 5000; box.on.click({ target: { closest: () => true } }); T += 100; box.on.click({ target: { closest: () => true } });
assert.ok(box.innerHTML.includes('💦 퐁당!') && box.innerHTML.includes('이곳 최고 10번'), box.innerHTML);
assert.equal(all.length, 1);
assert.deepEqual(fun, ['fun'], 'a splash does not count');
T += 5000; key(); interruptVisitors(G.st); T += 600;
assert.equal(cd.skipNow(px, pz, T), null);
assert.equal(cd.skip.windStart, null);
assert.deepEqual(fun, ['fun'], 'a subway round trip ends the windup');
cd.checkSkip(px, pz);
// 비: 하나 덜
G.weather.mode = 'rain'; T += 5000; key(); T += 600; key(); assert.ok(box.innerHTML.includes('🪨 9번 튀었어요!'), box.innerHTML); G.weather.mode = 'clear';
assert.deepEqual(fun, ['fun', 'fun'], 'a shorter throw still skipped');
assert.equal(paid.length, 1);
// A one-metre strip of water admits the initial landing but cannot
// support a full hop. It must not award a record or entertainment.
const wide = G.coverAt;
G.coverAt = (x, z) => z > pz + 5 && z < pz + 6.5 ? 3 : 1;
T += 5000;
assert.ok(cd.skipNow(px, pz, T).wind);
T += 600;
const shallow = cd.skipNow(px, pz, T);
assert.equal(shallow.contacts.length, 1);
assert.equal(shallow.n, 0);
assert.equal(shallow.best, 10);
assert.equal(fun.length, 2);
assert.equal(paid.length, 1);
G.coverAt = wide;
T += 5000;
assert.ok(cd.skipNow(px, pz, T).wind);
const pendingCount = cd.skip.throws;
T += 600;
assert.equal(cd.skipNow(px + 12, pz, T), null);
assert.equal(cd.skip.throws, pendingCount);
assert.equal(cd.skip.windStart, null);
Math.random = R0;
// 운전 중, 물 위, 먼 곳: 칸 없음, 키 놓음
G.st.mode = 'drive'; assert.equal(cd.checkSkip(px, pz), false); assert.equal(keyL.size, before); assert.ok(!box.classList.contains('on'));
G.st.mode = 'walk'; assert.equal(cd.checkSkip(px, pz + 20), false); assert.equal(cd.checkSkip(px, pz - 40), false);
assert.equal(cd.skipNow(px, pz - 40), null);
const card = cd.skipCard();
assert.equal(card.title, '🏆 물수제비 (최고 10번)'); assert.equal(card.got, true); assert.ok(card.desc.includes('<small>최고 10번</small>'), card.desc);

// 2b. Drive the existing actor layer and a scaled, turned hand, without a WebGL context.
{
  const THREE = await import('three'), { createActor } = await import('../public/people/gestures.js');
  const host = new THREE.Group(), index = new THREE.Bone(), thumb = new THREE.Bone();
  host.position.set(px, .5, pz); host.rotation.y = -.43; host.scale.setScalar(.84);
  index.name = 'Index4R'; thumb.name = 'Thumb3R'; host.add(index, thumb);
  index.position.set(-.42, 1.32, -.2); thumb.position.set(-.45, 1.29, -.19);
  const frames = new Map(), scene = new THREE.Scene();
  let id = 0, target, waterQueries = 0;
  globalThis.requestAnimationFrame = f => (frames.set(++id, f), id);
  globalThis.cancelAnimationFrame = i => frames.delete(i);
  // Exercise the exact exports available to a lazy module in the shipped game.
  const gameThree = await import('../src/three-ns.js');
  Object.assign(G, { THREE: gameThree, scene, getPerson: () => host, velVec: new THREE.Vector3(),
    swim: { waterAt() { waterQueries++; return { S: .25 }; } }, hands: { look: p => { target = p; } } });
  function step(ms) {
    T += ms;
    const job = G.st.doing, pose = { scale: .84, w: 1, joint: () => [.10, .09, 0], foot() {}, spine(...v) { this.turn = v[1]; }, hips(...v) { this.shift = v[0]; },
      hand(s, v) { this[s] = v; }, shoulders() {}, head() {}, fingers(s, name, weight) { this.open = weight; } };
    if (job?.arg?.poseRide) {
      const actor = createActor();
      actor.start(job.do, { arg: job.arg, seconds: 1e9 });
      actor.step(.4)[0].run(pose);
    }
    const active = [...frames.values()]; frames.clear(); active.forEach(f => f());
    return pose;
  }
  const clean = () => { assert.equal(scene.children.length, 0); assert.equal(frames.size, 0); };
  const pinch = () => index.getWorldPosition(new THREE.Vector3()).lerp(thumb.getWorldPosition(new THREE.Vector3()), .35);
  // A visit seat or another gesture can take the hands before the next nearby scan.
  const throws = () => JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"skips"')))).skips.throws;
  const beforeBlocked = throws();
  for (const key of ['seat', 'bike', 'inTalk', 'doing', 'swimP', 'hands']) {
    G.st[key] = key === 'hands' ? ['umbrella'] : {};
    assert.equal(cd.checkSkip(px, pz), false, key);
    assert.equal(cd.skipNow(), null, key);
    T += 600;
    assert.equal(cd.skipNow(), null, key);
    delete G.st[key];
    clean();
  }
  assert.equal(throws(), beforeBlocked);
  cd.checkSkip(px, pz); clean();
  T += 5000; assert.ok(cd.skipNow().wind); assert.equal(G.st.doing.over, true);
  const stone = scene.getObjectByName('journey-skip-stone'), load = step(600);
  assert.ok(target.z > pz && load.shift < 0 && load.turn < 0 && load.R.off[2] < 0 && load.L.off[2] > 0);
  assert.ok(stone.position.distanceTo(pinch()) < 1e-7);
  const button = { disabled: false };
  box.querySelector = sel => sel === '[data-skip]' ? button : null;
  Math.random = () => 0; const result = cd.skipNow(); Math.random = R0;
  assert.equal(result.n, 10); assert.equal(paid.length, 1, 'score and reward are independent of the visual');
  const shot = G.st.doing;
  index.position.z = .22; step(200);
  // An extra touch during release used to pay out but replace the hand
  // and its projectile before even the first ripple.
  box.on.click({ target: { closest: () => true } });
  assert.equal(G.st.doing, shot, 'do not take a second pebble during the swing');
  assert.equal(cd.skip.windStart, null);
  assert.equal(button.disabled, true, 'wait for first contact');
  assert.equal(waterQueries, 0); assert.ok(stone.position.distanceTo(pinch()) < 1e-7);
  index.position.z = .31; thumb.position.z = .32;
  const release = step(20), origin = pinch();
  assert.ok(release.shift > 0 && release.turn > 0 && release.R.off[2] > 0 && !release.open);
  assert.ok(stone.position.distanceTo(origin) < 1e-7, 'launch from this frame of the scaled skeleton');
  const rings = scene.getObjectByName('journey-skip-ripples');
  assert.equal(rings.instanceMatrix.count, result.n + 1);
  const rim = rings.geometry.attributes.position;
  assert.equal(rings.geometry.index.count, 24 * 6, 'two triangles per segment, no filled centre');
  for (let i = 0; i < rim.count; i++) {
    const r = Math.hypot(rim.getX(i), rim.getZ(i));
    assert.ok(r > .879 && r < 1.001 && Math.abs(rim.getY(i)) < .002);
    assert.ok(rings.geometry.attributes.normal.getY(i) > .99, 'the ripple faces a camera above the water');
  }
  const follow = step(160);
  assert.ok(follow.R.off[0] < 0 && follow.open > .95 && stone.position.z > origin.z);
  assert.equal(key(), true);
  assert.equal(cd.skipNow(), null, 'do not interrupt the flight');
  assert.equal(scene.getObjectByName('journey-skip-stone'), stone);
  assert.equal(cd.skip.windStart, null);
  assert.equal(paid.length, 1);
  step(215); assert.equal(button.disabled, false);
  assert.equal(rings.count, 1); assert.equal(G.st.doing, null, 'locomotion resumes during skips');
  let disposed = 0;
  for (const item of [stone.geometry, stone.material, rings.geometry, rings.material]) item.addEventListener('dispose', () => disposed++);
  G.velVec.x = 1;
  assert.equal(cd.checkSkip(px, pz), false);
  assert.equal(scene.getObjectByName('journey-skip-ripples'), rings, 'walking after release keeps airborne skips');
  G.velVec.x = 0;
  step(4200); clean(); assert.equal(disposed, 4); assert.equal(waterQueries, 1);

  // A retry after the first impact need not wait for the final skip.
  assert.ok(cd.skipNow().wind); step(600);
  Math.random = () => 0; cd.skipNow(); Math.random = R0;
  step(220); step(380);
  assert.ok(scene.getObjectByName('journey-skip-ripples').count > 0);
  assert.ok(cd.skipNow().wind, 'next throw available at first contact');
  assert.equal(scene.getObjectByName('journey-skip-ripples'), undefined);
  step(100); cd.skipNow();
  assert.equal(button.disabled, true);
  const other = G.st.doing = { do: 'reach' }; step(20); clean();
  assert.equal(button.disabled, false, 'an interrupted swing frees the button');
  assert.equal(G.st.doing, other, 'do not clear a replacement action');
  T += 6100; cd.skipNow(); assert.equal(G.st.doing, other); clean();
  G.st.doing = null; T += 6100; cd.skipNow(); G.velVec.x = 2; step(25); clean();
  assert.equal(G.st.doing, null);
  G.velVec.x = 0;
  const interrupted = throws();
  T += 575; assert.ok(cd.skipNow().wind, 'walking cancels the windup before a second press can score');
  G.st.seat = () => true;
  T += 600;
  assert.equal(cd.skipNow(), null, 'taking a seat between presses cancels release');
  G.st.seat = null;
  assert.equal(throws(), interrupted);
  clean();
  cd.skipNow();
  const person = G.getPerson;
  G.getPerson = () => new THREE.Group();
  T += 600;
  assert.equal(cd.skipNow(), null, 'a different body cannot release the old hand before the next frame');
  assert.equal(throws(), interrupted);
  G.getPerson = person;
  clean();
  T += 6100; cd.skipNow(); step(6100); clean();
  cd.skipNow(); G.st.mode = 'drive'; cd.checkSkip(px, pz); clean(); assert.equal(G.st.doing, null);
  G.st.mode = 'walk';
  // Releasing must use the bar that started with this attempt. A frame
  // can cancel the previous grip before the next 500 ms shore check.
  {
    let html = box.innerHTML, barAt;
    Object.defineProperty(box, 'innerHTML', {
      get: () => html,
      set(s) { html = s; if (s.includes('class="bar"')) barAt = T; },
    });
    const press = touch => touch ? box.on.click({ target: { closest: () => true } }) : key();
    const saved = () => JSON.parse([...mem.values()].find(v => v.includes('"skips"'))).skips;
    Math.random = () => 0;
    G.npc = { life:{ n:{ uuid:'first' } } };
    for (const touch of [false, true]) for (const cause of ['move','body','timeout']) {
      document.body.classList.contains = name => touch && name === 'mb-touch';
      const n = throws();
      cd.checkSkip(px, pz); press(touch); step(170);
      if (cause === 'timeout') T += WIND_MAX_S * 1000 + 130; // no frame while hidden
      else {
        if (cause === 'move') G.velVec.x = 1;
        else { G.npc.life.n = { uuid:'next' + T }; G.getPerson = () => new THREE.Group(); }
        step(70); clean();
        assert.equal(cd.skip.windStart, null);
        assert.ok(!html.includes('class="bar"'), 'cancelled hand still says release');
        G.velVec.x = 0; G.getPerson = person;
        T += 60;
      }
      press(touch);
      assert.equal(throws(), n);
      assert.equal(barAt, T, 'fresh wind must restart even an identical CSS bar');
      step(200); cd.checkSkip(px, pz);
      assert.equal(barAt, T - 200, 'polling must not restart the bar');
      step(400); press(touch);
      assert.ok(html.includes('10번 튀었어요!'));
      const restored = createSkips({ skips:saved() });
      assert.equal(restored.windStart, null);
      assert.equal(restored.throws, n + 1);
      assert.equal(paid.length, 1, 'repeating the record is not a new record');
      step(220); step(4300); clean();
    }
    delete G.npc;
    document.body.classList.contains = oldContains;
    Math.random = R0;
  }
  // A target that moves forward does not mean the pebble actually leaves
  // along the hand's tangent. Check the last centimetres on the real rigs.
  const { personDouble, rigs } = await import('./helpers/person-double.mjs');
  const { createSkipThrow } = await import('../public/journey/skip-throw.js');
  for (const rig of Object.keys(rigs)) {
    const body = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig });
    const cast = createSkipThrow({ ...G, getPerson: () => body.obj, swim: null });
    const ray = { dx: 0, dz: 6 }, pos = name => body.joints[name].getWorldPosition(new THREE.Vector3());
    body.obj.position.set(px, 0, pz);
    cast.press(ray, { wind: true }, T);
    const job = G.st.doing, pebble = scene.getObjectByName('journey-skip-stone');
    assert.equal(pebble.visible, false, 'do not draw a pebble inside a pocket');
    body.acts.start(job.do, { arg: job.arg, seconds: 1e9 });
    const tick = ms => {
      T += ms; body.step(ms / 1000);
      const active = [...frames.values()]; frames.clear(); active.forEach(f => f());
      return pebble.position.clone();
    };
    tick(20); assert.equal(pebble.visible, false);
    tick(140); assert.ok(pebble.visible, 'the hand draws the pebble during windup');
    tick(220); tick(220);
    assert.ok(pos('Foot.L').z > pos('Foot.R').z + .1, 'brace on the lead foot');
    cast.press(ray, { n: 5, pw: 1 }, T);
    const before = tick(200), release = tick(10);
    const grip = pos('Index4.R').lerp(pos('Thumb3.R'), .35);
    assert.ok(release.distanceTo(grip) < 1e-6, 'follow the real pinch through release');
    const after = tick(10), angle = release.clone().sub(before).angleTo(after.sub(release));
    assert.ok(angle < Math.PI / 9, rig + ': no abrupt turn on release');
    cast.cancel(); body.dispose(); clean();
  }
  delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame;
}

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(cdSrc.includes('safe.checkFestPins(G.st.pos.x, G.st.pos.z); safe.checkSkip(G.st.pos.x, G.st.pos.z);'));
assert.ok(qs.includes('if (cd.skipCard) { const v = cd.skipCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/skip-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
assert.equal(tr(all[0]).replace(/^🪨 \S+ /, '🪨 X '), '🪨 X stone skipping record: 10 skips +10 XP');
assert.equal(tr('🪨 10번 튀었어요!'), '🪨 10 skips!');
assert.equal(tr('🏆 물수제비 (최고 10번)'), '🏆 Stone skipping (best 10)');
for (const s of ['Shift+K 로 돌 던지기', '한 번 더 누르면 놓기', '💦 퐁당!', '막대가 꼭대기일 때 놓아 보세요', '이곳 최고 10번', '최고 7번', '🪨 던지기', '🪨 놓기', '그 밖의 물가', '(새 기록)', '(10번 넘기면 완성)', '강가나 바닷가를 걸을 때 Shift+K 두 번: 막대가 꼭대기일 때 놓으면 많이 튀어요']) assert.ok(!/[가-힣]/.test(tr(s)), s + ' => ' + tr(s));

console.log(`[PASS] stone skipping: power bar ${PERIOD} s, 0 to ${MAX_SKIPS} skips by how near the top you let go (one fewer in rain or snow), best per place, +${REC_XP} XP on a new record; real city-discovery at a Busan water edge: box and Shift+K only at the edge, key and button both throw, toast only for a record, nothing when driving, on the water or far; J card; English`);
process.exit(0);

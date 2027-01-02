// The places of public/places (Hongdae, Seongsu, Itaewon, Gangnam ...): list, modules, shape builder. Run: node tests/places.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { activityNeeds } from '../public/life/life.js';
import { SITES } from '../public/places/sites.js';
import { shapes, underside } from '../public/places/shapes.js';
import { together } from '../public/places/garosu-gil-art.js';

globalThis.document ??= {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} }; // some modules look for them when they load
const dir = new URL('../public/places/', import.meta.url), src = f => readFileSync(new URL(f, dir), 'utf8');
{ // every site loads and can be built; ids are used in saves, so they stay unique
  assert.equal(new Set(SITES.map(s => s.id)).size, SITES.length);
  for (const s of SITES) {
    assert.ok(s.lat > 33 && s.lat < 38.7 && s.lon > 124.5 && s.lon < 131 && s.r >= 100 && s.r <= 800, s.id);
    assert.equal(typeof (await import(`../public/places/${s.id}.js`)).create, 'function', s.id);
  }
}
// Unknown effect names are ignored by life.act. A toast and XP can still look successful.
const { acts } = JSON.parse(src('../data/life.json'));
{ // Reaching the target on the scale earns fun per attempt. The three-stamp prize pays once.
  const { plan } = await import('../public/places/seongsu-popups-rice.js');
  const old = document.createElement, ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ width: 10, addColorStop() {} })) });
  document.createElement = () => ({ width: 0, height: 0, getContext: () => ctx });
  const rewards = [], K = {
    tr: s => s, cue() {}, say() {}, toast() {},
    reward(id, xp, effect) { rewards.push([id, xp, effect?.fx]); },
  };
  let pour = 1;
  const A = {
    hall: { move(x, z) { this.at = { x, z }; } }, say() {}, doing() {},
    until(ok, timeout) {
      if (timeout !== 3) game.key.run();
      return ok(timeout === 20 ? pour : 1);
    },
  };
  const game = plan(THREE, K, A, { low: true, hour: 14 }).test;
  document.createElement = old;
  Object.assign(game.st.stamps, { mill: 1, nap: 1 });
  await game.weigh.run();
  assert.deepEqual(rewards, []);
  pour = 3; // 510 g with the handle fully open.
  await game.weigh.run();
  await game.weigh.run();
  assert.equal(game.st.coin, 1);
  assert.deepEqual(rewards, [['weigh', 0, 'fun'], ['stamps', 45, undefined], ['weigh', 0, 'fun']]);
}
{ // Leaving before the prize is opened must not spend the only coin.
  const { capsuleGame } = await import('../public/places/seongsu-popups-hall.js');
  const rewards = [], st = { coin: 1 }, K = {
    times: () => 0, tr: s => s, cue() {}, toast() {}, say() {},
    reward(id, xp, effect) { rewards.push([id, xp, effect?.fx]); },
  };
  function visit() {
    const A = { hall: { move() {}, offer: (out, q) => out.push(q) }, doing() {}, pause() {} };
    const m = { yaw: 0, front: () => ({ x: 0, z: 0 }), turn() {}, drop() { this.out = true; }, take() { this.out = false; } };
    const offer = capsuleGame(K, A, m, st, ['공'], 'capsule');
    const next = () => { const out = []; offer(out); return out[0].run; };
    return { A, next };
  }
  const first = visit();
  for (let n = 0; n < 3; n++) await first.next()();
  first.A.pause = () => { first.A.closed = true; };
  await first.next()();
  assert.equal(st.coin, 1);
  assert.deepEqual(rewards, []);
  const second = visit();
  for (let n = 0; n < 3; n++) await second.next()();
  const take = second.next();
  await Promise.all([take(), take()]);
  await take();
  assert.equal(st.coin, 0);
  assert.deepEqual(rewards, [['capsule', 25, 'fun']]);
}
{ // A prize hits the chute now. Its pickup animation must not act on a later visit.
  const { createClaw, dollShape } = await import('../public/places/hongdae-play-games.js');
  const restore = [];
  function stub(obj, key, value) {
    const old = obj[key];
    restore.push(() => { if (old === undefined) delete obj[key]; else obj[key] = old; });
    obj[key] = value;
  }
  const node = () => ({ append() {}, remove() {}, setAttribute() {} });
  stub(document, 'createElement', node);
  stub(document, 'body', node());
  stub(document, 'getElementById', () => ({}));
  stub(globalThis, 'addEventListener', () => {});
  stub(globalThis, 'removeEventListener', () => {});
  const prizes = [], effects = [], debits = [];
  let owner = 0;
  const K = {
    THREE, g: { st: {} }, site: { id: 'hongdae-play' }, add: m => m, away: () => 0, ground: () => 0,
    pay(won) { debits.push([owner, won]); return true; },
    cue() {}, tr: s => s,
    hold(at, opts) {
      const who = owner;
      let active = true;
      return { get on() { return active && owner === who; }, stop() { if (active) { active = false; opts.onStop(); } } };
    },
    reward(id, xp, { fx }) { effects.push([owner, id, xp, fx]); },
  };
  const claw = createClaw(K, {
    band: { ding() {} }, m: { x: 0, y: 0, z: 0, yaw: 0 },
    geometry: dollShape(THREE), onWin: () => prizes.push(owner),
  });
  try {
    claw.tick(.01);
    function finish(won = true) {
      // One real body reaches the chute, or the claw opens empty.
      claw.B.length = won ? 1 : 0;
      if (won) Object.assign(claw.B[0], { x: -.22, z: .2, y: .35, vx: 0, vy: 0, vz: 0 });
      else Object.assign(claw.state, { ph: 'open', t: 1.51 });
      let resume;
      const wait = globalThis.setTimeout;
      try {
        globalThis.setTimeout = (fn, ms) => { assert.equal(ms, 900); resume = fn; };
        claw.tick(.01);
      } finally { globalThis.setTimeout = wait; }
      assert.equal(claw.state.ph, 'done');
      assert.equal(typeof resume, 'function');
      return resume;
    }
    await claw.play();
    const first = finish();
    claw.state.hold.stop();
    owner++;
    await claw.play();
    const second = claw.state;
    first();
    await Promise.resolve();
    assert.equal(claw.state, second);
    assert.deepEqual(prizes, []);
    assert.deepEqual(effects, [[0, 'claw', 40, 'fun']]);
    const pickup = finish();
    owner++; // A replaced seat can lose its callback before the next frame.
    pickup();
    await Promise.resolve();
    assert.deepEqual(prizes, []);
    assert.deepEqual(effects.at(-1), [1, 'claw', 40, 'fun']);
    assert.equal(claw.playing, false);
    await claw.play();
    const live = finish();
    live();
    await Promise.resolve();
    assert.deepEqual(prizes, [2]);
    assert.equal(effects.length, 3);
    assert.equal(claw.playing, false);

    // A new visitor must not buy the previous visitor's retry.
    await claw.play();
    K.ask = async () => { owner++; return 0; };
    const retry = finish(false);
    retry();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(claw.playing, false);
    assert.equal(owner, 3);
    assert.deepEqual(debits, [[0, 1000], [1, 1000], [2, 1000], [2, 1000]]);
    assert.equal(effects.length, 3);
  } finally {
    claw.dispose();
    for (const reset of restore.reverse()) reset();
  }
}
{ // A valid effect such as the coffee boost can still be wrong for a finished game.
  const games = {
    'hongdae-play-busk': ['busk'],
    'hongdae-play-games': ['claw', 'tag', 'dance', 'dance-try'],
    'seongsu-popups-scent': ['mix', 'mirror'],
    'seongsu-shoes': ['pair', 'shine'],
  };
  for (const [file, ids] of Object.entries(games)) {
    const calls = new Map(Array.from(src(file + '.js').matchAll(/\bK\.reward\(\s*['"]([\w-]+)['"]([^;]*)/g),
      ([, id, args]) => [id, args.match(/\bfx\s*:\s*['"]([\w-]+)/)?.[1]]));
    for (const id of ids) assert.equal(acts[calls.get(id)]?.[0]?.fun, 15, file + '/' + id);
  }
}
{ // The slide pays for a landing, never for climbing on or getting up early.
  const { playgroundSlide } = await import('../public/places/hongdae-play.js');
  const pos = new THREE.Vector3(), rewards = [];
  const slide = playgroundSlide({
    g: { st: { pos } }, onFoot: () => true, ground: () => 4, cue() {},
    hold(at, { onStop }) { return { on: true, stop() { this.on = false; onStop(); } }; },
    reward(id, xp, effect) { rewards.push([id, xp, effect?.fx]); },
  }, 4, () => false);
  slide.prompt.run();
  slide.tick(2.3);
  slide.stop();
  slide.tick(.2);
  assert.deepEqual(rewards, []);
  assert.equal(pos.length(), 0);
  slide.prompt.run();
  slide.tick(2.3);
  assert.deepEqual(rewards, []);
  slide.tick(.2);
  slide.tick(.2);
  assert.equal(pos.y, 4);
  assert.deepEqual(rewards, [['slide', 20, 'fun']]);
}
{
  const missing = [];
  for (const file of readdirSync(dir).filter(f => f.endsWith('.js'))) {
    for (const [, fx] of src(file).matchAll(/\bfx\s*:\s*['"]([\w-]+)['"]/g)) {
      if (!Object.hasOwn(acts, fx)) missing.push(file + ' -> ' + fx);
    }
  }
  assert.deepEqual(missing, [], 'place effects missing in life.json');
}
{ // nothing of the page renderer may be patched in: both renderers run these places
  for (const f of readdirSync(dir)) assert.ok(!/onBeforeCompile|ShaderMaterial|npc\.meshes/.test(src(f)), f);
}
{ // a place that waits for the city must wait as long as it takes, or it stays empty on a slow connection
  for (const id of ['bongeunsa-yard', 'garosu-gil', 'haebangchon', 'seongsu-popups']) assert.ok(!/for \(let i = 0; i < \d+ && [^;]*K\.closed[^;]*;/.test(src(id + '.js')), id);
}
{ // the mirror of the scent shop: a picture drawn on WebGPU starts with its top row, one drawn on WebGL with its bottom row
  const { mirror } = await import('../public/places/seongsu-popups-hall.js');
  const [gl, gpu] = [false, true].map(isWebGPURenderer => mirror(THREE, { g: { renderer: { isWebGPURenderer } } }, { group: new THREE.Group() }, 0, 0, 0, 2, 1, () => true).mesh.geometry.attributes);
  for (let i = 0; i < 4; i++) {
    assert.equal(gl.uv.getY(i), gl.position.getY(i) > 0 ? 1 : 0, 'WebGL: the head is up'); assert.equal(gpu.uv.getY(i), 1 - gl.uv.getY(i), 'WebGPU: the head is up');
    assert.equal(gpu.uv.getX(i), gl.uv.getX(i), 'left and right stay as in a mirror');
  }
}
{ // parts, left out triangles and the joined sheets
  const S = shapes(THREE); S.box(0, 0, 0, 1, 1, 1, '#ffffff'); assert.equal(S.triangles, 12);
  S.unseen = underside; S.box(0, 0, 0, 1, 1, 1, '#ffffff'); assert.equal(S.triangles, 22);
  const A = shapes(THREE).face(0, 0, 0, 1, 1, 0, [0, 0, 1, 1]), B = shapes(THREE).face(0, 0, 1, 1, 1, 0, [0, 0, 1, 1]), g = together(THREE, A, B), u = g.attributes.uv;
  assert.equal(g.index.count, 12); assert.equal(Math.max(...g.index.array), 7);
  for (let i = 0; i < 8; i++) assert.ok(i < 4 ? u.getX(i) >= .5 : u.getX(i) <= .5);
}
{ // the Maitreya of Bongeunsa stands west of the main hall, not behind it
  const m = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url), 'utf8')).meta.find(q => q.id === 'bongeunsa'), p = m.coll.find(c => c.pts);
  assert.ok(p && p.pts.every(([x]) => x < -90) && m.r > 100);
}
{ // every place can be found in the search, the random trip and the daily destination, with a view on arrival
  const { jumpSpots } = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url), 'utf8')), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
  for (const s of SITES) {
    const near = jumpSpots.filter(([, , lon, lat, yaw]) => Number.isFinite(yaw) && Math.hypot((lon - s.lon) * 88237, (lat - s.lat) * 110950) < s.r * .8);
    assert.ok(near.some(([name]) => en[name]), s.id);
  }
}
{ // the fair in the COEX hall: small enough for phones, everything offered can be reached, the wheel stops at the prize under its pointer
  const { plan, under, STANDS, today } = await import('../public/places/coex-hall-fair.js'), ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ width: 10, addColorStop() {} })), set: (o, k, v) => (o[k] = v, true) });
  const old = document.createElement; document.createElement = () => ({ width: 0, height: 0, getContext: () => ctx });
  const K = { reward() {}, cue() {}, toast() {}, say() {}, tr: s => s }, A = { close() {}, tick() {}, hall: null }, P = plan(THREE, K, A, { low: true, hour: 14 }); document.createElement = old;
  let sheets = new Set(), tris = 0; P.group.traverse(m => { if (m.isMesh) { sheets.add(m.material.map); tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; } });
  assert.equal(sheets.size, 1); assert.ok(tris < 15000, tris); assert.equal(P.hit(P.start.x, P.start.z), false);
  for (const q of P.test.near) if (q.label !== '앉아 보기') assert.equal(P.hit(q.x, q.z), false, q.label); // a chair is sat on, not walked to
  for (const q of P.people) assert.ok(Math.abs(q.x) < 16 && q.z > 0 && q.z < 45);
  assert.equal(Object.keys(STANDS).length, 6); assert.equal(under(0), 0); assert.equal(under(-Math.PI / 4), 1); assert.equal(under(Math.PI / 4 + 40 * Math.PI), 7); assert.equal(today().spun, 0);
  // Leaving during the final press cannot mark the card. A new craft still counts on a repeat visit.
  const press = P.test.near.find(q => q.label === '도장 새기기'), fun = [];
  K.ask = async () => 0;
  K.reward = (id, xp, effect) => fun.push([id, xp, activityNeeds(acts, effect.fx, effect).fun]);
  Object.assign(A, { hall: { move() {} }, doing() {}, say() {}, pause(s) { if (s === 1.2) A.closed = true; } });
  await press.run();
  assert.deepEqual(fun, []);
  assert.equal(P.test.st.got.size, 0);
  A.closed = false;
  A.pause = async () => true;
  await press.run();
  await press.run();
  assert.deepEqual(fun, [['stamp', 25, 15], ['stamp', 25, 15]]);
  assert.equal(P.test.st.got.size, 1);
}
{ // lamp light on the ground belongs to a place that exists
  const { POOLS } = await import('../public/places/pools.js');
  for (const id in POOLS) assert.ok(SITES.some(s => s.id === id) && POOLS[id].list.every(q => q.every(Number.isFinite)), id);
}
{ // Hopscotch drives the position for part of each jump. It must let go before moving a new visitor.
  const { create } = await import('../public/places/itaewon-hill.js');
  const { HOP, step } = await import('../public/places/itaewon-yard.js');
  const st = { mode: 'walk', pos: new THREE.Vector3(HOP.x, 62, HOP.z - .7) }, npc = { life: { n: { uuid: 'a' } } };
  const game = { st, npc, hands: { carry: () => assert.fail('hopscotch changed a held object') }, streamer: { isChunkLoaded: () => true } }, rewards = [];
  const ground = { hasRoad: () => true, hits: () => false, kindAt: () => 1 };
  const saved = [document.createElement, document.getElementById, document.body, globalThis.window];
  document.createElement = () => ({ getContext: () => null, setAttribute() {}, remove() {} });
  document.getElementById = () => true;
  document.body = { append() {} };
  globalThis.window = { __game: game };
  const payments = [], deliveries = [];
  let town;
  try {
    town = await create({
      g: game, THREE, coll: () => ground, ground: () => 62, add: o => o, solid: a => a,
      tr: x => x, fill: x => x, hour: () => 18, dark: () => 0, onFoot: () => st.mode === 'walk',
      cue() {}, toast() {}, away: p => Math.hypot(p.x - st.pos.x, p.z - st.pos.z),
      prompt(out, q) { if (this.away(q) < q.r) out.push(q); },
      async reward(id, xp, effect) {
        if (id === 'lamp') deliveries.push([npc.life.n.uuid, xp, effect.won, activityNeeds(acts, effect.fx, effect).fun]);
        else rewards.push([npc.life.n.uuid, id, xp, activityNeeds(acts, effect.fx, effect).fun]);
        return { first: true };
      },
      async ask() { return 2; }, times: () => deliveries.length,
      async pay(price, { valid, paid }) {
        assert.ok(valid());
        const id = npc.life.n.uuid;
        payments.push([id, price]);
        if (id === 'c') return false;
        paid();
        return true;
      },
    });
    const advance = async dt => { town.tick(dt); await new Promise(r => setImmediate(r)); };
    const pick = label => {
      const out = [];
      town.near(st.pos.x, st.pos.z, out);
      const q = out.find(a => a.label === label);
      assert.ok(q, label);
      q.run();
    };
    await advance(.02);
    const start = async () => {
      pick('사방치기 하기');
      pick('다음 칸으로 뛰기');
      await advance(.02);
      assert.ok(town.test.job.hop);
    };
    for (const change of ['body', 'teleport', 'step away', 'drive']) {
      st.pos.set(HOP.x, 62, HOP.z - .7);
      await start();
      await advance(.08);
      if (change === 'body') npc.life.n.uuid = 'b';
      if (change === 'teleport') st.tpFrom = [];
      if (change === 'step away') st.pos.x += 12;
      if (change === 'drive') st.mode = 'drive';
      const stale = [];
      town.near(st.pos.x, st.pos.z, stale);
      assert.ok(!stale.some(q => q.label === '다음 칸으로 뛰기'), change);
      const before = st.pos.clone();
      await advance(.06);
      assert.deepEqual(st.pos, before, change);
      assert.equal(town.test.job, null);
      assert.deepEqual(rewards, []);
      st.mode = 'walk';
    }
    st.pos.set(HOP.x, 62, HOP.z - .7);
    await start();
    pick('다음 칸으로 뛰기');
    await advance(.1);
    assert.equal(town.test.job, null, 'second press in the air');
    assert.deepEqual(rewards, []);
    await start();
    for (let i = 0; i < HOP.beats.length; i++) {
      for (let f = 0; f < 4; f++) await advance(.1);
      assert.equal(st.pos.z, step(i).z);
      pick('다음 칸으로 뛰기');
      await advance(.02);
    }
    assert.deepEqual(rewards, []);
    for (let f = 0; f < 7; f++) await advance(.1);
    assert.equal(town.test.job, null);
    assert.equal(st.pos.z, HOP.z - .7);
    assert.deepEqual(rewards, [['b', 'hop', 40, 30]]);

    // A purchase and a job for a fee can both be waiting at the same shop.
    const original = { label: 'station' };
    game.map = { dest: original };
    game.camera = new THREE.PerspectiveCamera();
    game.hands = { async do() { return true; }, carry() {} };
    st.pos.set(1410, 62, 3615);
    for (let i = 0; i < 6; i++) await advance(.5);
    const { buyer, van } = town.test.marks;
    const move = p => st.pos.set(p.x, p.y, p.z);
    const getLamp = async label => { move(buyer); pick(label); await advance(.1); };
    const deliver = async () => {
      assert.equal(game.map.dest.x, van.x);
      move(van); pick('차에 싣기');
      await advance(.1); await advance(3);
      assert.equal(game.map.dest, original);
    };
    await getLamp('앤틱 램프 흥정하기');
    assert.equal(game.map.dest.x, van.x);
    npc.life.n.uuid = 'c';
    move(van);
    const other = [];
    town.near(van.x, van.z, other);
    assert.ok(!other.some(a => a.label === '차에 싣기'));
    await advance(.1);
    assert.equal(game.map.dest, original);
    assert.deepEqual(deliveries, []);

    await getLamp('앤틱 램프 흥정하기');
    st.pos.x += 80;
    await advance(.1);
    assert.equal(game.map.dest, original);
    await getLamp('램프 들기');
    assert.deepEqual(deliveries, [], 'no reward on pickup or return');
    await deliver();
    assert.deepEqual(deliveries, [['c', 40, 5000, 15]]);
    npc.life.n.uuid = 'b';
    let release;
    game.hands.do = () => new Promise(done => { release = done; });
    await getLamp('램프 들기');
    assert.equal(game.map.dest, original);
    st.tpFrom = [];
    await advance(.1);
    game.hands.do = async () => true;
    await getLamp('램프 들기');
    const destination = game.map.dest;
    release(true);
    await advance(.1);
    assert.equal(game.map.dest, destination, 'old hand animation replaced a new route');
    await deliver();
    assert.deepEqual(deliveries, [['c', 40, 5000, 15], ['b', 40, 0, 15]]);
    assert.deepEqual(payments, [['b', 48000], ['c', 48000]]);
  } finally {
    town?.dispose();
    for (const [i, [obj, key]] of [[document, 'createElement'], [document, 'getElementById'], [document, 'body'], [globalThis, 'window']].entries()) {
      if (saved[i] === undefined) delete obj[key]; else obj[key] = saved[i];
    }
  }
}
{ // the yard in Itaewon: small in every season, bays with a car each at most, a round of hopscotch that starts and ends at square one
  const Y = await import('../public/places/itaewon-yard.js');
  for (const m of [1, 7]) { const S = shapes(THREE), solids = []; Y.yard({ THREE, ground: () => 0 }, { S, solids }, Y.season(m)); const g = S.geometry(); assert.ok(S.triangles < 9500 && !g.attributes.position.array.some(Number.isNaN), S.triangles); assert.ok(solids.every(b => b.x0 > Y.BOX[0] && b.x1 < Y.BOX[1] && b.z0 > Y.BOX[2] && b.z1 < Y.BOX[3])); const s = Y.step(0); assert.ok(!solids.some(b => b.x0 < s.x + 1 && b.x1 > s.x - 1 && b.z0 < s.z + 3.2 && b.z1 > s.z - 1)); }
  const n = Y.HOP.beats.length; assert.equal(Y.HOP.beats[0][0], 0); assert.equal(Y.HOP.beats[n - 1][0], 0); for (let i = 1; i < n; i++) assert.equal(Math.abs(Y.HOP.beats[i][0] - Y.HOP.beats[i - 1][0]), 1);
  assert.deepEqual([.1, .6, 1.4].map(Y.inTime), [-1, 0, 1]); assert.equal(Y.month(Date.UTC(2026, 11, 31, 16)), 1);
  const b = readFileSync(new URL('../public/data/parking/p_0_1.bin', import.meta.url)), taken = new Set(); let cars = 0;
  for (let i = 0; i < b.readUInt32LE(4); i++) { const x = b.readUInt16LE(8 + i * 6) / 20, z = 2000 + b.readUInt16LE(10 + i * 6) / 20; if (x < Y.BOX[0] || x > Y.BOX[1] || z < Y.BOX[2] || z > Y.BOX[3]) continue; cars++; const r = Y.ROWS.findIndex(([, z0]) => z > z0 && z < z0 + 5); assert.ok(r >= 0); taken.add(r + '/' + Math.floor((x - Y.ROWS[r][0]) / 2.5)); }
  assert.ok(cars > 3 && taken.size === cars); // after bake-alley-parking.mjs run add-yard-cars.mjs
}
{ // 로딩 중 이탈, 경계에서의 재방문과 늦은 완료를 실제 장소 관리자로 검사한다.
  const { registerHooks } = await import('node:module');
  const baseURI = 'https://places.invalid/', site = { id: 'visit-test', lat: 37.5665, lon: 126.978, r: 100 };
  const hooks = registerHooks({ load(url, ctx, next) {
    if (url !== baseURI + 'places/visit-test.js' && url !== baseURI + 'places/visit-next.js') return next(url, ctx);
    return { format: 'module', shortCircuit: true, source: 'export function create(K) { return K.g.build(K); }' };
  } });
  const wait = () => new Promise(setImmediate), frames = [], walls = new Set(), old = SITES.slice();
  const collider = { addExtra: a => a.forEach(q => walls.add(q)), removeExtra: a => a.forEach(q => walls.delete(q)) };
  let provider, resume, disposed = 0, dropped = 0, ticks = 0, tries = 0, warnings = 0;
  const game = { THREE, scene: new THREE.Scene(), streamer: { collider }, st: { pos: new THREE.Vector3() },
    interact: { register(p) { provider = p; } } };
  const add = K => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    m.geometry.addEventListener('dispose', () => dropped++);
    K.add(m); K.solid([{ x0: 0, z0: 0, x1: 1, z1: 1, top: 1 }]);
  };
  const check = n => { assert.equal(game.scene.children.length, n); assert.equal(walls.size, n); };
  const prior = [globalThis.document, globalThis.window, globalThis.location, globalThis.requestAnimationFrame], warn = console.warn;
  try {
    Object.assign(globalThis, { document: { baseURI, body: { classList: { contains: () => false } } },
      window: Object.assign(new EventTarget(), { __game: game }), location: { search: '' }, requestAnimationFrame: f => frames.push(f) });
    SITES.splice(0, SITES.length, site);
    const { start } = await import('../public/places/places.js');
    assert.ok(start());
    const { live, look, step } = game.places, entry = () => live.get(site.id);
    game.build = async K => {
      add(K);
      await new Promise(r => { resume = r; });
      add(K);
      return { dispose() { disposed++; } };
    };
    look(100, 0); assert.equal(live.size, 0);
    look(99, 0); await wait(); check(1);
    const first = entry().K;
    look(180, 0); assert.ok(!first.closed);
    look(181, 0); assert.ok(first.closed); check(0); assert.equal(live.size, 0);
    game.build = K => {
      add(K);
      return { tick() { ticks++; }, near(x, z, out) { out.push('열림'); } };
    };
    look(0, 0); await wait(); const current = entry();
    resume(); await wait();
    assert.equal(disposed, 1); assert.equal(dropped, 2); check(1);
    assert.ok(entry() === current && !current.K.closed);
    const out = []; provider.near(0, 0, out); assert.deepEqual(out, ['열림']);
    step(.02); assert.equal(ticks, 1);
    const K = current.K;
    // Place builders can supply a bottom and top in world coordinates.
    // Walk under a raised slab, touch its side, then land on it from above.
    {
      const coll = game.streamer.collider = new ChunkCollider();
      const box = { x0: 1, x1: 3, z0: -1, z1: 1, bottom: 3.5, top: 4.2 };
      const slab = K.solid([box]), point = () => ({ x: 1.1, z: 0 });
      try {
        const below = point();
        assert.equal(coll.push(below, .35, .5), null, 'clear below a raised solid');
        assert.deepEqual(below, point());
        const side = point();
        assert.ok(coll.push(side, .35, 3.8));
        assert.ok(side.x < 1);
        assert.equal(coll.footingAt(point(), 0, 4.19), -Infinity);
        assert.equal(coll.footingAt(point(), 0, 4.2), box.top);
        assert.equal(coll.footingAt({ x: .95, z: 0 }, 0, 5), -Infinity);
        K.unsolid(slab);
        assert.equal(coll.footingAt(point(), 0, 5), -Infinity);
        assert.equal(coll.push(point(), .35, 3.8), null);
      } finally {
        game.streamer.collider = collider;
      }
    }
    let paid = 0, finish, stopped = 0;
    game.ensureQuests = () => new Promise(r => { finish = r; });
    const bill = K.pay(500);
    K.hold({ x: 0, y: 0, z: 0 }, { onStop() { stopped++; } });
    game.st.mode = 'drive'; game.st.pos.x = 181;
    step(.02); assert.equal(ticks, 1); check(0); assert.equal(frames.length, 0);
    assert.ok(K.signal.aborted && !game.st.seat); assert.equal(stopped, 1);
    finish({ stats: () => ({ won: 800 }), addWon: () => paid++ });
    assert.equal(await bill, false); assert.equal(paid, 0); assert.equal(await K.ask(), -1);
    game.st.mode = 'walk'; game.st.pos.x = 0;
    const { below } = game.places;
    look(0, 0); await wait(); const near = entry().K, purchase = near.pay(500);
    const prompt = near.ask('가게', '무엇을 살까요?', ['엽서']);
    game.st.metro = {}; below(game.st.pos); check(0); assert.ok(near.closed); assert.equal(ticks, 1);
    assert(!near.onFoot() && !near.hold({ x: 1, y: 2, z: 3 }).on && !game.st.seat);
    assert.equal(await prompt, -1);
    game.st.metro = null;
    finish({ stats: () => ({ won: 800 }), addWon: () => paid++ });
    assert.equal(await purchase, false); assert.equal(paid, 0);
    game.ensureQuests = async () => ({ stats: () => ({ won: 800 }), addWon: n => { paid += n; } });
    assert.equal(await near.pay(500), false);
    provider.near(0, 0, []); await wait(); check(1);
    const next = entry().K;
    const left = next.pay(500);
    game.st.pos.x = 15; assert.equal(await left, false); assert.equal(paid, 0);
    const switched = next.pay(500);
    game.npc = { life: { n: { uuid: 'next' } } };
    assert.equal(await switched, false); assert.equal(paid, 0);
    assert(await next.pay(500)); assert.equal(paid, -500);

    // An E prompt holds the previous candidate until the next scan.
    let picks = 0, serving = true;
    function counterPrompt() {
      const out = [];
      next.prompt(out, { x: 15, z: 0, r: 2, ok: () => serving, run: c => { picks++; return c.x; } });
      return out[0];
    }
    const stale = counterPrompt();
    game.npc.life.n.uuid = 'new';
    stale.run(stale);
    const later = counterPrompt();
    game.st.pos.x = 18;
    later.run(later);
    game.st.pos.x = 15; serving = false;
    later.run(later);
    assert.equal(picks, 0, 'stale prompt');
    serving = true;
    const fresh = counterPrompt();
    assert.equal(fresh.run(fresh), 15);
    assert.equal(picks, 1);

    // The prompt can be scanned again while a rooftop order is waiting for the wallet.
    const pending = [], charges = [];
    game.ensureQuests = () => new Promise(resolve => pending.push(() => resolve({
      stats: () => ({ won: 20000 }), addWon: amount => charges.push(amount)
    })));
    const firstTea = next.pay(6000), secondTea = next.pay(6000);
    for (const finish of pending.splice(0)) finish();
    assert.deepEqual(await Promise.all([firstTea, secondTea]), [true, false], 'order already pending');
    assert.deepEqual(charges, [-6000]);
    for (const interrupt of ['seat', 'drive', 'ride']) {
      const shown = counterPrompt(), late = next.pay(6000);
      if (interrupt === 'seat') game.st.seat = () => true;
      if (interrupt === 'drive') game.st.mode = 'drive';
      if (interrupt === 'ride') game.traffic = { riding: {} };
      shown.run(shown);
      pending.shift()();
      assert.equal(await late, false, interrupt);
      assert.equal(picks, 1, interrupt);
      game.st.seat = null; game.st.mode = 'walk'; game.traffic = null;
    }
    const abandoned = next.pay(500);
    game.st.tpFrom = [];
    const currentOrder = next.pay(500);
    pending.shift()();
    assert.equal(await abandoned, false);
    const duplicate = next.pay(500);
    for (const finish of pending.splice(0)) finish();
    assert.deepEqual(await Promise.all([currentOrder, duplicate]), [true, false]);
    assert.deepEqual(charges, [-6000, -500]);

    // A missing wallet cannot fund a refundable deposit.
    for (const wallet of [null, {}, { stats: () => ({ won: NaN }), addWon() { assert.fail('bad balance'); } }]) {
      game.ensureQuests = async () => wallet;
      assert.equal(await next.pay(8000), false, 'unavailable wallet');
    }
    game.ensureQuests = async () => { throw Error('wallet offline'); };
    assert.equal(await next.pay(8000), false);

    // Hold the mat until return or a body switch. The live wallet object is reused by the next player.
    const { matCounter } = await import('../public/places/forest-park.js');
    let clears = 0, open = true, balance = 20000;
    const wallet = { stats: () => ({ won: balance }), addWon(n) { balance += n; return true; } };
    const stand = matCounter(next, () => clears++), hire = (take = async () => true) => stand.hire(3000, () => open, take);
    game.ensureQuests = async () => wallet;
    assert.equal(await hire(async () => false), false);
    assert.equal(balance, 20000);
    const moving = hire();
    game.st.tpFrom = [];
    assert.equal(await moving, false);
    game.ensureQuests = async () => { open = false; return wallet; };
    assert.equal(await hire(), false);
    assert.equal(balance, 20000);
    open = true;
    game.ensureQuests = async () => wallet;
    const firstHire = hire();
    assert.equal(await hire(), false);
    assert.equal(await firstHire, true);
    assert.equal(balance, 12000);
    assert.equal(await hire(), false);
    const oldReceipt = stand.refund;
    window.dispatchEvent(new Event('koop:body-save'));
    assert.equal(balance, 17000);
    assert.equal(clears, 1);
    game.npc.life.n.uuid = 'another-renter';
    balance = 10000;
    assert.equal(await hire(), true);
    assert.equal(oldReceipt(), false);
    assert.equal(balance, 2000);
    assert.equal(stand.refund(), true);
    assert.equal(balance, 7000);
    assert.equal(stand.refund, null);
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(balance, 7000);
    assert.equal(clears, 2);
    assert.equal(await hire(), false, 'not enough for the deposit');
    balance = 11000;
    assert.ok(await hire());
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(balance, 8000);
    assert.equal(clears, 3);

    // Follow the actual place event through the life table, even on an immediate replay.
    const original = globalThis.dispatchEvent, xp = [], needs = [];
    try {
      globalThis.dispatchEvent = e => {
        if (e.type === 'koop:act') needs.push(activityNeeds(acts, e.detail.fx, e.detail));
        return true;
      };
      game.ensureQuests = async () => ({ addXp: n => xp.push(n) });
      const stage = src('starfield-library.js').match(/\.reward\(\s*['"]stage['"][^{}]*\{[^}]*\bfx\s*:\s*['"](\w+)/)?.[1];
      assert.ok(stage, 'missing stage reward');
      for (let i = 0; i < 2; i++) await next.reward('stage', 40, { fx: stage });
      assert.deepEqual(needs, [{ fun: 15 }, { fun: 15 }]);
      assert.deepEqual(xp, [40]);

      // An earned reward follows the player out of the park, but never into another body.
      const coins = [];
      game.ensureQuests = async () => ({ addXp: n => xp.push(n), addWon: n => coins.push(n) });
      const leftPark = next.reward('view', 20);
      game.st.tpFrom = [];
      await leftPark;
      assert.deepEqual(xp, [40, 20]);
      const bonus = next.reward('read', 50);
      const cash = next.reward('tip', 0, { won: 500 });
      game.npc.life.n.uuid = 'another';
      await Promise.all([bonus, cash]);
      assert.deepEqual(xp, [40, 20]);
      assert.deepEqual(coins, []);

      // A timer can run after a transfer but before the next movement check.
      game.st.mode = 'walk';
      game.keys = new Set();
      game.velVec = new THREE.Vector3();
      game.getPerson = () => null;
      for (const leave of ['body', 'teleport', 'seat', 'distance', 'drive']) {
        let releases = 0;
        const pose = next.hold({ x: 0, y: 0, z: 0 }, { onStop() { releases++; } });
        const updateSeat = game.st.seat;
        assert.ok(pose.on && updateSeat());
        if (leave === 'body') game.npc.life.n.uuid = 'last';
        if (leave === 'teleport') game.st.tpFrom = [];
        if (leave === 'distance') game.st.pos.x = 7;
        if (leave === 'drive') game.st.mode = 'drive';
        const newer = leave === 'seat' ? () => true : null;
        if (newer) game.st.seat = newer;
        assert.equal(pose.on, false, leave);
        if (newer) {
          // The old seat controller never runs again. Release its timer before a place can tick.
          step(.02);
          assert.equal(releases, 1, 'old pose after seat replacement');
        }
        assert.equal(updateSeat(), false);
        pose.stop();
        assert.equal(releases, 1);
        assert.equal(game.st.seat, newer);
        game.st.seat = null;
        game.st.mode = 'walk';
      }
    } finally {
      if (original === undefined) delete globalThis.dispatchEvent;
      else globalThis.dispatchEvent = original;
    }
    game.ensureQuests = async () => wallet;
    assert.ok(await hire());
    assert.equal(balance, 0);
    game.st.pos.x = 0;
    game.st.metro = {}; below({ x: 181, z: 0 }); below(game.st.pos); check(0); assert(next.closed);
    assert.equal(balance, 5000, 'on scene disposal');
    assert.equal(clears, 4);
    window.dispatchEvent(new Event('koop:body-save'));
    assert.equal(balance, 5000);
    assert.equal(live.size, 0); assert.equal(ticks, 2);
    provider.near(0, 0, []); await wait(); check(0);
    game.st.metro = null;
    provider.near(0, 0, []); await wait(); check(1);
    look(181, 0); check(0);
    // A site can cover the same block as a second place. A failed scan
    // must not leave half a menu or stop the next place from being heard.
    {
      const nextSite = { ...site, id: 'visit-next' };
      SITES.push(nextSite);
      let broken = true, reports = 0;
      console.warn = (tag, id, err) => {
        assert.equal(id, site.id);
        assert.equal(err.message, '미완성 안내');
        reports++;
      };
      game.build = K => {
        add(K);
        const prompt = { x: K.p.x, z: K.p.z, r: 2, label: K.site.id };
        return { near(x, z, out) {
          K.prompt(out, prompt);
          if (broken && K.site.id === site.id) throw Error('미완성 안내');
        } };
      };
      look(0, 0); await wait(); check(2);
      const scan = () => {
        const out = [{ label: 'street' }];
        provider.near(0, 0, out);
        return out.map(c => c.label);
      };
      assert.deepEqual(scan(), ['street', nextSite.id]);
      assert.deepEqual(scan(), ['street', nextSite.id]);
      assert.equal(reports, 1, 'report once per visit');
      check(2);
      broken = false;
      assert.deepEqual(scan(), ['street', site.id, nextSite.id], 'the next scan can recover in place');
      look(181, 0); check(0);
      SITES.pop();
    }
    // 생성에 실패해도 이탈 전까지 매번 다시 만들거나 프레임을 돌리지 않는다.
    console.warn = (tag, id, err) => { assert.equal(err.message, '검사용 중단'); warnings++; };
    game.build = K => { tries++; add(K); throw Error('검사용 중단'); };
    look(0, 0); await wait(); look(0, 0); await wait();
    check(0); assert.ok(entry().bad); assert.equal(tries, 1); assert.equal(warnings, 1); assert.equal(frames.length, 0);
    look(181, 0); look(0, 0); await wait(); assert.equal(tries, 2);
    look(181, 0); check(0);
  } finally {
    hooks.deregister(); console.warn = warn; SITES.splice(0, SITES.length, ...old);
    for (const [i, k] of ['document', 'window', 'location', 'requestAnimationFrame'].entries()) {
      if (prior[i] === undefined) delete globalThis[k]; else globalThis[k] = prior[i];
    }
  }
}
console.log(`[PASS] ${SITES.length} places`);

// Chrome integration with real phone, transit data, wallet calls and bicycle geometry.
// Run from the project root with node tests/phone-docks.mjs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const regional = '/data/regional-docks.json';
const seoul = '/data/seoul-transit-points.bin';
const townHall = { x:82196, z:208566 };
const gangjin = { x:-18051, z:326864 }; // Staffed tour location, not a self-service dock.
const seoulDock = { x:5928, z:-13672 };
const initial = new Date('2026-01-01T01:00:00Z');
const fixture = `<!doctype html><meta name="viewport" content="width=device-width">
  <style>body{margin:0}#ph{position:absolute;inset:0;container-type:inline-size}
  *{box-sizing:border-box}</style><div id="ph"></div>`;

async function boot({ pos, restore = false }) {
  const THREE = await import('/three.module.js');
  const { createPhone } = await import('/phone/phone.js');
  window.__god = { s:{ gift:true } };
  // Returning players have claimed the one-time refund for a first ride.
  if (!restore) localStorage.setItem('seoulworld-rpg.phone.v1', JSON.stringify({ ach:['bike1'] }));
  const wallet = window.wallet = {
    state:{ won:3000 }, stats:() => ({}),
    addWon(amount) {
      if (this.state.won + amount < 0) return false;
      this.state.won += amount;
      return true;
    },
  };
  const G = window.__game = {
    THREE, scene:new THREE.Scene(),
    manifest:{ origin:{ lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 } },
    st:{ pos, mode:'walk', yaw:0, walkPhase:0 },
    map:{}, env:{}, renderer:{ domElement:document.createElement('canvas') },
    clockH:() => 10, ensureQuests:async () => wallet,
  };
  window.phone = await createPhone({ G, THREE, toast() {} });
  phone.toggle(true);
}

async function withPhone(browser, pos, verify) {
  const page = await browser.newPage({ viewport:{ width:360, height:680 }, hasTouch:true, isMobile:true });
  page.setDefaultTimeout(7000);
  const hits = [], errors = [];
  const three = new URL(import.meta.resolve('three'));
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== 'http://localhost') return route.abort();
    if (pathname === '/') return route.fulfill({ contentType:'text/html', body:fixture });
    if (pathname === '/three.module.js' || pathname === '/three.core.js') {
      return route.fulfill({ path:fileURLToPath(new URL(pathname.slice(1), three)) });
    }
    const path = resolve('public', '.' + pathname);
    if (!path.startsWith(resolve('public') + sep) || !existsSync(path)) {
      return route.fulfill({ status:404, body:'' });
    }
    hits.push(pathname);
    return route.fulfill({ path });
  });
  try {
    await page.goto('http://localhost/');
    await page.clock.setFixedTime(initial);
    await page.evaluate(boot, { pos });
    await page.locator('[data-folder="0"]').click();
    await page.locator('[data-app="bike"]').waitFor();
    assert.ok(!hits.includes(seoul) && !hits.includes(regional));
    await verify(page, hits);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

const launch = page => page.locator('[data-app="bike"]').click();
const rent = page => page.getByRole('button', { name:'자전거 대여', exact:true });
const giveBack = page => page.getByRole('button', { name:'거창군청에 반납', exact:true });
const reopen = page => page.evaluate(() => {
  phone.toggle(false);
  phone.toggle(true);
});
const state = page => page.evaluate(() => ({
  won:wallet.state.won, riding:!!__game.st.bike,
  walkingHook:typeof __game.st.onWalk === 'function',
  saved:!!JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1') || '{}').bike,
}));
const idle = { won:3000, riding:false, walkingHook:false, saved:false };
const riding = { won:2000, riding:true, walkingHook:true, saved:true };

// Move in the same task as the tap. The button still represents the old location.
async function staleTap(button) {
  await button.evaluate(el => {
    __game.st.pos.x += 30;
    el.click();
  });
  await button.page().evaluate(() => { __game.st.pos.x -= 30; });
}

async function roundTrip(page, hits) {
  await launch(page);
  await rent(page).waitFor();
  assert.ok(hits.includes(regional) && !hits.includes(seoul));
  await staleTap(rent(page));
  assert.deepEqual(await state(page), idle);
  await reopen(page);
  await page.evaluate(() => { __game.st.mode = 'drive'; });
  await rent(page).click();
  assert.deepEqual(await state(page), idle);
  await page.evaluate(() => {
    __game.st.mode = 'walk';
    wallet.state.won = 999;
  });
  await rent(page).click();
  assert.deepEqual(await state(page), { ...idle, won:999 });
  await page.evaluate(() => { wallet.state.won = 3000; });
  await rent(page).click();
  await giveBack(page).waitFor();
  assert.deepEqual(await state(page), riding);

  // Exercise the actual walking hook and wait for the lazy shared bike mesh.
  await page.waitForFunction(() => __game.scene.children[0]?.children.some(o => o.isMesh));
  assert.ok(await page.evaluate(() => {
    const avatar = new __game.THREE.Group();
    avatar.position.set(__game.st.pos.x, 0, __game.st.pos.z);
    for (const key of ['la','ra','ll','rl']) avatar.userData[key] = new __game.THREE.Group();
    __game.st.onWalk(avatar, true);
    const bike = __game.scene.children[0];
    return bike.visible && bike.position.x === avatar.position.x &&
      bike.position.z === avatar.position.z && avatar.position.y > 0;
  }));

  await page.clock.setFixedTime(new Date(initial.getTime() + 61 * 60000));
  await reopen(page);
  await giveBack(page).waitFor();
  await staleTap(giveBack(page));
  assert.deepEqual(await state(page), riding);
  await reopen(page);
  await giveBack(page).click();
  await rent(page).waitFor();
  assert.deepEqual(await state(page), { ...idle, won:1800 });
  assert.equal(await page.evaluate(() => __game.scene.children[0].visible), false);
}

// The car interaction owns the outer walking hook. It keeps calling its
// delegate, even when reading st.onWalk no longer yields that delegate.
async function wrappedWalk(page) {
  await launch(page);
  await rent(page).tap();
  await giveBack(page).waitFor();
  await page.evaluate(() => {
    const { st, THREE, scene } = __game;
    let other = st.onWalk, calls = 0;
    const walk = avatar => { ++calls; other?.(avatar, true); };
    Object.defineProperty(st, 'onWalk', {
      configurable:true, get:() => walk, set:fn => { if (fn !== walk) other = fn; },
    });
    window.stepAfterRide = () => {
      const avatar = new THREE.Group();
      for (const key of ['la', 'ra', 'll', 'rl']) avatar.userData[key] = new THREE.Group();
      st.onWalk(avatar);
      return [calls, scene.children[0].visible, avatar.position.y, avatar.userData.ll.rotation.x];
    };
  });
  const step = () => page.evaluate(() => stepAfterRide());
  await page.getByRole('button', { name:'잠시 내리기', exact:true }).tap();
  await page.getByRole('button', { name:'다시 타기', exact:true }).waitFor();
  assert.deepEqual(await step(), [1, false, 0, 0], 'parked bicycle stays hidden when walking');
  await page.getByRole('button', { name:'다시 타기', exact:true }).tap();
  await page.getByRole('button', { name:'잠시 내리기', exact:true }).waitFor();
  assert.deepEqual((await step()).slice(0, 3), [2, true, .12]);
  await giveBack(page).tap();
  await rent(page).waitFor();
  assert.deepEqual(await step(), [3, false, 0, 0], 'returned bicycle stays hidden when walking');

  // The street market places the avatar before the cyclist pose runs.
  // Some counters have already taken payment when they call takeSeat.
  await rent(page).tap();
  await giveBack(page).waitFor();
  const meal = await page.evaluate(async () => {
    const { takeSeat } = await import('/visit/market-table.js');
    const { makeKit } = await import('/visit/kit.js');
    const { st, THREE, scene } = __game, body = new THREE.Group(), bike = scene.children[0];
    const K = makeKit({ THREE, scene, place:{id:'market-noryangjin'} });
    __game.getPerson = () => body;
    __game.keys = new Set();
    st.pos = new THREE.Vector3(st.pos.x, 0, st.pos.z);
    const chair = dx => takeSeat({ x:st.pos.x + dx, y:0, z:st.pos.z, yaw:0, h:.46, table:.745 });
    st.mode = 'drive';
    const denied = !chair(1);
    st.mode = 'walk';
    const distant = chair(5.1);
    distant?.(.05);
    const kept = !st.seat && !!st.bike;
    const setItem = Storage.prototype.setItem;
    let writes = 0;
    async function sit(full) {
      if (!await K.pay(5000, K.onFoot)) throw Error('unpaid meal');
      Storage.prototype.setItem = function(key, value) {
        if (key === 'seoulworld-rpg.phone.v1') {
          writes++;
          if (full) throw new DOMException('Full', 'QuotaExceededError');
        }
        return setItem.call(this, key, value);
      };
      try {
        const seat = chair(1.7);
        for (let i = 0; i < 110; i++) { st.seat?.(.05); st.bikePose(body); }
        const served = seat?.on && !bike.visible && st.pos.equals(body.position);
        __game.keys.add('KeyW');
        for (let i = 0; i < 15; i++) st.seat?.(.05);
        __game.keys.clear();
        return [served, !!st.seat, stepAfterRide()[1], wallet.state.won];
      } finally { Storage.prototype.setItem = setItem; }
    }
    wallet.stats = () => wallet.state;
    wallet.state.won = 12000;
    const failed = await sit(true), parked = await sit(false);
    K.clear();
    return { denied, kept, failed, parked, writes };
  });
  assert.deepEqual(meal, { denied:true, kept:true, failed:[true,false,true,7000], parked:[true,false,false,2000], writes:2 });
}

async function restStop(page) {
  const button = name => page.getByRole('button', { name, exact:true });
  const pause = button('잠시 내리기'), resume = button('다시 타기');
  const parked = { ...riding, riding:false, walkingHook:false };
  const minutes = n => page.clock.setFixedTime(new Date(initial.getTime() + n * 60000));
  await launch(page);
  await rent(page).tap();
  await pause.waitFor();
  await minutes(61);
  // The real till awaits the wallet before the departure check. Refusing
  // storage here must not charge for a ride that cannot take the saddle.
  const declined = await page.evaluate(async () => {
    const { makeKit } = await import('/visit/kit.js');
    const { createSite } = await import('/visit/east/site.js');
    const { THREE, scene, st } = __game;
    const K = makeKit({ THREE, scene, place:{ id:'zip' } });
    const S = createSite(K, { at:[st.pos.x, st.pos.z] });
    S.on = true; S.day = { n:1 };
    const stats = wallet.stats, setItem = Storage.prototype.setItem;
    let writes = 0, boarded = 0;
    wallet.stats = () => wallet.state;
    Storage.prototype.setItem = function(key, value) {
      if (key !== 'seoulworld-rpg.phone.v1') return setItem.call(this, key, value);
      writes++;
      throw new DOMException('Full', 'QuotaExceededError');
    };
    try {
      const board = fee => S.board(st.pos, 2, fee, () => true, () => ++boarded);
      await board(wallet.state.won + 1);
      const refused = writes;
      await board(1000);
      return [refused, writes, boarded, !!S.busy];
    } finally {
      Storage.prototype.setItem = setItem;
      wallet.stats = stats;
      K.clear();
    }
  });
  assert.deepEqual(declined, [0, 1, 0, false]);
  assert.deepEqual(await state(page), riding);
  // A distant counter, or an offer that has expired, must not stop a rental.
  const rejected = await page.evaluate(async () => {
    const { createHands } = await import('/interact/hands.js');
    const G = __game, { st, THREE } = G;
    st.onGround = true;
    st.pos = new THREE.Vector3(st.pos.x, 0, st.pos.z);
    G.keys = new Set(); G.velVec = new THREE.Vector3();
    G.hands = createHands({ ...G, G:() => G });
    window.counter = st.pos.clone().add(new THREE.Vector3(0, .9, .52));
    return [await G.hands.do('use_at', { x:0, z:0 }), await G.hands.do('use_at', counter, { valid:() => false })];
  });
  assert.deepEqual(rejected, [false, false]);
  assert.deepEqual(await state(page), riding);
  const priorRide = await page.evaluateHandle(() => __game.st.parkBike);
  const contact = await page.evaluate(async () => {
    phone.toggle(false);
    const { st, hands, scene } = __game;
    let taps = 0;
    const job = hands.do('use_at', counter, { touch:() => ++taps });
    for (let i = 0; i < 150 && st.seat; i++) st.seat(.05);
    phone.toggle(true);
    return [await job, taps, !!st.seat, scene.children[0].visible];
  });
  assert.deepEqual(contact, [true, 1, false, false]);
  assert.deepEqual(await state(page), parked);
  await minutes(181);
  await reopen(page);
  await resume.waitFor();
  await page.getByText('61분', { exact:true }).waitFor();
  await page.getByText('200원', { exact:true }).waitFor();
  for (const [key, value] of [['seat', true], ['metro', true], ['swimP', { on:true }], ['swimP', { on:false, climb:.8 }], ['home', { active:true }]]) {
    await page.evaluate(([k, v]) => { __game.st[k] = v; }, [key, value]);
    await resume.tap();
    assert.deepEqual(await state(page), parked);
    await page.evaluate(k => { delete __game.st[k]; }, key);
  }
  await resume.tap();
  assert.deepEqual(await state(page), riding);
  assert.equal(await page.evaluate(pauseOld => pauseOld(), priorRide), false,
    'a pending entrance cannot pause a ride that has since resumed');
  await priorRide.dispose();
  assert.deepEqual(await state(page), riding);
  // A failed ride must not steal the saddle. A successful one must release it
  // even in the interval between a fall and the automatic remount.
  await minutes(186);
  const boarding = await page.evaluate(async () => {
    const { startRide } = await import('/visit/east/ride.js');
    const G = __game, { st } = G, S = { G:() => G }, place = () => {};
    st.seat = () => true;
    const denied = startRide(S, { place }) === null && st.bike;
    st.seat = null;
    st.dropBike(1, 0, 0);
    const ride = startRide(S, { place });
    for (let i = 0; i < 80; i++) st.seat(.05);
    ride.stop();
    return [denied, !st.seat, !!st.bike, !!st.onWalk];
  });
  assert.deepEqual(boarding, [true, true, false, false]);
  await minutes(286);
  await reopen(page);
  await page.getByText('66분', { exact:true }).waitFor();
  await page.getByText('400원', { exact:true }).waitFor();
  // A clock correction while the pass is parked must not erase time ridden.
  await minutes(126);
  await resume.tap();
  await pause.tap();
  await page.getByText('66분', { exact:true }).waitFor();
  assert.deepEqual(await state(page), parked);
  // Parking and payment are independent. No fee or loss of the pass on refusal.
  await page.evaluate(() => { wallet.state.won = 399; });
  await giveBack(page).tap();
  assert.deepEqual(await state(page), { ...parked, won:399 });
  await page.evaluate(() => { wallet.state.won = 2000; });
  await giveBack(page).tap();
  assert.deepEqual(await state(page), { ...idle, won:1600 });
  await rent(page).tap();
  assert.deepEqual(await state(page), { ...riding, won:600 });
}

async function regionalTransfer(page) {
  // Use two stops from the Geochang route and a fixed service day. The
  // controller, trip planner and phone share a real pass for the whole test.
  const id = 'geochang-transfer';
  const raw = JSON.parse(readFileSync('public/data/regional-transit/kr-gyeongnam-geochang.json', 'utf8'));
  const route = raw.routes.find(r => r.name === '71');
  const stops = route.stops.slice(0, 2).map(i => raw.stops[i]);
  const area = { id, name:raw.name, stops, routes:[{ ...route, stops:[0, 1], offsets:[0, 4] }] };
  await page.route('**/data/korea-bus-stops.json', req => req.fulfill({ json:{ k:[] } }));
  await page.route('**/data/regional-transit/index.json', req => req.fulfill({ json:{
    regions:[{ id, name:area.name, bbox:[127, 35, 129, 36] }],
  } }));
  await page.route('**/data/regional-transit/' + id + '.json', req => req.fulfill({ json:area }));
  const tap = label => page.getByText(label, { exact:true }).tap();
  const app = name => page.evaluate(id => phone.go(id), name);
  await launch(page);
  await rent(page).tap();
  await page.evaluate(start => {
    const G = __game, o = G.manifest.origin;
    G.traffic = {};
    G.st.pos.x = (start.lon - o.lon) * o.kx;
    G.st.pos.z = (o.lat - start.lat) * o.kz;
  }, stops[0]);
  await app('bus');
  for (const label of ['지역 버스와 환승', area.name, stops[0].name, '목적지 찾기', stops[1].name]) await tap(label);
  const board = page.getByRole('button', { name:'대기 후 승차', exact:true });
  await board.waitFor();
  assert.ok(await board.isDisabled(), 'cannot take a bus from the saddle');
  await app('bike');
  await tap('잠시 내리기');
  await app('bus');
  await board.tap();
  await page.getByText('여행 취소', { exact:true }).waitFor();
  await app('bike');
  await tap('다시 타기');
  assert.deepEqual(await state(page), { ...riding, riding:false, walkingHook:false });
  await app('bus');
  await tap('여행 취소');
  await app('bike');
  await tap('다시 타기');
  assert.deepEqual(await state(page), riding);
}

async function offlinePass(page) {
  await launch(page);
  await rent(page).click();
  await page.getByText('잠시 내리기', { exact:true }).tap();
  await page.route('http://localhost' + regional, route => route.fulfill({ status:503, body:'' }));
  await page.reload();
  await page.evaluate(boot, { pos:townHall, restore:true });
  await page.locator('[data-folder="0"]').click();
  await launch(page);
  await page.getByText('데이터를 못 불러왔어요', { exact:true }).waitFor();
  assert.deepEqual(await state(page), { ...idle, saved:true });
  await page.getByText('다시 타기', { exact:true }).tap();
  assert.deepEqual(await state(page), { ...riding, won:3000 });
}

async function interrupted(page) {
  const url = 'http://localhost' + regional;
  let attempts = 0;
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  await page.route(url, async route => {
    attempts++;
    if (attempts === 1) await blocked;
    else if (attempts === 2) return route.fulfill({ status:503, body:'' });
    return route.fallback();
  });
  const pending = page.waitForRequest(url);
  try {
    await launch(page);
    const request = await pending;
    const cancelled = page.waitForEvent('requestfailed', req => req === request);
    await page.evaluate(() => phone.toggle(false));
    release();
    await cancelled;
    await page.evaluate(() => phone.toggle(true));
    await page.getByText('데이터를 못 불러왔어요', { exact:true }).waitFor();
    assert.deepEqual(await state(page), idle);
    await page.getByText('다시 시도', { exact:true }).click();
    await rent(page).waitFor();
    assert.equal(attempts, 3);
  } finally {
    release();
  }
}

const browser = await chromium.launch(process.env.RURAL_CHROME ? { executablePath:process.env.RURAL_CHROME } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  await withPhone(browser, gangjin, async (page, hits) => {
    await launch(page);
    const trips = page.getByRole('button', { name:'자전거 나들이와 버스 정류장' });
    await trips.waitFor();
    assert.ok(!hits.some(p => p.includes('dock-trip')));
    await trips.tap();
    const dialog = page.locator('#dock-trips');
    const search = dialog.locator('input');
    await search.fill('거창군청');
    assert.ok(!hits.some(p => p.includes('data/dock-trips/')));
    await dialog.getByRole('button', { name:/거창군청/ }).first().tap();
    await dialog.locator('article').first().waitFor();
    assert.equal(hits.filter(p => p.includes('data/dock-trips/')).length, 1);
    assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await dialog.getByRole('button', { name:'대여소 목록' }).tap();
    assert.equal(await search.inputValue(), '거창군청');
    await search.fill('자라섬');
    await dialog.getByRole('button', { name:/자라섬/ }).first().tap();
    await dialog.getByRole('button', { name:/60-19/ }).first().tap();
    await dialog.waitFor({ state:'detached' });
    assert.equal(await page.evaluate(() => __game.map.phoneGoal.name), '자라섬');
    assert.deepEqual(await state(page), idle);
    assert.equal(await rent(page).count(), 0);
  });
  await withPhone(browser, townHall, roundTrip);
  await withPhone(browser, townHall, wrappedWalk);
  await withPhone(browser, townHall, restStop);
  await withPhone(browser, townHall, regionalTransfer);
  await withPhone(browser, townHall, offlinePass);
  await withPhone(browser, townHall, interrupted);
  await withPhone(browser, gangjin, async (page, hits) => {
    await launch(page);
    await page.getByText('대여소 30m 안에서 빌릴 수 있어요', { exact:true }).waitFor();
    assert.equal(await rent(page).count(), 0);
    assert.equal(await page.locator('.ph-c [data-pl]').count(), 0);
    assert.deepEqual(await state(page), idle);
    assert.ok(hits.includes(regional) && !hits.includes(seoul));
  });
  await withPhone(browser, seoulDock, async (page, hits) => {
    await launch(page);
    await rent(page).waitFor();
    assert.ok(hits.includes(seoul) && !hits.includes(regional));
    assert.ok(!hits.includes('/phone/regional-docks.js'));
  });
  console.log('Phone bike rental, payment, cancellation and source selection passed.');
} finally {
  await browser.close();
}

// Chrome integration with real phone, transit data, wallet calls and bicycle geometry.
// Run from the project root with node tests/phone-docks.mjs.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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

async function boot(pos) {
  const THREE = await import('/three.module.js');
  const { createPhone } = await import('/phone/phone.js');
  window.__god = { s:{ gift:true } };
  // Returning players have claimed the one-time refund for a first ride.
  localStorage.setItem('seoulworld-rpg.phone.v1', JSON.stringify({ ach:['bike1'] }));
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
    await page.evaluate(boot, pos);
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

// 노는 중에는 페이지가 저절로 다시 열리지 않는다. 다시 불러오면 로딩을 처음부터 봐야 해서 사람이 떠난다.
// 1) 페이지를 다시 열거나 옮기는 코드는 아래 목록에 있는 곳뿐이고, 모두 사람이 누른 뒤 __koopGo()로 안전장치를 연다.
// 2) 노는 동안 새로고침을 막는다. 사람이 고른 설정으로 이동하는 것과 실제 브라우저 조작은 그대로 둔다.
// node tests/no-reload.mjs   (--static: 1번만, 브라우저 없이. test:oss가 모든 PR에서 돌린다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = process.cwd();
// 파일: 그 안에서 페이지를 옮기는 호출 수. 새로 넣으려면 사람이 누른 뒤에만 불리는지, 노는 중에 저절로 불리지 않는지 확인하고 여기에 적는다.
const ALLOWED = {
  'src/webgpu/guard.js': 1, // 노는 중에는 카드(__koopOffer)를 누른 뒤에만
  'public/lib/lite.js': 1, 'public/lib/graphics-choice.js': 1, // 설정에서 화질과 그래픽을 고름
  'public/app-ext/speed-card.js': 2, // 비교 측정 또는 비침 설정을 누름
};
// 게임 페이지가 아닌 따로 열리는 문서들
const OTHER = /^public\/(?:project|community|contribute)\/|\/vendor\//;
const MOVE = /\blocation\s*\.\s*(?:reload|replace|assign)\s*\(|\blocation\s*\.\s*(?:href|search|pathname|port|protocol|host(?:name)?)\s*=(?!=)|(?<![(\w$]|const |let |var )\blocation\s*=(?![=>])|\bhistory\s*\.\s*go\s*\(|\bnavigation\s*\.\s*(?:reload|navigate)\s*\(|http-equiv\s*=\s*["']?refresh/g;
const files = ['index.html'];
const walk = dir => { for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) { const f = dir + '/' + e.name; if (e.isDirectory()) walk(f); else if (/\.(?:js|mjs|html)$/.test(e.name)) files.push(f); } };
walk('src'); walk('public');
const found = {};
for (const f of files) {
  if (OTHER.test(f)) continue;
  const text = fs.readFileSync(path.join(root, f), 'utf8'), lines = text.split('\n');
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, ''), n = (code.match(MOVE) || []).length;
    if (!n) return;
    assert.doesNotMatch(code, /\b(?:location|navigation)\s*\.\s*reload\s*\(|\bhistory\s*\.\s*go\s*\(\s*0?\s*\)/, f + ' must not restart the page');
    found[f] = (found[f] || 0) + n;
    assert.ok(ALLOWED[f], `${f}:${i + 1} opens a page. In play nothing may reload by itself: see tests/no-reload.mjs`);
    assert.ok(/__koopGo/.test(lines.slice(Math.max(0, i - 4), i + 1).join('\n')), `${f}:${i + 1} has to call __koopGo() just before it, after a press by the player`);
  });
}
assert.deepEqual(found, ALLOWED, 'the list of places that open a page changed');

if (process.argv.includes('--static')) { console.log('[PASS] no reload in play: ' + Object.keys(found).length + ' files may open a page, each after a press'); process.exit(0); }
// 실제 브라우저: index.html의 스크립트만 남긴 페이지에서 시험한다 (모듈과 바깥 파일 없이).
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script\b[^>]*\b(?:type="(?:module|importmap)"|src=)[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, '');
const server = http.createServer((req, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(req.url.startsWith('/else') ? '<!doctype html><p id=else>else' : html));
await new Promise(r => server.listen(0, '127.0.0.1', r));
const at = `http://127.0.0.1:${server.address().port}/`;
const { chromium } = await import('playwright');
// CI의 Node 러너에는 Playwright 내려받기 없이 시스템 Chrome이 있다 (tests/helpers/webgpu-browser.mjs와 같다)
const executablePath = process.env.CHROMIUM_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium'].find(file => fs.existsSync(file));
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.goto(at);
  assert.equal(await page.evaluate(() => typeof __koopGo + typeof __koopOffer + typeof navigation), 'functionfunctionobject');
  const mark = () => page.evaluate(() => { window.mine = 1; });
  const alive = () => page.evaluate(() => window.mine === 1).catch(() => false);
  const ends = () => page.evaluate(() => (JSON.parse(localStorage.getItem('koop.ends')) || []).map(e => e.why));
  // 로딩 중에는 막지 않는다: 그래픽을 고르는 첫 이동이 여기서 일어난다
  await mark();
  await Promise.all([page.waitForNavigation(), page.evaluate(() => { location.reload(); })]);
  assert.equal(await alive(), false, 'before play a reload goes through');
  // 노는 중
  const play = () => page.evaluate(() => {
    window.mine = 1; document.getElementById('loading').style.display = 'none';
    window.__game = { st: { pos: { x: 10, z: 20 }, mode: 'walk' }, manifest: { origin: { lat: 37.5, lon: 127, kz: 111000, kx: 88000 } } };
  });
  await play();
  for (const move of ['location.reload()', "location.assign('/else')", "location.replace('/else')", "location.href = '/else'", 'navigation.reload()', 'setTimeout(() => location.reload())', '__koopGo(); location.reload()', "location.replace('/else')"]) {
    await page.evaluate(m => { try { (0, eval)(m)?.finished?.catch(() => {}); } catch {} }, move);
    await page.waitForTimeout(300);
    assert.equal(await alive(), true, 'blocked in play: ' + move);
    assert.equal(new URL(page.url()).pathname, '/');
  }
  assert.equal((await ends()).filter(w => w === 'reload-blocked').length, 8, 'each blocked load is noted on the device');
  assert.deepEqual(await page.evaluate(() => [
    { key: 'F5' }, { key: 'r', ctrlKey: true }, { key: 'R', metaKey: true, shiftKey: true }, { code: 'KeyR', key: 'ㄱ', metaKey: true },
    { key: 'r' }, { code: 'KeyR', key: 'ㄱ' }, { key: 'r', isComposing: true, ctrlKey: true }, { key: 's', ctrlKey: true }
  ].map(init => dispatchEvent(new KeyboardEvent('keydown', { cancelable: true, ...init })))), [false, false, false, false, true, true, true, true]);
  // WebKit can report a script running after a tap as user initiated.
  assert.deepEqual(await page.evaluate(() => {
    const tryMove = navigationType => navigation.dispatchEvent(Object.assign(new Event('navigate', { cancelable: true }), {
      navigationType, userInitiated: true, destination: { sameDocument: false, url: location.href }
    }));
    return ['reload', 'push', 'replace', 'traverse'].map(tryMove);
  }), [false, false, false, true]);
  // 빠른 복귀 뒤 다시 잃어도 타이머는 한 개다. 복구 안내에는 다시 열기 동작이 없다.
  const lost = () => page.evaluate(() => document.querySelector('#c').dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
  const restored = () => page.evaluate(() => document.querySelector('#c').dispatchEvent(new Event('webglcontextrestored')));
  assert.equal(await lost(), false);
  await restored();
  assert.equal(await lost(), false);
  await page.waitForSelector('#gfx-gone[role=status]', { timeout: 15000 });
  assert.equal(await page.locator('#gfx-gone button').count(), 0);
  await page.click('#gfx-gone');
  await restored();
  assert.equal(await page.locator('#gfx-gone').count(), 0);
  assert.equal(await alive(), true);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('koop.resume')), null);
  // 같은 문서 안의 주소 바꾸기와 사람이 누른 링크는 그대로
  await page.evaluate(() => { history.replaceState(null, '', '?a=1'); location.hash = '#b'; });
  assert.equal(new URL(page.url()).search, '?a=1');
  // A script clicking a link and a button that asks for a reload during a real tap are still blocked.
  await page.evaluate(() => {
    const a = document.createElement('a'); a.href = '/else'; document.body.append(a); a.click(); a.remove();
    const b = document.createElement('button'); b.id = 'retry'; b.textContent = 'test';
    b.style.cssText = 'position:fixed;inset:10px auto auto 10px;z-index:999999';
    b.onclick = () => location.reload(); document.body.append(b);
  });
  await page.click('#retry');
  await page.waitForTimeout(300);
  assert.equal(await alive(), true);
  assert.equal((await ends()).slice(-2).every(w => w === 'reload-blocked'), true);
  // 그래픽 카드: 저절로 넘어가지 않고, 누르면 그 자리에서 다시 연다
  await page.evaluate(() => { __koopOffer(() => { sessionStorage.setItem('pressed', 1); __koopGo(); location.replace('/?gl=1'); }); __koopOffer(() => { throw Error('one card only'); }); });
  await page.waitForTimeout(300);
  assert.equal(await alive(), true, 'the card waits');
  assert.equal(await page.locator('#gfx-gone').count(), 1);
  await Promise.all([page.waitForNavigation(), page.click('#gfx-gone button')]);
  assert.equal(await alive(), false, 'a press goes on');
  assert.equal(new URL(page.url()).search, '?gl=1');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('pressed')), '1');
  // 브라우저의 새로고침 단추와 사람이 누른 링크는 막지 않는다
  await play();
  await page.reload();
  assert.equal(await alive(), false, 'the reload button of the browser still works');
  await play();
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/else'; a.id = 'out'; a.textContent = 'out'; a.style.cssText = 'position:fixed;left:0;top:0;z-index:999999;font-size:40px'; document.body.append(a); });
  await Promise.all([page.waitForURL('**/else'), page.click('#out')]);
  // 휴대폰 브라우저가 날던 페이지를 닫았다(pagehide 없이 끝남): 다시 열린 페이지는 같은 자리에서 날던 높이, 방향, 속도로 잇는다
  await page.goto(at);
  await page.evaluate(() => {
    document.getElementById('loading').style.display = 'none';
    window.__game = { st: { pos: { x: 10, y: 412.34, z: 20 }, mode: 'fly', yaw: 1.5, camYaw: 2, camPitch: -.2, flyVel: { x: 120, y: -3, z: 40.06 } }, manifest: { origin: { lat: 37.5, lon: 127, kz: 111000, kx: 88000 } } };
    const run = __koopRun(); delete run.end; sessionStorage.setItem('kept', JSON.stringify(run));
  });
  await page.addInitScript(() => { const k = sessionStorage.getItem('kept'); if (k) { sessionStorage.removeItem('kept'); sessionStorage.setItem('koop.run', k); } });
  await page.reload();
  const back = await page.evaluate(() => window.__koopResume);
  assert.deepEqual(back.fly, [412.3, 1.5, 2, -.2, 120, -3, 40.1]); assert.equal(back.go, true);
  // 닫힌 기록에는 어떻게 닫혔는지가 남는다: 빠르기 (좌표는 남기지 않는다)
  const end = await page.evaluate(() => JSON.parse(localStorage.getItem('koop.ends')).at(-1));
  assert.deepEqual([end.why, end.mode, end.v, end.lat], ['closed-by-browser', 'fly', 127, undefined]);
  await page.evaluate(() => {
    window.__game = { worldFrames: 9, st: { pos: { x: 0, y: 30, z: 0 }, mode: 'walk', yaw: 0, camYaw: 0, camPitch: 0, flyVel: { set(x, y, z) { this.v = [x, y, z]; } } }, setMode(m) { this.st.mode = m; } };
    document.getElementById('loading').style.display = 'none';
  });
  await page.waitForFunction(() => __game.st.mode === 'fly');
  assert.deepEqual(await page.evaluate(() => [__game.st.pos.y, __game.st.yaw, __game.st.camYaw, __game.st.camPitch, __game.st.flyVel.v]), [412.3, 1.5, 2, -.2, [120, -3, 40.1]]);
  // 아이폰의 Chrome처럼 닫힌 페이지가 새 창으로 열려 sessionStorage가 비어도, 휴대폰은 기기에 남긴 기록으로 잇는다
  {
    const phone = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }), tab = await phone.newPage();
    await tab.goto(at);
    await tab.evaluate(() => {
      document.getElementById('loading').style.display = 'none';
      window.__game = { st: { pos: { x: 10, y: 300, z: 20 }, mode: 'fly', yaw: 1, camYaw: 1, camPitch: 0, flyVel: { x: 50, y: 0, z: 0 } }, manifest: { origin: { lat: 39, lon: 125.7, kz: 111000, kx: 88000 } } };
      const run = __koopRun(); delete run.end; window.kept = JSON.stringify(run);
    });
    const kept = await tab.evaluate(() => window.kept);
    const again = async (record, clear = true) => {
      const next = await phone.newPage();
      await next.addInitScript(([r, c]) => { if (sessionStorage.getItem('done')) return; sessionStorage.setItem('done', 1); if (c) sessionStorage.removeItem('koop.run'); localStorage.setItem('koop.run.last', r); }, [record, clear]);
      await next.goto(at);
      const got = await next.evaluate(() => window.__koopResume); await next.close(); return got;
    };
    await tab.close();
    const got = await again(kept);
    assert.equal(Math.round(got?.lat), 39); assert.equal(got.fly[0], 300);
    const twice = await again(JSON.stringify({ ...JSON.parse(kept), t: Date.now(), crashes: [Date.now() - 60e3] }));
    assert.deepEqual([Math.round(twice.lat), twice.go, twice.fly], [39, true, undefined], 'closed twice within ten minutes: back at the place, on foot');
    assert.equal(await again(JSON.stringify({ ...JSON.parse(kept), hid: true })), null, 'a tab in the background is left alone');
    assert.equal(await again(JSON.stringify({ ...JSON.parse(kept), end: 1 })), null, 'a page that was left properly is not resumed');
    assert.equal(await again(JSON.stringify({ ...JSON.parse(kept), t: Date.now() - 6 * 60e3 })), null, 'too long ago');
    await phone.close();
    const desk = await browser.newPage(); await desk.addInitScript(r => localStorage.setItem('koop.run.last', r), kept); await desk.goto(at);
    assert.equal(await desk.evaluate(() => window.__koopResume), null, 'only phones: on a PC two windows can be seen at once'); await desk.close();
  }
  // A comparison interrupted before the first result cannot start the game or open the other page on its own.
  // The second renderer can still finish a comparison that the player started.
  for (const handedOver of [false, true]) {
    const tab = await browser.newPage();
    await tab.route('**/speed-card.js', r => r.fulfill({ path: path.join(root, 'public/app-ext/speed-card.js') }));
    await tab.goto(at);
    const state = await tab.evaluate(async other => {
      const key = 'seoulworld-rpg.speed.v1', start = document.getElementById('start'), calls = [];
      const results = other ? { now: { closed: true } } : {};
      sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), place: { x: 3, z: 4 }, tries: { new: 2 }, results }));
      document.getElementById('loading').style.display = 'none';
      start.disabled = false; start.click = () => calls.push('start');
      window.__koopRenderer = {};
      window.__game = { st: { pos: { x: 5, z: 6 } }, worldFrames: 10, safeTeleport(x, z) { calls.push([x, z]); } };
      const card = (await import('/speed-card.js')).speedCard();
      await new Promise(resolve => setTimeout(resolve, 50));
      return [calls, !!card.results, sessionStorage.getItem(key)];
    }, handedOver);
    assert.deepEqual(state, handedOver ? [['start', [3, 4]], true, null] : [[], false, null]);
    if (!handedOver) {
      await tab.click('#speed-card .chip');
      await Promise.all([tab.waitForURL('**/?mirror=1'), tab.click('#speed-card .mirror')]);
    }
    await tab.close();
  }
  console.log('[PASS] no reload in play, graphics recover in place, links and graphics settings still work');
} finally { await browser.close(); server.close(); }

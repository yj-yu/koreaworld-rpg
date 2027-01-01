// 신의 권능을 지우거나 숨기지 못하게 지킨다 (프로젝트 소유자 결정, 2026-12-27. AGENTS.md 1장 예외).
// 터치 화면의 권능 단추(#mb-btn-power)와 그 안의 변신, 순간이동, 그리고 지도 카드의 바로 이동(#mp-warp)이 있어야 한다.
// 정적 검사: node tests/god-powers-kept.mjs (test:oss, CI)
// 브라우저 검사: npm run build 뒤 node tests/god-powers-kept.mjs --browser (430 x 932 터치 화면에서 실제로 눌러 본다)
// 이 검사가 막으면 검사를 고치지 말고 소유자에게 먼저 묻는다.
import fs from 'node:fs';
import path from 'node:path';
const read = f => fs.readFileSync(f, 'utf8');
const fails = [], need = (ok, msg) => { if (!ok) fails.push(msg); };

const mobile = read('public/mobile/mobile.js'), html = read('index.html'), card = read('public/ui/map-place.js');
need(/mkAct\('mb-btn-power'/.test(mobile), 'the Powers button (#mb-btn-power) is not made in public/mobile/mobile.js');
const powers = mobile.match(/const POWERS = \[([\s\S]*?)\n  \];/)?.[1] || '';
need(/\['suit',[^\n]*onActionG/.test(powers), 'POWERS has no suit entry that calls onActionG');
need(/\['warp',[^\n]*toggleBig/.test(powers), 'POWERS has no warp entry that opens the map');
const shown = [...mobile.matchAll(/btnPower\.hidden\s*=\s*([^;]+);/g)].map(m => m[1].trim());
need(shown.length === 1 && shown[0] === 'fl', 'the Powers button may be hidden only in flight, where Land takes its place (btnPower.hidden = fl), found: ' + (shown.join(' | ') || 'nothing'));
need(/powersEl\.hidden = !on/.test(mobile) && /btnPower\.onpointerdown/.test(mobile) && /btnPower\.onpointerup/.test(mobile), 'the Powers list no longer opens on a press and picks on release');
const place = html.match(/<div id="map-place"[\s\S]*?<\/div>/)?.[0] || '';
need(/<button type="button" id="mp-warp">/.test(place), 'Go now (#mp-warp) is missing from the map card in index.html');
need(/warp\.onclick[\s\S]{0,400}safeTeleport/.test(card), 'Go now (#mp-warp) no longer teleports in public/ui/map-place.js');
need(/warp\.(hidden|disabled|remove)|warp\.style/.test(card) === false, 'public/ui/map-place.js hides, disables or removes Go now');

// 숨기는 CSS: 실내와 지하철 안, [hidden] 속성 말고는 이 넷을 겨냥해 감추지 못한다
const NAMES = /#mb-btn-power|#mb-powers|\.mb-power\b|#mp-warp/, HIDE = /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(\.0+)?\s*(!important)?\s*[;}]|pointer-events\s*:\s*none/;
const OK = /\[hidden\]|\.metro-inside|\.hm-in|\.ci-inside/;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = [...walk('src'), ...walk('public').filter(f => !/^public\/(chunks|assets|models|i18n|data)\//.test(f))].filter(f => /\.(css|js|mjs)$/.test(f)).concat('index.html');
for (const f of files) {
  const s = read(f);
  if (!NAMES.test(s)) continue;
  for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!HIDE.test(m[2] + '}')) continue;
    for (const sel of m[1].split(/,(?![^()]*\))/)) if (NAMES.test(sel) && !OK.test(sel)) fails.push(`${f}: "${sel.trim().slice(-90)}" hides a god power`);
  }
  // 다른 파일의 스크립트가 손대는 것도 본다
  if (/\.(js|mjs)$/.test(f) && !['public/mobile/mobile.js', 'public/ui/map-place.js', 'public/interact/indoor-ui.js'].includes(f.replaceAll('\\', '/')) && /mb-btn-power|mb-powers|mp-warp/.test(s))
    need(!/(mb-btn-power|mb-powers|mp-warp)[^\n]{0,120}(\.remove\(|hidden\s*=|display\s*=|\.disabled\s*=)/.test(s), `${f}: a script hides or removes a god power`);
}

if (process.argv.includes('--browser')) {
  const { chromium } = await import('playwright');
  const url = process.argv.find(a => /^https?:/.test(a)) || 'http://127.0.0.1:4173/';
  const br = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await br.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true })).newPage();
  try {
    await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
    await p.goto(url);
    await p.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, { timeout: 240000 });
    await p.evaluate(() => document.getElementById('start').click());
    await p.waitForFunction(() => window.__game?.st?.mode === 'walk' && document.getElementById('mb-btn-power'), null, { timeout: 240000 });
    await p.evaluate(() => { for (const id of ['ui-coach', 'toast']) document.getElementById(id)?.remove(); });
    const seen = sel => p.evaluate(q => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); if (!r || !r.width || getComputedStyle(e).visibility === 'hidden') return false; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && (t === e || e.contains(t)); }, sel);
    await p.waitForFunction(() => document.getElementById('mb-btn-power').getBoundingClientRect().width > 0, null, { timeout: 60000 });
    need(await seen('#mb-btn-power'), 'browser: the Powers button is not on top of the walking screen of a phone');
    const mid = async sel => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
    // 한 번 누르면 펼쳐진 채 남는다
    const b = await mid('#mb-btn-power');
    await p.touchscreen.tap(b.x, b.y); await p.waitForTimeout(300);
    if (process.argv.includes('--shot')) await p.screenshot({ path: process.argv[process.argv.indexOf('--shot') + 1] + '-open.png' });
    await p.touchscreen.tap(b.x, b.y); await p.waitForTimeout(900);
    need(await p.evaluate(() => document.getElementById('mb-powers').hidden), 'browser: a second tap on Powers does not fold the list');
    await p.touchscreen.tap(b.x, b.y); await p.waitForTimeout(300);
    for (const k of ['suit', 'warp']) need(await seen(`#mb-powers [data-power=${k}]`), `browser: ${k} is not shown after a tap on Powers`);
    // 순간이동: 지도가 열리고 장소를 누르면 바로 이동이 보인다
    const w = await mid('#mb-powers [data-power=warp]');
    await p.touchscreen.tap(w.x, w.y);
    await p.waitForFunction(() => window.__game.map.bigOpen, null, { timeout: 20000 }).catch(() => fails.push('browser: Teleport in Powers did not open the map'));
    await p.waitForFunction(() => window.__game.screens?.place, null, { timeout: 60000 }); await p.waitForTimeout(4000);
    await p.touchscreen.tap(Math.round(430 * .64), Math.round(932 * .55));
    await p.locator('#mp-warp').waitFor({ state: 'visible', timeout: 20000 }).catch(() => fails.push('browser: Go now is not shown after pressing a place on the map'));
    if (process.argv.includes('--shot')) await p.screenshot({ path: process.argv[process.argv.indexOf('--shot') + 1] + '-map.png' });
    await p.evaluate(() => { const m = window.__game.map; if (m.bigOpen) m.toggleBig(); }); await p.waitForTimeout(600);
    // 누른 채 변신까지 끌었다 떼면 난다
    const cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', b.x, b.y); await p.waitForTimeout(200);
    const s = await mid('#mb-powers [data-power=suit]');
    for (let i = 1; i <= 6; i++) { await touch('touchMove', b.x + (s.x - b.x) * i / 6, b.y + (s.y - b.y) * i / 6); await p.waitForTimeout(40); }
    await touch('touchEnd'); await p.waitForTimeout(700);
    await p.evaluate(() => dispatchEvent(new PointerEvent('pointerdown'))); // 변신 장면 건너뛰기
    await p.waitForFunction(() => window.__game.st.mode === 'fly', null, { timeout: 30000 }).catch(() => fails.push('browser: dragging from Powers to Suit up did not start flight'));
    const shot = process.argv.includes('--shot') && process.argv[process.argv.indexOf('--shot') + 1];
    if (shot) await p.screenshot({ path: shot + '-fly.png' });
  } finally { await br.close(); }
}

if (fails.length) { console.error('[FAIL] god powers kept (ask the project owner before changing this test)\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('[PASS] god powers kept: the Powers button, Suit up, Teleport and Go now on the map are present and not hidden');

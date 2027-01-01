// Run with ui:visual against local builds of the branch head before and after critic round 29.
// Phone portrait 390x664 and phone landscape 844x340 (touch), English. The player takes over a Seoul citizen and is
// moved to Choryang 2-dong in Busan (329 km from home). Captured: the expanded place card with the nearby pill,
// the open nearby list, a city quiz card, and the phone home weather line.
// Before: the pill and the open list sat on the card text, the goal line and Follow, the quiz took 29% of the
// portrait screen, the out-of-area goal line only said 'Schedule paused', and the place label broke at '2- / dong'.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { sport: [390, 664, true], sland: [844, 340, true] };

// Line boxes of the card text (place lines, goal line, Follow) covered by a floating card, as in ui-overlap-check textHits
const probe = () => {
  const own = ['#hud', '#npc-life-btn'].map(s => document.querySelector(s)).filter(Boolean), out = [];
  const fl = ['#ui-nearby', '#journey-radio', '#city-quiz', '#toast', '#ui-lite'].map(s => document.querySelector(s)).filter(e => e?.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }));
  for (const o of own) {
    const w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.data.trim() || !n.parentElement.checkVisibility({ visibilityProperty: true })) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) for (const f of fl) {
        const q = f.getBoundingClientRect(), x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        if (x > 2 && y > 2) out.push('#' + f.id + ' on "' + n.data.trim().slice(0, 24) + '"');
      }
    }
  }
  return [...new Set(out)];
};

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 29; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('lowspec', '1');
  target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  console.log('[r29] start', JSON.stringify(await page.evaluate(() => document.querySelector('.ld-pick')?.innerText.replace(/\s+/g, ' '))));
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.locator('#koop-me.on button.y').click();
  await page.waitForTimeout(1500);
  // Choryang 2-dong, Dong-gu, Busan (near Busan Station)
  await page.evaluate(async () => { const g = window.__game, O = g.manifest.origin; await g.safeTeleport((129.0395 - O.lon) * O.kx, -(35.1160 - O.lat) * O.kz); });
  await page.waitForFunction(() => /Choryang/.test(document.getElementById('where')?.textContent || ''), null, { timeout: 120000 });
  await page.evaluate(() => window.__game.loadCities?.()).catch(() => {});
  await page.waitForTimeout(6000);
  const fake = await page.evaluate(() => {
    if (document.querySelector('#ui-nearby > div > .on')) return null;
    const c = Object.assign(document.createElement('div'), { id: 'journey-top', className: 'on' });
    c.innerHTML = '<b>🌀 팽이치기</b><div>느려질 때 채로 치세요. 너무 자주 치면 넘어져요. 60초 넘게 돌려 보세요</div><button type="button">🌀 돌리기</button>';
    document.body.appendChild(c); return c.id;
  });
  await page.waitForTimeout(800);
  const lines = () => page.evaluate(() => ({ where: document.getElementById('where')?.innerText, goal: document.querySelector('#hud .hm-w, #explore-plan')?.innerText?.replace(/\s+/g, ' ').slice(0, 90) }));
  console.log('[r29] lines', page.viewportSize().width, JSON.stringify(await lines()));
  const SEL = '#hud, #npc-life-btn, #ui-nearby';
  await page.evaluate(() => { const h = document.getElementById('hud'); if (!h.classList.contains('xp')) document.getElementById('where').click(); });
  await page.waitForTimeout(1200);
  console.log('[r29] card', page.viewportSize().width, JSON.stringify(await page.evaluate(probe)));
  await capture('place-card', SEL);
  await page.evaluate(() => { const h = document.getElementById('hud'); if (h.classList.contains('xp')) h.click(); });
  await page.waitForTimeout(900);
  await page.evaluate(() => { const t = document.getElementById('ui-nearby'); if (t) { t.hidden = false; t.open = true; } });
  await page.waitForTimeout(900);
  console.log('[r29] nearby', page.viewportSize().width, JSON.stringify(await page.evaluate(probe)));
  await capture('nearby-open', SEL);
  await page.evaluate(() => { document.getElementById('ui-nearby').open = false; });
  const quiz = await page.evaluate(() => { const q = document.getElementById('city-quiz'); if (!q) return false; q.innerHTML = '<button type="button" class="qz-x" data-i="-1">✕</button><div class="qz-k"><span>부산</span> 퀴즈</div><div class="qz-q">광역시 6곳 가운데 인구 순위는?</div><div class="qz-o"><button type="button" data-i="0"><kbd>1</kbd><span>1위</span></button><button type="button" data-i="1"><kbd>2</kbd><span>2위</span></button><button type="button" data-i="2"><kbd>3</kbd><span>3위</span></button></div><div class="qz-f"><span class="qz-h">1, 2, 3 키로 답, Esc 넘기기</span><button type="button" data-off="1">퀴즈 그만 보기</button></div>'; q.classList.add('on'); return true; });
  if (quiz) {
    await page.waitForTimeout(1200);
    console.log('[r29] quiz', page.viewportSize().width, JSON.stringify(await page.evaluate(() => { const r = document.getElementById('city-quiz').getBoundingClientRect(); return { box: [r.width, r.height].map(Math.round), screen: Math.round(100 * r.width * r.height / innerWidth / innerHeight) + '%' }; })), JSON.stringify(await page.evaluate(probe)));
    await capture('city-quiz', '#hud, #npc-life-btn, #city-quiz');
    await page.evaluate(() => { const q = document.getElementById('city-quiz'); q.classList.remove('on'); q.innerHTML = ''; });
  }
  if (fake) await page.evaluate(id => document.getElementById(id)?.remove(), fake);
  await page.evaluate(() => document.getElementById('mb-phone')?.click());
  await page.locator('#ph.on .ph-w').waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  console.log('[r29] weather', JSON.stringify(await page.evaluate(() => document.querySelector('#ph .ph-w button')?.innerText.replace(/\s+/g, ' '))));
  await capture('phone-weather', '#ph .ph-local');
}

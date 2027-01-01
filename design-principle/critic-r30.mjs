// Run with ui:visual against local builds of the branch head before and after critic round 30.
// Phone portrait 390x664, phone landscape 844x340 and 844x390 (touch), English. The player takes over a Seoul citizen and
// is moved to Bongcheon-dong, Gwanak-gu. Captured: the low-spec prompt (#ui-lite) with the first-time guide showing and
// with the place card open, search results for 'hospital' and 'pharmacy', the text after pressing Together (and 9 s later,
// the Together server is not reachable from a local preview) and after pressing the car button.
// Before: #ui-lite sat on the guide card and on the landscape top bar and name pill, 'hospital' listed Pyongyang hospitals
// first, 'pharmacy' found nothing, and the Together and car buttons gave no text.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { sport: [390, 664, true], sland: [844, 340, true], land: [844, 390, true] };

// #ui-lite against the top bar, name pill, guide card and place group (more than 2 px), as in ui-overlap-check liteHits
const liteProbe = () => {
  const l = document.getElementById('ui-lite'), on = e => e && e.getClientRects().length && e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  if (!on(l)) return 'hidden';
  const a = l.getBoundingClientRect(), out = [];
  for (const q of ['#mb-top', '#life-pill', '#ui-coach', '#explore-plan']) {
    const e = document.querySelector(q); if (!on(e)) continue;
    const b = e.getBoundingClientRect(), w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (b.width > 4 && b.height > 4 && w > 2 && h > 2) out.push(q + ' ' + Math.round(w) + 'x' + Math.round(h));
  }
  return out;
};
const offerLite = () => {
  const g = window.__game;
  if (g.offerLite) return g.offerLite();
  const box = Object.assign(document.createElement('div'), { id: 'ui-lite' });
  box.innerHTML = '<p>화면이 많이 끊기네요. 최저 화질로 다시 열면 훨씬 가볍습니다. 있던 자리에서 이어집니다.</p><div><button type="button" class="ui-b pri">최저 화질로 열기</button><button type="button" class="ui-b">그대로 하기</button></div>';
  document.body.append(box);
};
const toastText = () => { const t = document.querySelector('#toast'); return t && +getComputedStyle(t).opacity > .05 ? t.innerText.replace(/\s+/g, ' ') : ''; };

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 30; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const W = page.viewportSize().width + 'x' + page.viewportSize().height;
  const target = new URL(url);
  for (const [k, v] of [['lang', 'en'], ['lowspec', '1'], ['touch', '1']]) target.searchParams.set(k, v);
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.locator('#koop-me.on button.y').click();
  await page.waitForTimeout(1500);
  // Bongcheon-dong, Gwanak-gu
  await page.evaluate(async () => { const g = window.__game, O = g.manifest.origin; await g.safeTeleport((126.9415 - O.lon) * O.kx, -(37.4823 - O.lat) * O.kz); });
  await page.waitForFunction(() => /Bongcheon|Gwanak/.test(document.getElementById('where')?.textContent || ''), null, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(4000);
  const coach = await page.evaluate(() => !!document.querySelector('#ui-coach.open'));
  // 1. low-spec prompt with the guide card
  await page.evaluate(offerLite);
  await page.waitForTimeout(1300);
  console.log('[r30] lite+guide', W, 'guide open', coach, JSON.stringify(await page.evaluate(liteProbe)));
  await capture('lite-guide', '#ui-lite, #ui-coach, #mb-top, #life-pill', { allowMissing: true });
  await page.evaluate(() => document.getElementById('ui-lite')?.remove());
  // 2. with the place card open
  await page.evaluate(() => { const h = document.getElementById('hud'); if (!h.classList.contains('xp')) document.getElementById('where').click(); });
  await page.waitForTimeout(1000);
  await page.evaluate(offerLite);
  await page.waitForTimeout(1300);
  console.log('[r30] lite+card', W, JSON.stringify(await page.evaluate(liteProbe)));
  await capture('lite-card', '#ui-lite, #hud, #mb-top, #life-pill', { allowMissing: true });
  await page.evaluate(() => { document.getElementById('ui-lite')?.remove(); const h = document.getElementById('hud'); if (h.classList.contains('xp')) h.click(); });
  await page.waitForTimeout(800);
  // 3. search
  for (const q of ['hospital', 'pharmacy']) {
    await page.evaluate(() => document.getElementById('mb-search').click());
    await page.locator('#sw-inp').waitFor({ state: 'visible', timeout: 60000 });
    await page.locator('#sw-inp').fill(q);
    await page.waitForTimeout(5000);
    console.log('[r30] search', W, q, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#sw-list [data-i]')].slice(0, 5).map(b => b.innerText.replace(/\s+/g, ' ')))));
    await capture('search-' + q, '#sw-srch');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.closeModals?.());
    await page.waitForTimeout(800);
  }
  // 4. Together and car buttons (toast text within a second, failure notice after 8 s)
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.opacity = 0; });
  await page.locator('#mb-net').tap();
  await page.waitForTimeout(900);
  console.log('[r30] together 0.9s', W, JSON.stringify(await page.evaluate(toastText)), await page.evaluate(() => document.getElementById('mb-net')?.getAttribute('aria-label')));
  await capture('together-press', '#toast, #mb-net', { allowMissing: true });
  let fail = '';
  for (let i = 0; i < 20 && !/connect|reach/i.test(fail); i++) { await page.waitForTimeout(500); fail = await page.evaluate(toastText); }
  console.log('[r30] together fail', W, JSON.stringify(fail));
  await capture('together-fail', '#toast, #mb-net', { allowMissing: true });
  await page.locator('#mb-net').tap();
  await page.waitForTimeout(900);
  console.log('[r30] together off', W, JSON.stringify(await page.evaluate(toastText)));
  await page.waitForTimeout(2500);
  await page.locator('#mb-btn-car').tap();
  await page.waitForTimeout(1000);
  console.log('[r30] car 1s', W, JSON.stringify(await page.evaluate(toastText)));
  await capture('car-call', '#toast, #mb-btn-car', { allowMissing: true });
}

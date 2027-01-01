// Run with ui:visual against local builds of the branch head before and after critic round 28.
// Desktop 1280x720, phone portrait 390x664 and phone landscape 844x340 (touch), English. The player is moved
// to Sujin 1-dong in Seongnam (outside Seoul), then the big map and Quests window heads are captured: the place
// label used to sit beside the title over the centre icon row ('Sujin 1-dong, ... (수진1동 수정구 성남시 경기)').
// The phone home weather line is captured too (it used to end in an untranslated '(평년 추정)').
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { desk: [1280, 720, false], sport: [390, 664, true], sland: [844, 340, true] };

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 28; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('lowspec', '1');
  if (page.viewportSize().width < 900) target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.locator('#koop-me.on button.y').click();
  await page.waitForTimeout(1500);
  // Sujin 1-dong, Sujeong-gu, Seongnam (outside Seoul, so the regional dong table is used)
  await page.evaluate(async () => { const g = window.__game, O = g.manifest.origin; await g.safeTeleport((127.1399 - O.lon) * O.kx, -(37.4375 - O.lat) * O.kz); });
  await page.waitForFunction(() => /Sujin/.test(document.getElementById('where')?.textContent || ''), null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  // The critic's acceptance probe (/tmp/r28/ovh.js __wh): place label boxes against every button, kbd, strong, details of the same head
  const wh = () => page.evaluate(() => { const o = []; for (const e of document.querySelectorAll('.wh-here, .map-here')) { if (!e.checkVisibility() || !e.textContent.trim()) continue; const r = e.getBoundingClientRect(), head = e.closest('.world-head'); for (const b of head.querySelectorAll('button,kbd,strong,details')) { if (!b.checkVisibility() || b.contains(e)) continue; const q = b.getBoundingClientRect(), ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (ox > 2 && oy > 2) o.push((b.title || b.tagName) + ' ' + Math.round(ox) + 'x' + Math.round(oy)); } } return { hits: o, labels: [...document.querySelectorAll('.world .wh-here, .world .map-here')].filter(e => e.checkVisibility() && e.textContent.trim()).map(e => e.textContent.trim()) }; });
  const open = async (fn, sel) => { await page.evaluate(`(${fn})()`); await page.locator(sel).waitFor({ timeout: 60000 }); await page.waitForTimeout(1200); };
  const close = () => page.evaluate(() => document.querySelector('.world .map-x:not([hidden]), .world .qclose')?.click());
  await open(() => window.__game.map.toggleBig(), '#bigmap .map-panel.world .world-head');
  console.log('[r28] map', page.viewportSize().width, JSON.stringify(await wh()));
  await capture('map-head', '#bigmap .world-head');
  await close(); await page.waitForTimeout(800);
  await open(() => document.getElementById('topbar').querySelectorAll('.explore-tool')[2].click(), '#quest-modal .qpanel.world .world-head');
  console.log('[r28] quests', page.viewportSize().width, JSON.stringify(await wh()));
  await capture('quests-head', '#quest-modal .world-head');
  await close(); await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById(document.body.classList.contains('mb-touch') ? 'mb-phone' : 'phone-btn')?.click());
  await page.locator('#ph.on .ph-w').waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  console.log('[r28] weather', JSON.stringify(await page.evaluate(() => document.querySelector('#ph .ph-w button small')?.textContent)));
  await capture('phone-weather', '#ph .ph-local');
}

// Run with ui:visual against local builds of the branch head before and after critic round 32.
// iPhone 15 Pro Max Safari sizes: portrait 430x739 and landscape 932x380 (touch), English, with the safe-area insets
// (portrait top 59 bottom 34, landscape left and right 59 bottom 21) set through CDP. The player takes over a Seoul citizen.
// Captured: the start screen (tap sizes), the People window on Talk, the same with the input focused and the visible
// viewport shrunk to the on-screen keyboard height, and the play HUD after accepting a delivery.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { iport: [430, 739, true], iland: [932, 380, true] };

// Same rules as ui-overlap-check checkTalkInput and TOUCH_GRID, logged for the README
const talkProbe = () => {
  const vv = visualViewport, VH = Math.min(innerHeight, vv.height + vv.offsetTop), R = s => document.querySelector(s)?.getBoundingClientRect();
  const i = R('#ni-in'), h = i && document.elementFromPoint(i.left + i.width / 2, i.top + i.height / 2);
  const foot = [...document.querySelectorAll('#npc-drawer .world-foot button')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect());
  const over = i ? foot.reduce((n, f) => n + Math.max(0, Math.min(i.right, f.right) - Math.max(i.left, f.left)) * Math.max(0, Math.min(i.bottom, f.bottom) - Math.max(i.top, f.top)), 0) : -1;
  return { input: i && [i.left, i.top, i.right, i.bottom].map(Math.round), visibleHeight: Math.round(VH), hitsItself: h?.id === 'ni-in', footOverlapPx: Math.round(over) };
};
const gridProbe = () => {
  const zone = (z, ok) => { const r = z.getBoundingClientRect(); let n = 0, bad = 0; for (let y = r.top + 10; y < r.bottom; y += 20) for (let x = r.left + 10; x < r.right; x += 20) { if (x >= innerWidth || y >= innerHeight) continue; n++; const h = document.elementFromPoint(x, y); if (!(h && (h === z || z.contains(h) || ok(h)))) bad++; } return Math.round(bad / Math.max(1, n) * 1000) / 10 + '% of ' + n; };
  return { stick: zone(document.getElementById('mb-stickzone'), h => !!h.closest('#mb-stick')), look: zone(document.getElementById('mb-look-zone'), h => !!h.closest('#mb-actions,#mb-ctx,#explore-use,#ui-lite')) };
};

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 32; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  const land = page.viewportSize().width > page.viewportSize().height;
  await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: land ? { top: 0, left: 59, right: 59, bottom: 21 } : { top: 59, left: 0, right: 0, bottom: 34 } }).catch(e => console.warn('safe area', e.message));
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const W = page.viewportSize().width + 'x' + page.viewportSize().height;
  const target = new URL(url);
  for (const [k, v] of [['lang', 'en'], ['lowspec', '1'], ['touch', '1']]) target.searchParams.set(k, v);
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.waitForTimeout(1500);
  // 1. start screen
  console.log('[r32] start buttons under 44 px', W, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#loading button')].filter(b => b.checkVisibility()).map(b => b.getBoundingClientRect()).filter(r => r.height < 43.5 && r.width > 4).length)));
  await capture('start', '#loading');
  await page.locator('#start').tap({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.locator('#koop-me.on button.y').tap();
  await page.waitForFunction(() => !document.getElementById('koop-bd'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3000);
  // 2. People window on Talk
  await page.evaluate(() => document.getElementById('ui-lite')?.remove());
  await page.evaluate(() => (document.querySelector('#mb-top') || document.getElementById('topbar'))?.querySelectorAll('.explore-tool')[1]?.click());
  await page.waitForFunction(() => document.getElementById('npc-drawer')?.classList.contains('open'), null, { timeout: 60000 });
  await page.evaluate(() => document.querySelector('#npc-drawer nav.npc-switch button')?.click());
  await page.waitForTimeout(1200);
  console.log('[r32] talk', W, JSON.stringify(await page.evaluate(talkProbe)));
  await capture('talk', '#npc-drawer');
  // 3. input focused, visible viewport shrunk to the keyboard height (iOS keeps the layout viewport)
  await page.evaluate(() => document.getElementById('ni-in')?.focus());
  await page.evaluate(kb => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => kb }); visualViewport.dispatchEvent(new Event('resize')); }, land ? 230 : 400);
  await page.waitForTimeout(900);
  console.log('[r32] talk+keyboard', W, JSON.stringify(await page.evaluate(talkProbe)));
  await capture('talk-keyboard', '#npc-drawer');
  await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); document.activeElement?.blur(); document.querySelector('#npc-drawer #ni-close')?.click(); });
  await page.waitForTimeout(1200);
  // 4. play HUD after accepting a delivery
  await page.evaluate(() => document.querySelector('#ui-coach.open #uc-skip')?.click());
  await page.locator('#god-wish.min .chip').waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  await page.evaluate(() => window.__game.quests?.startJob?.('delivery'));
  await page.waitForTimeout(3500);
  console.log('[r32] job grid', W, JSON.stringify(await page.evaluate(gridProbe)));
  await capture('job', '#quest-hud, #god-wish, #explore-plan, #npc-life-btn, #mb-root, #life-pill, #mb-top, #hud-time', { allowMissing: true });
}

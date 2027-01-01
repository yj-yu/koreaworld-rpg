// Run with ui:visual against local builds of the branch head before and after critic round 33.
// iPhone 15 Pro Max Safari sizes: portrait 430x739 and landscape 932x380 (touch), English, with the safe-area insets
// (portrait top 59 bottom 34, landscape left and right 59 bottom 21) set through CDP. The player takes over a Seoul citizen.
// Captured after accepting a delivery: the folded job line, the expanded job card on foot, in the car and in flight,
// and the flight start toast. Each step logs what covers a touch control (same rule as ui-overlap-check COVER).
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { iport: [430, 739, true], iland: [932, 380, true] };

// Same rule as ui-overlap-check COVER, logged for the README
export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 33; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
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
  await page.locator('#start').tap({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.locator('#koop-me.on button.y').tap();
  await page.waitForFunction(() => !document.getElementById('koop-bd'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(3000);
  await page.evaluate(() => { document.getElementById('ui-lite')?.remove(); document.querySelector('#ui-coach.open #uc-skip')?.click(); });
  await page.locator('#god-wish.min .chip').waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  await page.evaluate(() => window.__game.quests?.startJob?.('delivery'));
  await page.waitForTimeout(3500);
  const SEL = '#quest-hud, #god-wish, #explore-plan, #npc-life-btn, #mb-root, #life-pill, #mb-top, #hud-time, #hud, #toast';
  const until = m => page.waitForFunction(x => window.__game.st.mode === x, m, { timeout: 40000, polling: 250 }).then(() => true, () => false);
  const expand = () => page.evaluate(() => { const t = document.querySelector('#quest-hud .qh-top'); if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); });
  const covers = () => page.evaluate(() => {
    const vis = e => e && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), out = [];
    const ctl = [...document.querySelectorAll('#mb-ctx > *, #mb-actions .mb-act-btn, #speed, #mb-root .mb-ext, #god-wish .chip, #veh-cycle, #mb-btn-view')].filter(vis);
    for (const a of ['#quest-hud', '#toast', '#god-wish']) {
      const e = document.querySelector(a); if (!vis(e)) continue; const r = e.getBoundingClientRect();
      for (const c of ctl) { if (e.contains(c) || c.contains(e)) continue; const b = c.getBoundingClientRect(), w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top); if (w > 2 && h > 2) out.push(a + ' over ' + (c.id || c.className.split(' ')[0])); }
    }
    return { line: document.querySelector('#quest-hud .qh-title')?.innerText?.replace(/\s+/g, ' ').slice(0, 90), covers: out };
  });
  console.log('[r33] job folded', W, JSON.stringify(await covers()));
  await capture('job', SEL, { allowMissing: true });
  await expand(); await page.waitForTimeout(800);
  console.log('[r33] job card', W, JSON.stringify(await covers()));
  await capture('job-card', SEL, { allowMissing: true });
  await page.evaluate(() => document.getElementById('mb-btn-car')?.click());
  if (await until('drive')) {
    await page.waitForTimeout(2500); await expand(); await page.waitForTimeout(600);
    console.log('[r33] job card in car', W, JSON.stringify(await covers()));
    await capture('job-car', SEL, { allowMissing: true });
    await page.evaluate(() => document.getElementById('mb-btn-car')?.click()); await until('walk'); await page.waitForTimeout(2500);
  } else console.log('[r33] car did not start');
  await expand(); await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('mb-btn-fly')?.click());
  if (await until('fly')) {
    await page.waitForTimeout(500);
    await page.evaluate(() => { const t = document.getElementById('toast'); if (t && +getComputedStyle(t).opacity < .5) { t.textContent = 'Suit up! Drag to look around, use the stick to fly. Speed up to go faster.'; t.style.opacity = 1; } });
    await page.waitForTimeout(400);
    console.log('[r33] flight', W, JSON.stringify(await covers()));
    await capture('job-fly', SEL, { allowMissing: true });
  } else console.log('[r33] flight did not start');
}

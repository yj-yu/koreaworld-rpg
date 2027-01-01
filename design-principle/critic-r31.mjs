// Run with ui:visual against local builds of the branch head before and after critic round 31.
// Phone portrait 390x664 and phone landscape 844x340 (touch), English. The player takes over a Seoul citizen.
// Captured: the People window (Friends and citizens) on Talk with a long activity line, the same with a low-spec prompt
// (#ui-lite) present, and the first-time guide card (#ui-coach) at 'Extra large' text (--uiz 1.3).
// Before: the activity line ran over the Talk, Nearby, Neighborhood tabs (portrait) or under the citizen picker
// (landscape), #ui-lite stayed on top of the open window, and the guide card at extra large text went 28 px off the left edge.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { sport: [390, 664, true], sland: [844, 340, true] };

const LONG = 'Taking the subway home after a long shift at the neighborhood clinic';
// Same rule as ui-overlap-check checkDrawerText: text ranges and buttons inside #npc-drawer overlapping by more than 2 px
const drawerProbe = () => {
  const D = document, d = D.getElementById('npc-drawer'), on = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), items = [], o = [];
  if (!d?.classList.contains('open')) return ['closed'];
  const w = D.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const e = n.parentElement; if (!n.textContent.trim() || !on(e) || e.closest('button, select, input')) continue;
    const g = D.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width > 2) items.push({ e, r, t: n.textContent.trim().slice(0, 24) });
  }
  for (const e of d.querySelectorAll('button, select, input')) if (on(e)) items.push({ e, r: e.getBoundingClientRect(), t: (e.innerText || e.value || '').trim().slice(0, 24) });
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 2 && y > 2) o.push(`"${a.t}" x "${b.t}" ${Math.round(x)}x${Math.round(y)}`);
  }
  const l = D.getElementById('ui-lite');
  if (l && on(l)) o.push('#ui-lite visible');
  return o;
};

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 31; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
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
  await page.waitForTimeout(3000);
  // 1. People window on Talk with a long activity line
  await page.evaluate(() => document.getElementById('topbar')?.querySelectorAll('.explore-tool')[1]?.click());
  await page.waitForFunction(() => document.getElementById('npc-drawer')?.classList.contains('open'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  const hold = () => page.evaluate(t => { const a = document.getElementById('ni-act'); if (a) a.textContent = t; }, LONG);
  await hold();
  await page.waitForTimeout(300);
  await hold();
  console.log('[r31] drawer', W, JSON.stringify(await page.evaluate(drawerProbe)));
  await capture('drawer-talk', '#npc-drawer');
  // 2. the same with a low-spec prompt present
  await page.evaluate(() => {
    const g = window.__game; if (g.offerLite) return g.offerLite();
    const box = Object.assign(document.createElement('div'), { id: 'ui-lite' });
    box.innerHTML = '<p>화면이 많이 끊기네요. 최저 화질로 다시 열면 훨씬 가볍습니다. 있던 자리에서 이어집니다.</p><div><button type="button" class="ui-b pri">최저 화질로 열기</button><button type="button" class="ui-b">그대로 하기</button></div>';
    document.body.append(box);
  });
  await page.waitForTimeout(1300);
  await hold();
  console.log('[r31] drawer+lite', W, JSON.stringify(await page.evaluate(drawerProbe)));
  await capture('drawer-lite', '#npc-drawer, #ui-lite', { allowMissing: true });
  await page.evaluate(() => { document.getElementById('ui-lite')?.remove(); document.querySelector('#npc-drawer #ni-close')?.click(); });
  await page.waitForTimeout(1000);
  // 3. first-time guide at extra large text
  await page.evaluate(() => { document.body.classList.add('ui-z'); document.body.style.setProperty('--uiz', 1.3); document.getElementById('ui-coach')?.classList.add('open'); });
  await page.waitForTimeout(800);
  console.log('[r31] coach xl', W, JSON.stringify(await page.evaluate(() => { const r = document.getElementById('ui-coach').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).concat(innerWidth); })));
  await capture('coach-xl', '#ui-coach');
}

// Use the game's controls and CSS with a fixed outdoor walking state.
import assert from 'node:assert/strict';

export const views = {
  mobile:[390,844,true], landscape:[844,390,true],
  short:[390,664,true], narrow:[844,340,true], small:[320,568,true],
};

export async function run({page, url, side, capture}) {
  const target = new URL(url);
  target.search = 'touch=1&lang=ko&npc=0';
  await page.goto(target.href, {waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, {timeout:150000});
  await page.evaluate(async () => {
    const g = window.__game;
    await g.ensureAll();
    g.tick(3, 1/60);
    const {mount} = await import(new URL('ui/exploration.js',document.baseURI).href);
    mount(g, () => g.ensureNpc());
    document.getElementById('loading').style.display = 'none';
    document.getElementById('mb-root')?.remove();
    document.body.className = 'explore nearby-mode';
    document.body.style.background = '#607889';
    const {createMobileTouch} = await import(new URL('mobile/mobile.js',document.baseURI).href);
    const st = {mode:'walk'};
    window.rideTaps = 0;
    window.mobile = createMobileTouch({st,keys:new Set(),onToggleCar:() => {window.rideTaps++;}});
    window.mobile.refreshContextLabels();
    await document.fonts.ready;
  });
  await page.locator('#mb-root[data-mode=walk].active').waitFor();
  await page.addStyleTag({content:'body > :not(#mb-root){display:none!important}'});
  await page.waitForTimeout(300);
  await capture('outdoor','body');
  if (side !== 'after') return;
  const buttons = ['car','fly','jump','boost'];
  const rects = await page.evaluate(names => names.map(name => {
    const el = document.getElementById('mb-btn-'+name), r = el.getBoundingClientRect();
    return { name, w:r.width, h:r.height, x:r.left, y:r.top, right:r.right, bottom:r.bottom,
      reachable:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)) };
  }),buttons);
  const stick = await page.locator('#mb-stickzone').evaluate(e => e.getBoundingClientRect().right);
  for (const [i,a] of rects.entries()) {
    assert(a.x >= stick, JSON.stringify({stick,button:a}));
    assert(a.w >= 44 && a.h >= 44 && a.reachable, JSON.stringify(a));
    for (const b of rects.slice(i+1)) {
      assert(a.right<=b.x || b.right<=a.x || a.bottom<=b.y || b.bottom<=a.y, JSON.stringify([a,b]));
    }
  }
  await page.locator('#mb-btn-car').tap();
  assert.equal(await page.evaluate(() => window.rideTaps),1);
}

// Run with ui:visual against local main and PR builds. Never contact the live room or share a real URL.
import assert from 'node:assert/strict';
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, device, side, capture }) {
  const touch = views[device][2], after = side === 'after';
  const bar = touch ? '#mb-top' : '#topbar';
  const net = page.locator(touch ? '#mb-net' : '#net-btn');
  const press = b => touch ? b.tap({timeout: 10000}) : b.click({timeout: 10000});
  await prepareCitizen(page);
  await page.addInitScript(() => {
    localStorage.setItem('univ.passport.v1', JSON.stringify({id:'review',name:'SeoulWalker',color:'#3b82f6'}));
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.shared = data.url; } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async url => { window.copied = url; } } });
  });
  await page.routeWebSocket('**/*', ws => {
    if (new URL(ws.url()).searchParams.has('room')) {
      ws.send(JSON.stringify({t: 'welcome', id: 'review', token: 'local', players: []}));
    }
  });
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('explore'));
  await page.locator('#ui-coach.open #uc-skip').click({ timeout: 60000 });
  await page.waitForFunction(() => !document.body.matches('.ui-modal,.ui-quiet,.map-open'));
  await page.evaluate(() => document.fonts.ready);
  await page.clock.setFixedTime(new Date('2026-12-20T03:15:00Z'));
  await capture('hud', bar + ',#mini');
  if (after) {
    await press(net);
  } else {
    await page.locator('#net-btn').evaluate(b => b.click());
    await page.locator('#mp-people:not([hidden])').waitFor({state: 'attached'});
    await page.locator('#mp-people').evaluate(b => b.click());
  }
  const panel = page.locator('#mp-panel');
  await panel.waitFor({ timeout: 12000 });
  await capture('panel', '#mp-panel');
  if (!after) {
    await press(panel.locator('.out'));
  } else {
    assert.equal(await net.getAttribute('data-n'), '1');
    const invite = panel.locator('.actions .go');
    await press(invite);
    const link = new URL(await page.evaluate(touch => touch ? window.shared : window.copied, touch));
    assert.equal(link.search, '?room=seoul&autojoin=1');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {value: undefined});
      Object.defineProperty(navigator, 'share', {value: undefined});
    });
    await press(invite);
    const input = panel.locator('.inv input');
    assert.ok(await input.isVisible());
    assert.equal(await input.inputValue(), link.href);
    if (touch) await press(panel.locator('.x'));
    else await page.keyboard.press('Escape');
    await panel.waitFor({state: 'hidden',timeout: 3000});
    await press(net);
    await press(panel.locator('.out'));
    assert.ok(await panel.isHidden());
    assert.equal(await net.getAttribute('data-st'), 'off');
  }
  if (touch) {
    await page.evaluate(() => window.__game.startRace(undefined, {skipCountdown: true}));
    await page.locator('#rc-act summary').tap({timeout: 30000});
    await page.locator('#rc-r').waitFor({state: 'visible'});
    assert.ok(await page.evaluate(() => {
      const map = document.querySelector('#mini').getBoundingClientRect();
      const bar = document.querySelector('#mb-top').getBoundingClientRect();
      return bar.width > 0 && (bar.top >= map.bottom || bar.left >= map.right);
    }), 'race tools clear the minimap');
    await capture('race', '#mini,#mb-top,#rc-top');
  }
}

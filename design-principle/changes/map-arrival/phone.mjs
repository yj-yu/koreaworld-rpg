import { join } from 'node:path';
import { prepareCitizen } from '../../indoor-entry.mjs';

export const views = { pc: [1280,720,false], mobile: [390,664,true] };
export async function run({page,device,side,url,capture}) {
  const touch = device === 'mobile';
  const press = s => page.locator(s)[touch ? 'tap' : 'click']();
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({body:'',contentType:'text/css'}));
  await page.goto(new URL('?lang=en' + (touch ? '&touch=1&lowspec=1' : ''),url).href, {waitUntil:'domcontentloaded'});
  await press('#start');
  await press('#koop-me.on button.y');
  await press('#ui-coach.open #uc-skip');
  await page.waitForFunction(() => window.__game?.worldFrames > 50 && window.__game.ui);
  const wait = () => page.evaluate(() => document.fonts.ready.then(() => new Promise(r =>
    requestAnimationFrame(() => requestAnimationFrame(() => r())))));
  async function view(name, selector, root) {
    await wait();
    const cuts = await page.locator(selector).evaluateAll(list =>
      list.filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map(el => [el.textContent, el.scrollWidth, el.clientWidth]));
    console.log(name, cuts);
    if (side === 'after' && cuts.length) throw Error('Text is still clipped');
    if (process.env.MAP_ORIGINALS)
      await page.screenshot({ path: join(process.env.MAP_ORIGINALS, name, device + '-' + side + '.png'), scale: 'css' });
    await capture(name, root);
  }
  await press(touch ? '#mb-phone' : '#phone-btn');
  await page.locator('#ph.on .ph-dk [data-app=msg]').waitFor();
  await page.locator('#ph .ph-agenda small').first().waitFor();
  if (side === 'after') await page.waitForFunction(() =>
    /Current goal\s+\d+.*m/.test(document.querySelector('#ph .ph-agenda small')?.textContent));
  await view('agenda','#ph .ph-agenda :is(b, small)','#ph');
  await press('#ph.on .ph-dk [data-app=msg]');
  await page.locator('#ph [data-page=msg] .row .t small').first().waitFor();
  // Keep the two longest labels from ui:verify fixed across the random contact lists.
  await page.locator('#ph [data-page=msg] .row .t small').nth(1).waitFor();
  await page.locator('#ph [data-page=msg] .row .t small').evaluateAll(list => {
    list[0].textContent = 'Electrical product machine operator';
    list[1].textContent = 'Elementary schooler (with guardian)';
  });
  await view('messages','#ph [data-page=msg] .row .t small','#ph');
  await press('#ph.on .ph-hb');
  await page.locator('#ph.on .ph-dk [data-app=msg]').waitFor();
  await press('#ph.on .ph-hb');
  await page.locator('#ph.on').waitFor({state:'hidden'});
  if (!touch) {
    await press('#menu-btn');
    await press('#ui-menu [data-t=quick]');
    if (!await page.locator('#ui-travel').evaluate(e => e.open)) await press('#ui-travel summary');
    await press('#ui-travel [data-a=vehicle]');
    await page.waitForFunction(() => window.__game.st.mode === 'drive');
    await page.evaluate(() => window.__game.startRace(undefined,{skipCountdown:true}));
    await page.locator('#rc-act summary').waitFor();
    await page.waitForFunction(() => /Gangnam/.test(document.getElementById('where')?.textContent));
    // Use a larger detail size so the long district name also wraps with narrower system fonts.
    await page.locator('#where').evaluate(el => el.style.setProperty('--detail-type', '15px'));
    await wait();
    const gap = await page.evaluate(() => document.querySelector('#npc-life-btn').getBoundingClientRect().top -
      document.querySelector('#hud-me .hm-t').getBoundingClientRect().bottom);
    if (side === 'after' && gap < 0) throw Error('Follow button covers the destination row');
    await view('area','#where','#mini, #hud, #npc-life-btn');
  }
}

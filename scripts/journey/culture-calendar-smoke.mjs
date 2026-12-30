// Exercise both languages with the shipped modal, styles and monthly data.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { xz } from '../lib/korea-cells.mjs';
import { chromium } from 'playwright';

const root = new URL('../../public/', import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const en of [false,true]) {
    const page = await browser.newPage({viewport:{width:320,height:650},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let reads = 0, release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== 'https://local.test') return route.abort();
      if (pathname === '/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(?:journey|app-ext\/regional|i18n|lib)\/[a-z0-9./-]+$/.test(pathname)) return route.abort();
      if (pathname === '/journey/culture-months.json') {
        reads++;
        if (reads === 1) return route.fulfill({status:503,body:'offline'});
        if (reads === 3) return route.fulfill({json:{version:2,rows:[]}});
        if (reads === 4) await held;
      }
      return route.fulfill({path:fileURLToPath(new URL('.' + pathname,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (en) await page.evaluate(() => window.__i18n.enable());
    const busan = CITY_DATA.cities.find(c => c.id === '부산');
    const regions = busan.regions.map(([lat,lon]) => {
      const [x,z] = xz(lon,lat);
      return { x,z };
    });
    await page.evaluate(async regions => {
      const { openCultureCalendar } = await import('/journey/culture-calendar.js');
      window.visits = [];
      window.skews = 0;
      window.addEventListener('koop:skew', () => window.skews++);
      window.openArchive = () => openCultureCalendar({
        position:{x:0,z:0},cities:[{id:'경남 창녕군',regions:[{x:100,z:200}]},{id:'부산',regions}],
        mark:(...args) => window.visits.push(args), travel:(...args) => window.visits.push(args)
      });
    }, regions);
    assert.equal(reads,0);
    await page.evaluate(() => window.openArchive());
    const panel = page.locator('#culture-calendar');
    const spaceFiles = [];
    page.on('request', req => {
      const path = new URL(req.url()).pathname;
      if (path.includes('/culture-spaces/')) spaceFiles.push(path);
    });
    await panel.getByRole('button',{name:en?'Retry':'다시 시도'}).click();
    const filters = panel.locator('select');
    const months = panel.locator('.culture-grid button');
    await months.first().waitFor();
    assert.equal(await filters.nth(1).inputValue(),'경남 창녕군');
    assert.equal(await months.count(),12);
    assert.match(await panel.innerText(), /382/);
    if (en) assert.doesNotMatch(await panel.innerText(),/[가-힣]/);
    await filters.last().selectOption('2026');
    assert.ok(await months.last().isDisabled());
    await filters.first().selectOption('강원');
    await filters.nth(1).selectOption('강원 홍천군');
    assert.equal(await months.count(),0);
    assert.ok(await filters.last().isDisabled());
    assert.equal(await panel.locator('.md-actions button').count(),0);
    assert.deepEqual(spaceFiles,[]);
    const spaces = panel.locator('#culture-spaces');
    const toggle = panel.locator('[aria-controls="culture-spaces"]');
    await toggle.tap();
    await spaces.locator('article').first().waitFor();
    assert.ok(await spaces.locator('article').count() > 0);
    if (en) assert.doesNotMatch(await spaces.innerText(), /[가-힣]/);
    assert.deepEqual(spaceFiles.filter(p => p.endsWith('.json')), ['/journey/culture-spaces/gw.json']);
    await toggle.tap();
    assert.equal(await spaces.locator('article').count(),0);
    // Reopening a district must not reload the province, even after two other visits.
    const visitSpaces = async (province, district) => {
      await filters.first().selectOption(province);
      await filters.nth(1).selectOption(province + ' ' + district);
      await toggle.tap();
      await spaces.locator('article').first().waitFor();
      const text = await spaces.innerText();
      await toggle.tap();
      return text;
    };
    const first = await visitSpaces('강원', '홍천군');
    await visitSpaces('경기', '용인시');
    await visitSpaces('제주', '제주시');
    assert.equal(await visitSpaces('강원', '홍천군'), first);
    assert.deepEqual(spaceFiles.filter(p => p.endsWith('.json')).map(p => p.split('/').pop()),
      ['gw.json', 'gg.json', 'jj.json']);
    await visitSpaces('경남', '창원시');
    assert.equal(await visitSpaces('강원', '홍천군'), first);
    assert.deepEqual(spaceFiles.filter(p => p.endsWith('.json')).map(p => p.split('/').pop()),
      ['gw.json', 'gg.json', 'jj.json', 'gn.json', 'gw.json']);
    await filters.nth(1).selectOption('강원 인제군');
    assert.equal(await months.count(),12);
    assert.ok(await filters.last().isEnabled());
    assert.equal(await panel.locator('.md-actions button').count(),0);
    await panel.getByRole('button',{name:en?'Nearby area':'가까운 지역'}).click();
    await panel.locator('.culture-grid button:enabled').first().tap();
    assert.equal(await panel.locator('[aria-pressed=true]').count(),1);
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert.equal(reads,2);
    await panel.locator('.md-actions button').first().tap();
    assert.deepEqual(await page.evaluate(() => window.visits),[[100,200,'경남 창녕군']]);
    await page.evaluate(() => window.openArchive());
    assert.equal(await page.evaluate(() => window.skews),1);
    await panel.getByRole('button',{name:en?'Retry':'다시 시도'}).click();
    await panel.locator('.md-header button').click();
    await panel.waitFor({state:'detached'});
    release();
    await page.evaluate(() => window.openArchive());
    assert.equal(await months.count(),12);
    await filters.first().selectOption('부산');
    await filters.nth(1).selectOption('부산 강서구');
    assert.ok(await toggle.isHidden());
    assert.equal(await panel.locator('.md-actions button').count(),0);
    await filters.nth(1).selectOption('부산 수영구');
    assert.equal(await panel.locator('.md-actions button').count(),2);
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await panel.locator('.md-actions button').last().tap();
    assert.deepEqual(await page.evaluate(() => window.visits.at(-1)),[regions[1].x,regions[1].z,'부산 수영구']);
    assert.equal(reads,5);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('[PASS]', en ? 'en' : 'ko', 'culture calendar, retry, skew, cancellation and marking');
  }
} finally {
  await browser.close();
}

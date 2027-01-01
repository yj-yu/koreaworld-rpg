// Run manually after editing the archive controls, data or English dictionary.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = new URL('../../public/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const en of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 650 }, hasTouch: true, isMobile: true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let reads = 0, release;
    const waiting = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== 'https://schools.test') return route.abort();
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body:
        '<meta charset=utf-8><meta name="viewport" content="width=device-width"><body></body>' });
      if (!/^\/(?:journey|app-ext\/regional|i18n|lib)\/[a-z0-9./-]+$/.test(pathname)) return route.abort();
      if (/^\/journey\/school-years\/.*json$/.test(pathname)) {
        if (++reads === 1) return route.fulfill({ status: 503, body: 'Offline' });
        if (reads === 4) return route.fulfill({ json: [null, [], []] });
        if (reads === 6) await waiting;
      }
      return route.fulfill({ path: fileURLToPath(new URL('.' + pathname, base)) });
    });
    await page.goto('https://schools.test/');
    await page.addScriptTag({ url: '/i18n/i18n.js' });
    if (en) await page.evaluate(() => window.__i18n.enable());
    await page.evaluate(async () => {
      const { openSchoolYears } = await import('/journey/school-years.js');
      const cities = Object.freeze({ '강원 홍천군': 42 });
      window.openYears = () => openSchoolYears({}, { core: { current: { id: '강원 홍천군' }, saved: { cities } } });
    });
    assert.equal(reads, 0);
    await page.evaluate(() => window.openYears());
    const panel = page.locator('#school-years');
    const click = label => panel.getByRole('button', { name: label, exact: true }).tap();
    const fields = panel.locator('select');
    const rows = panel.locator('.school-line');
    await click(en ? 'Retry' : '다시 시도');
    await rows.first().waitFor();
    assert.equal(await fields.nth(1).inputValue(), '홍천군');
    assert.equal(await rows.count(), 5);
    assert.match(await panel.innerText(), /1 \/ 127/);
    assert.match(await rows.first().innerText(), /1993/);
    if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
    await panel.locator('.md-actions button').last().tap();
    assert.match(await panel.innerText(), /6-10 \/ 38/);
    await fields.nth(2).selectOption('1990');
    await fields.nth(3).selectOption('0');
    await click(en ? 'Year quiz' : '연도 맞히기');
    const choices = panel.locator('.school-choices button');
    await choices.first().tap();
    assert.equal(await panel.locator('.school-earliest').count(), 1);
    assert(await choices.last().isDisabled());
    assert.equal(reads, 3);
    await fields.first().selectOption('경남');
    await click(en ? 'Retry' : '다시 시도');
    await rows.first().waitFor();
    await Promise.all([page.waitForRequest('**/school-years/*.json'), fields.first().selectOption('경기')]);
    await fields.first().selectOption('제주');
    await rows.first().waitFor();
    release();
    assert.equal(reads, 7);
    await fields.nth(1).selectOption('서귀포시');
    assert.match(await rows.first().innerText(), /1983/);
    assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
    await panel.locator('.md-header button').tap();
    await panel.waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('[PASS] School album, dates, quiz, retries and province changes at 320 px');

import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { parseLoc } from '../public/contribute/submission.mjs';

const pin = 'https://www.google.com/maps/place/Test/@37.5665,126.9780,15z/data=!3d37.5796!4d126.9770';
for (const link of [pin, '37.5796, 126.9770', 'https://map.kakao.com/link/map/test,37.5796,126.9770',
  'https://map.naver.com/p?lng=126.9770&lat=37.5796', 'https://maps.google.com/?q=37.5796%2C126.9770'])
  assert.deepEqual(parseLoc(link), [37.5796, 126.977]);
for (const link of ['', '41, 127', pin.replace('37.5796', 'bad'), pin.replace('37.5796', '51.1')])
  assert.equal(parseLoc(link), null);

// The Node checks run before the workflow exports CHROMIUM_PATH.
const systemChrome = '/usr/bin/google-chrome';
const executablePath = process.env.BROWSER_EXE || process.env.CHROMIUM_PATH ||
  (await fs.access(systemChrome).then(() => systemChrome, () => undefined));
const browser = await chromium.launch({ executablePath,
  args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost' || !/^\/contribute\/(vendor\/)?[a-z0-9.-]+$/.test(url.pathname))
      return route.abort();
    const file = new URL('../public' + url.pathname, import.meta.url);
    await route.fulfill({ body: await fs.readFile(file), contentType: url.pathname.endsWith('html') ? 'text/html' : 'text/javascript' });
  });
  async function open() {
    await page.goto('http://localhost/contribute/index.html');
    await page.waitForFunction(() => !!window.__contribute, null, { timeout: 12000 });
  }
  await open();
  await page.fill('#notes', 'A handmade sample');
  await page.fill('#author', 'example');
  await page.selectOption('#kind', 'landmark');
  await page.fill('#loc', pin);
  await page.check('#rights');
  await page.click('#saveDraft');
  await page.reload();
  await page.click('#loadDraft');
  assert.equal(await page.inputValue('#notes'), 'A handmade sample');
  assert.equal(await page.isChecked('#rights'), false);
  assert.deepEqual(await page.evaluate(() => window.__contribute.state().manifest.origin), [126.977,37.5796]);
  await page.click('#clearDraft');
  await page.selectOption('#kind', 'prop');
  const result = await page.evaluate(async () => {
    const api = window.__contribute;
    const model = name => new File(['v -1 0 0\nv 1 0 0\nv 0 1 1\nf 1 2 3\n'], name + '.obj');
    let resume;
    const slow = model('first'), get = slow.arrayBuffer.bind(slow);
    slow.arrayBuffer = () => new Promise(resolve => { resume = () => resolve(get()); });
    const pending = api.loadFiles([slow]);
    await api.loadFiles([model('second')]);
    resume();
    await pending;
    return [api.state().manifest.id, !!api.state().pkgBytes, api.state().manifest.origin || null];
  });
  assert.deepEqual(result, ['second', true, null]);
  await page.click('#resetView');
  await page.check('#nobrand');
  await page.check('#rights');
  await page.waitForFunction(() => window.__contribute.state().pkg?.zip.length > 0, null, {timeout:5000});
  await page.evaluate(() => window.__contribute.loadFiles([new File(['bad'], 'bad.glb')]));
  assert.ok(await page.isDisabled('#dl') && await page.isDisabled('#issue'));
  assert.ok(await page.evaluate(() => !window.__contribute.state().pkgBytes && !window.__contribute.state().pkg));
  assert.deepEqual(errors, []);
  console.log('Submission checks passed');
} finally { await browser.close(); }

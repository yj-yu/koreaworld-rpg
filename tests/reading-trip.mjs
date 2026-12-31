import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const host = 'http://localhost:19443';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath: process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const pack = JSON.parse(readFileSync(new URL('../public/data/library-buses/74.json',import.meta.url)));
  await page.route('**/*',route => {
    const { origin, pathname } = new URL(route.request().url());
    assert.equal(origin,host);
    if (pathname === '/') return route.fulfill({ contentType:'text/html', body:'<!doctype html><dialog></dialog>' });
    if (!/^\/[\w/-]+\.(?:js|css)$/.test(pathname)) return route.abort();
    return route.fulfill({ contentType:pathname.endsWith('.js') ? 'text/javascript' : 'text/css',
      body:readFileSync(new URL('../public'+pathname,import.meta.url)) });
  });
  await page.goto(host);
  await page.evaluate(async pack => {
    const { showLibraryBus } = await import('/journey/reading-bus.js');
    const parent = document.querySelector('dialog');
    parent.showModal();
    const [name,x,z] = pack.sites[0];
    const row = { name,x,z };
    const options = { position: { x:0,z:0 } };
    const cache = {};
    window.trip = { parent, cache, options, calls:0,
      open: () => showLibraryBus(parent,options,row,74,false,cache) };
    window.fetch = async () => {
      window.trip.calls++;
      if (window.trip.calls === 1) return { ok:false, status:503 };
      return { ok:true, json:async () => pack };
    };
    window.trip.open();
  },pack);
  const dialog = page.locator('#reading-bus[open]');
  const retry = dialog.getByRole('button',{ name:'다시 시도' });
  // Two queued taps on one retired retry button must start only one read.
  await retry.evaluate(button => { button.click(); button.click(); });
  await dialog.locator('form').waitFor();
  assert.equal(await page.evaluate(() => window.trip.calls),2);
  const close = async () => {
    await dialog.locator('.md-header button').tap();
    await page.locator('#reading-bus').waitFor({ state:'detached' });
  };
  await close();
  // Reopen after moving to the farthest terminal. Do not decode a second
  // copy of the district just to update the displayed order and distance.
  const result = await page.evaluate(() => {
    const { cache, options, open } = window.trip;
    const previous = cache.data;
    const far = previous.terms.at(-1);
    options.position.x = far.x;
    options.position.z = far.z;
    open();
    const { terms, pairs } = cache.data;
    return { calls:window.trip.calls, same:previous===cache.data, distance:terms[0].distance,
      nearest:terms[0]===far && pairs[0].terminal===far };
  });
  assert.deepEqual(result,{ calls:2, same:true, distance:0, nearest:true });
  await close();
  await page.evaluate(() => {
    window.trip.cache.data = null;
    window.fetch = () => new Promise(resolve => {
      window.trip.fail = () => resolve({ ok:false, status:503 });
    });
    window.trip.open();
    window.trip.parent.close();
    window.trip.fail();
  });
  await page.locator('#reading-bus').waitFor({ state:'detached' });
  assert.equal(await page.evaluate(() => window.trip.cache.data),null);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}

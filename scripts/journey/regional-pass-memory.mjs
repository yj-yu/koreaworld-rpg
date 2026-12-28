import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

// Keep the pass controller alive like the game does. A closed dialog should
// not keep the last section's buttons, closures or text nodes alive.
const executablePath = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium']
  .find(path => path && existsSync(path));
const browser = await chromium.launch({ executablePath });
try {
  for (const english of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 360, height: 760 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://pass.test') return route.abort();
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' });
      if (!/^\/[a-z-]+\.js$/.test(url.pathname)) return route.abort();
      const file = new URL('../../public/journey/regional-pass' + url.pathname, import.meta.url);
      return route.fulfill({ contentType: 'text/javascript', body: readFileSync(file) });
    });
    await page.goto('https://pass.test/');
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(async en => {
      const { connect } = await import('/index.js');
      const pass = window.pass = await connect({ saved: {}, english: () => en });
      const refs = window.refs = [];
      const close = async (reopen = false) => {
        const dialog = document.querySelector('dialog[open]');
        refs.push(new WeakRef(dialog), new WeakRef(dialog.querySelector('button')));
        const closed = new Promise(resolve => dialog.addEventListener('close', () => resolve(), { once: true }));
        dialog.close();
        if (reopen) pass.open();
        await closed;
        if (dialog.isConnected) throw Error('Closed dialog still connected');
      };
      for (let section = 0; section < 5; section++) {
        pass.open();
        await document.querySelectorAll('dialog button')[1 + section].onclick();
        if (document.querySelectorAll('dialog button').length < 3) throw Error('Missing routes');
        await close(true);
        pass.open();
        if (document.querySelectorAll('dialog[open]').length !== 1) throw Error('Lost ownership on rapid reopen');
        await close();
      }
    }, english);
    await cdp.send('HeapProfiler.collectGarbage');
    const live = await page.evaluate(() => refs.filter(ref => ref.deref()).length);
    console.log({ english, retained: live });
    assert.equal(live, 0, 'Controller retained detached dialogs or close buttons');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

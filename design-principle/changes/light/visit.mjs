// Check the real entry rather than importing the bench directly. Hold a
// room response across a back press to exercise a late dynamic import.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {serve} from '../seoul-coop/fixture.mjs';

async function visit(browser,url,restricted) {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  try {
    page.setDefaultTimeout(60000);
    const files=new Set();
    const errors=[];
    page.on('request',r=>{
      const name=new URL(r.url()).pathname;
      if(name.startsWith('/journey/light/')) files.add(name.slice('/journey/light/'.length));
    });
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url+'?en');
    await page.selectOption('#q-city-section','play');
    const entry=page.getByText('Visit the light workshop',{exact:true}).first();
    await entry.waitFor();
    assert.equal(files.size,0);
    const lobby=page.locator('#kw-light .lw-grid');
    const close=page.locator('#kw-light .lw-head button').last();
    const back=page.locator('#kw-light .lw-head button').first();
    const select=page.locator('.photo-lab select').first();
    // Revoke access once the quest picker has initialized its own settings.
    if(restricted) await page.evaluate(()=>{
      Object.defineProperty(window,'localStorage',{
        get(){throw new DOMException('Storage not available','SecurityError')}
      });
    });
    await entry.tap();
    await lobby.waitFor();
    assert.ok(files.has('index.js'));
    assert.ok(![...files].some(f=>f.endsWith('/index.js')||f.endsWith('/maker.js')));
    if(restricted) {
      await page.getByText(/Storage unavailable/).waitFor();
    } else {
      let release,started;
      const wait=new Promise(resolve=>{release=resolve});
      const request=new Promise(resolve=>{started=resolve});
      await page.route('**/light/mirror/index.js',async route=>{
        started();
        await wait;
        await route.continue();
      });
      await page.locator('.lw-actions .primary').first().tap();
      await request;
      await back.tap();
      await page.locator('.lw-benches').waitFor();
      await back.tap();
      await lobby.waitFor();
      const loaded=page.waitForResponse(r=>r.url().endsWith('/light/mirror/index.js'));
      release();
      await loaded;
      await page.evaluate(()=>import('/journey/light/mirror/index.js'));
      assert.equal(await lobby.count(),1);
      assert.equal(await page.locator('#kw-light').count(),1);
    }
    await lobby.locator('article').nth(3).locator('button').first().tap();
    await page.locator('.lw-levels button').first().tap();
    await select.selectOption('18');
    assert.ok(files.has('camera/index.js'));
    assert.ok(!files.has('camera/maker.js'));
    await back.tap();
    await back.tap();
    await lobby.waitFor();
    if(!restricted) {
      await close.tap();
      await page.locator('#kw-light').waitFor({state:'detached'});
      await entry.tap();
    }
    await page.getByText(/Resume experiment/).first().tap();
    assert.equal(await select.inputValue(),'18');
    await select.selectOption('12');
    await page.locator('.photo-lab .primary').tap();
    await page.locator('.lw-win button').first().waitFor();
    await back.tap();
    await back.tap();
    assert.equal(await page.locator('.lw-count').first().textContent(),'1 / 192');
    await close.tap();
    await page.locator('#kw-light').waitFor({state:'detached'});
    assert.ok(await page.locator('#quest-modal').isVisible());
    assert.deepEqual(errors,[]);
    console.log(restricted?'Visit-only storage':'Persistent storage','passed');
  } finally {await page.close()}
}

const server=await serve(resolve(process.argv[2]||'.'));
try {
  for(const restricted of [false,true]) {
    const browser=await chromium.launch({args:['--disable-dev-shm-usage','--disable-gpu']});
    try {await visit(browser,server.url,restricted)}
    finally {await browser.close()}
  }
} finally {server.close()}

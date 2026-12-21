// Exercise the actual offline page and the local slot path without opening
// a port. Run with Node 22 and a Playwright Chromium installation.
import assert from 'node:assert/strict';
import { readFileSync,mkdtempSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';
import { collection } from '../../../public/avatar/collection.js';
import { QUEST } from '../life-state.mjs';
import { AVATAR } from '../world/wardrobe.mjs';
import { openSlot } from '../world/slots.mjs';
import { portraitSession } from '../world/portrait-slot.mjs';
import { readPortrait,portraitFile } from '../world/portrait-file.mjs';
import { features } from '../world/portrait.mjs';
import { mount,documentFor,wardrobe } from './build.mjs';

const [html]=process.argv.slice(2);
const root=mkdtempSync(join(tmpdir(),'koop-studio-'));
const errors=[],remote=[];
const entries=await wardrobe([collection[1],collection[0]]);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
  args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
async function open(text,session) {
  const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180));});
  page.on('request',r=>{if (r.url()!=='http://127.0.0.1/' && !r.url().startsWith('blob:')) remote.push(r.url());});
  await mount(page,text,session);
  await page.waitForFunction(()=>document.querySelector('#stage[aria-busy=false]') &&
    !document.querySelector('#commit').disabled);
  return page;
}
async function pull(page,selector) {
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
  const bytes=readFileSync(await file.path());
  await file.delete();
  return bytes;
}
async function layout(page,locale,width,height) {
  await page.setViewportSize({width,height});
  const failures=await page.evaluate(()=>{
    const main=document.querySelector('main');
    const broken=[];
    if (main.scrollWidth>innerWidth+1 || main.scrollHeight>innerHeight+1) broken.push('main');
    for(const node of document.querySelectorAll('button,label,select,input:not([hidden]),#outfit,#tools,#hint')) {
      const rect=node.getBoundingClientRect();
      if (rect.left< -1 || rect.right>innerWidth+1 || !rect.width || !rect.height ||
          (node.tagName==='BUTTON' && (node.scrollWidth>node.clientWidth+1 ||
            !(node.textContent.trim() || node.getAttribute('aria-label')))))
        broken.push([node.id||node.textContent,rect.x,rect.width,node.scrollWidth]);
    }
    const box=id=>document.querySelector(id).getBoundingClientRect();
    if (box('#outfit').bottom>box('#camera').top+1) broken.push('camera');
    if (box('header').bottom>box('#outfit').top) broken.push('header');
    if (box('#controls').height<33) broken.push('controls');
    return broken;
  });
  assert.deepEqual(failures,[],JSON.stringify({locale,width,height,failures}));
}
try {
  const page=await open(html?readFileSync(html,'utf8'):await documentFor({entries,lang:'ko',sculpt:{}}));
  const $=s=>page.locator(s);
  const click=s=>$(s).click();
  const text=s=>$(s).textContent();
  const preset=async()=>readPortrait((await pull(page,'#commit')).toString());
  const photo=async()=>{
    const bytes=await pull(page,'#picture');
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.ok(bytes.length>22000);
    return bytes;
  };
  const original=await photo();
  for(const locale of ['ko','en']) {
    if (locale==='en') await click('#locale');
    assert.equal(await $('html').getAttribute('lang'),locale);
    const dimensions=[[1280,800],[1366,768],[1024,670],[850,570],[768,1024],
      [760,1024],[667,375],[568,320],[390,844],[360,640],[320,568]];
    for(const [w,h] of dimensions) await layout(page,locale,w,h);
    await page.setViewportSize({width:1280,height:800});
  }
  console.log('[PASS] 22 layouts');
  await $('#style').selectOption('2');
  assert.notDeepEqual(await photo(),original);
  await click('#compare');
  assert.equal(await $('#compare').getAttribute('aria-pressed'),'true');
  await click('#compare');
  await click('#undo');
  assert.deepEqual(await preset(),{});
  await click('#redo');
  assert.equal((await preset()).jaw,-.44);
  await click('#reset');
  console.log('[PASS] Compare, undo, redo and reset');
  const changes={};
  for(let i=0;i<5;i++) {
    await click('[data-group="'+i+'"]');
    for(const key of await $('#controls input').evaluateAll(nodes=>nodes.map(el=>el.id))) {
      await $('#'+key).focus();
      await page.keyboard.press('ArrowRight');
      changes[key]=.01;
    }
  }
  assert.deepEqual(Object.keys(changes),features.map(([key])=>key));
  console.log('[PASS] Adjustment keys',features.length);
  assert.deepEqual(await preset(),changes);
  await click('[data-reset="liner"]');
  assert.equal((await preset()).liner,undefined);
  const upload=async text=>$('#input').setInputFiles({name:'face.json',mimeType:'application/json',buffer:Buffer.from(text)});
  await upload('{"format":"koop-portrait","version":1,"sculpt":{"jaw":3}}');
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('valid'));
  assert.equal((await preset()).jaw,.01);
  await upload(portraitFile({jaw:-.56,smile:.21}));
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('loaded'));
  assert.deepEqual(await preset(),{jaw:-.56,smile:.21});
  const before=await text('#outfit');
  await click('#next');
  await page.waitForFunction(()=>!document.querySelector('#picture').disabled);
  assert.notEqual(await text('#outfit'),before);
  await click('#light');
  await click('[data-shot="2"]');
  await $('#model').focus();await page.keyboard.press('ArrowLeft');
  assert.notDeepEqual(await photo(),original);
  await click('#front');
  await page.context().close();
  console.log('[PASS] Settings, undo, redo, compare, PNG and portable presets');
  const slot=await openSlot('studio',root);
  const {label,...look}=collection[1];
  const balance=JSON.stringify({won:24050,xp:89});
  await slot.save({[AVATAR]:JSON.stringify(look),[QUEST]:balance});
  const session=portraitSession(slot);
  let pause;
  const hold={apply:async data=>{
    if (pause) await pause;
    return session.apply(data);
  }};
  const local=await open(await documentFor({entries:entries.slice(0,1),lang:'en',sculpt:session.sculpt}),hold);
  await local.locator('#style').selectOption('1');
  await local.locator('#commit').click();
  await local.waitForFunction(()=>document.querySelector('#message').textContent.includes('Saved'));
  const read=async()=>portraitSession(await openSlot('studio',root)).sculpt;
  assert.equal((await read()).smile,.32);
  let resume;
  pause=new Promise(done=>{resume=done;});
  await local.locator('#reset').click();
  assert.equal(await local.locator('#message').textContent(),'');
  await local.locator('#commit').click();
  assert.equal(await local.locator('#commit').isDisabled(),true);
  await local.locator('#style').selectOption('1');
  resume();
  await local.waitForFunction(()=>document.querySelector('#message').textContent.includes('still unsaved'));
  assert.deepEqual(await read(),{});
  pause=null;
  await local.locator('#commit').click();
  await local.waitForFunction(()=>document.querySelector('#message').textContent.includes('Saved'));
  assert.equal((await read()).smile,.32);
  await portraitSession(slot).apply({chin:.31});
  await local.locator('#reset').click();
  await local.locator('#commit').click();
  await local.waitForFunction(()=>document.querySelector('#message').textContent.includes('Not saved'));
  assert.deepEqual(await read(),{chin:.31});
  const stored=(await openSlot('studio',root)).rows;
  assert.deepEqual(JSON.parse(stored[QUEST]),JSON.parse(balance));
  assert.deepEqual(JSON.parse(stored[AVATAR]),look);
  assert.deepEqual(errors,[]);
  assert.deepEqual(remote,[]);
  console.log('[PASS] Slot save, conflict rejection, no network requests or rendering errors');
} finally {
  await browser.close();
  rmSync(root,{force:true,recursive:true});
}

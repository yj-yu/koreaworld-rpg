// Actual NPC life controls with the existing game translator and a minimal
// walker. This is an isolated mobile UI test, not a rendered-world test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const origin='http://localhost:19348';
const browser=await chromium.launch(process.env.CHROMIUM_PATH ?
  {executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']} :
  process.env.GITHUB_ACTIONS==='true'&&process.platform==='linux' ? {channel:'chrome'} : {});
const profiles=[['ko',390,844],['en',390,844],['en',844,390],['ko',844,340],['en',932,380]];
try {
  for(const [lang,width,height] of profiles) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      assert.equal(u.origin,origin);
      if(u.pathname==='/') return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script src="/i18n/i18n.js"></script><output id="toast"></output>'});
      if(!/^\/[\w/-]+\.(?:js|json)$/.test(u.pathname)) return route.abort();
      try {return route.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':'application/json',body:readFileSync(new URL('../public'+u.pathname,import.meta.url))});}
      catch {return route.fulfill({status:404,body:''});}
    });
    await page.goto(origin);
    await page.evaluate(async lang=>{
      const {create}=await import('/npc/npc-life.js');
      const {neighborhoodQuests}=await import('/npc/neighborhood-quests.js');
      const data=await fetch('/data/npc/life.json').then(r=>r.json());
      document.body.classList.add('mb-touch',innerWidth>innerHeight?'mb-land':'mb-port');
      if(lang==='en')await window.__i18n.enable();
      const life=create({g:{st:{},keys:new Set()},nav:{walker:()=>({stop(){}})},data,ui:{},toast:t=>document.getElementById('toast').textContent=t});
      const q=neighborhoodQuests(),town={id:'district:전남 여수시',name:'전남 여수시'};
      q.load([[town.id,{stage:4,day:1}]]);
      window.fixture={life,q,town,book:life.countyLife};
    },lang);
    const btn=page.locator('#npc-county-life-btn'),auto=page.locator('#npc-life-btn');
    async function checkSize(){
      const bounds=await btn.boundingBox();
      assert.ok(bounds&&bounds.width>=44&&bounds.height>=44,'journal touch target');
      assert.ok(await btn.evaluate(b=>parseFloat(getComputedStyle(b).fontSize)>=14),'journal label');
      assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
    }
    await checkSize();
    await btn.tap();
    await checkSize();
    const idle=await btn.boundingBox(),other=await auto.boundingBox();
    assert.ok(idle&&other&&idle.x>=0&&idle.y>=0&&idle.x+idle.width<=width&&idle.y+idle.height<=height);
    assert.ok(idle.y+idle.height<=other.y,'county journal overlaps automatic life button');
    await page.evaluate(()=>{const {q,town}=fixture;for(const [d,a,b,e] of [[2,'a','b','lead'],[3,'c','d','talk'],[4,'a','b','meal']])q.advance(town,d,a,b,e);});
    assert.equal(await page.evaluate(()=>fixture.book.stage(fixture.town.id)),3);
    await btn.tap();
    await page.evaluate(()=>fixture.q.advance(fixture.town,5,'c','d','meal'));
    assert.equal(await page.evaluate(()=>fixture.book.stage(fixture.town.id)),3,'paused update');
    await btn.tap();
    const final=await page.evaluate(()=>{
      const {book,q,town}=fixture;
      for(const [d,a,b,e] of [[5,'c','d','meal'],[6,'a','b','walk'],[7,'c','d','walk'],[8,'a','b','talk']])q.advance(town,d,a,b,e);
      const raw=localStorage.getItem('koreaworld.county-life.v1');q.advance(town,9,'a','b','talk');
      return {stage:book.stage(town.id),count:book.current().completed,same:raw===localStorage.getItem('koreaworld.county-life.v1'),toast:document.getElementById('toast').textContent};
    });
    assert.equal(final.stage,7);assert.equal(final.count,1);assert.equal(final.same,true);
    if(lang==='en')assert.doesNotMatch(final.toast+await btn.textContent(),/[가-힣]/);
    for(const modal of ['map-open','ui-modal','photo-mode','ci-inside']){
      await page.evaluate(c=>document.body.classList.add(c),modal);assert.equal(await btn.isVisible(),false,modal);
      await page.evaluate(c=>document.body.classList.remove(c),modal);assert.equal(await btn.isVisible(),true,modal);
    }
    await page.evaluate(()=>fixture.life.end());assert.equal(await btn.count(),0);assert.deepEqual(errors,[]);
    console.log('Actual county life button, pause, stamp once and modal cleanup:',lang,width,height,idle);
    await page.close();
  }
} finally {await browser.close();}

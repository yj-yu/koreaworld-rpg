// Run against a served project directory. Only the selected landmark is requested.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

const [root,...engines] = process.argv.slice(2);
const base = new URL('./',root);
for (const engine of engines.length ? engines : ['chromium']) {
  const opts = engine === 'chromium' ? {channel:process.env.UI_BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']} : {};
  const browser = await ({chromium,firefox,webkit})[engine].launch(opts);
  try {
    for (const [width,height,lang] of [[1366,768,'en'],[320,568,'ko']]) {
      const touch = width < 500;
      const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch && engine!=='firefox',locale:lang,reducedMotion:'reduce'});
      page.setDefaultTimeout(20000);
      const requests=[], errors=[];
      page.on('request',r=>requests.push(r.url()));
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{async writeText(value){ window.copied = value; }},configurable:true}));
      const q = sel => page.locator(sel);
      const hit = sel => touch ? q(sel).tap() : q(sel).click();
      const action = name => hit('[data-model-action="' + name + '"]');
      const ready = async () => {
        await q('#model-room[aria-busy=false]').waitFor();
        await q('#model-room canvas').waitFor();
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        const dimensions = await q('#model-room').evaluate(r=>[r.scrollWidth-r.clientWidth,r.scrollHeight-r.clientHeight]);
        assert.deepEqual(dimensions,[0,0]);
        const sizes=await q('#model-room button:visible').evaluateAll(list=>list.map(b=>[b.offsetWidth,b.offsetHeight]));
        assert(sizes.every(([w,h]) => w>=44 && h>=44), JSON.stringify(sizes));
      };
      const close = async () => {
        await action('close');
        await q('#model-room canvas').waitFor({state:'detached'});
        await q('#model-room').waitFor({state:'hidden'});
      };
      await page.goto(base+'?lang='+lang+'#landmarks');
      const exactName = lang==='en' ? 'Pagoda Tower' : '파고다타워';
      await q('#find').fill(exactName);
      assert.equal(await q('#site-title').textContent(),exactName);
      await q('#find').press('Enter');
      assert.match(await q('#site-title').textContent(),/일대|block/);
      await q('#find').press('Shift+Enter');
      assert.equal(await q('#site-title').textContent(),exactName);
      await q('#find').fill(lang==='en'?'Gwanghwamun Gate':'광화문');
      await q('#find').blur();
      const old = await q('#site-title').textContent();
      assert.match(old,/광화문|Gwanghwamun/);
      assert(!requests.some(r=>/\.glb|models\.json|model-stage|three-tools|geometry\//.test(r)));
      // The full image link shares a shadow root with the sheet. Opening it
      // keeps the search. Only the sheet itself pins the chosen tile.
      const sheet=q('landmark-atlas #sheet'), full=q('landmark-atlas .help a');
      const term=await q('#find').inputValue();
      const opens = async act => {
        const [popup]=await Promise.all([page.waitForEvent('popup'),act()]);
        assert.equal(popup.url(),await full.evaluate(a=>a.href));
        await popup.close();
        assert.equal(await q('#find').inputValue(),term);
        assert.equal(await q('#site-title').textContent(),old);
      };
      await sheet.focus();
      // Safari leaves links out of the Tab order by default.
      if (engine==='webkit') await full.focus(); else await page.keyboard.press('Tab');
      assert(await full.evaluate(a=>a.getRootNode().activeElement===a));
      await opens(()=>page.keyboard.press('Enter'));
      await opens(()=>touch ? full.tap() : full.click());
      for (const key of ['Enter','Space']) {
        await sheet.focus();
        await page.keyboard.press('ArrowRight');
        const name=await sheet.getAttribute('aria-valuetext');
        assert.notEqual(await q('#find').inputValue(),name);
        await page.keyboard.press(key);
        assert.equal(await q('#find').inputValue(),name,key);
        assert.equal(await q('#site-title').textContent(),name,key);
      }
      await q('#find').fill(term);
      await q('#find').blur();
      assert.equal(await q('#site-title').textContent(),old);
      const gl = await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
      await hit('.atlas .model-launch');
      if (!gl) {
        await q('[data-model-action=retry]').waitFor();
        await close();
        assert.equal(await q('#site-title').textContent(),old);
        assert.deepEqual(errors,[]);
        console.log(engine,width,'no WebGL2, retry and return verified');
        await page.close();
        continue;
      }
      await ready();
      assert.equal(await q('#model-title').textContent(),old);
      assert.equal(requests.filter(r=>r.endsWith('.glb')).length,1);
      assert(requests.some(r=>r.endsWith('/gwanghwamun-gate.glb')));
      const canvas = q('#model-room canvas');
      const initial = await canvas.screenshot();
      const box = await canvas.boundingBox();
      const x=box.x+box.width/2, y=box.y+box.height/2;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+70,y-20,{steps:6});
      await page.mouse.up();
      assert(!initial.equals(await canvas.screenshot()),'drag changes view');
      await page.keyboard.press('ArrowRight');
      await action('in');
      await action('night');
      await action('share');
      const link = new URL(await page.evaluate(()=>window.copied));
      assert.equal(link.searchParams.get('model'),'gwanghwamun');
      assert.equal(link.searchParams.get('studio'),'night');
      assert.equal(link.searchParams.get('look').split(',').length,6);
      await close();
      assert.equal(await q('#site-title').textContent(),old);

      await page.goto(link.href);
      await ready();
      await action('share');
      assert.equal(await page.evaluate(()=>window.copied),link.href);
      await action('reset');
      await action('choose');
      await q('#model-search').fill('강남');
      await q('#model-choices button').first().waitFor();
      for (const [w,h] of touch ? [[844,390],[568,320],[320,568]] : [[width,height]]) {
        await page.setViewportSize({width:w,height:h});
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        const fits=await page.evaluate(()=>{
          const rect=sel=>document.querySelector(sel).getBoundingClientRect();
          const picker=rect('#model-finder'), close=rect('[data-model-action=close]');
          const list=document.querySelector('#model-choices');
          return picker.bottom<=rect('.model-controls').top && (picker.right<=close.left || picker.top>=close.bottom)
            && list.clientHeight>=44 && list.scrollHeight>list.clientHeight;
        });
        assert(fits,'Search must scroll above the controls at '+w+' x '+h);
      }
      await q('#model-search').fill('does-not-match-123');
      await q('#model-choices button').first().waitFor({state:'detached'});
      await page.keyboard.press('Escape');
      assert(await q('#model-room').isVisible());
      assert(!await q('#model-finder').isVisible());
      for (const [term,re] of [['독립문',/독립문|Independence/],['Ryugyong',/류경호텔|Ryugyong/],['개성 남대문',/남대문|Namdaemun/],['Puyong',/부용당|Puyong/],['DDP',/DDP/]]) {
        await action('choose');
        await q('#model-search').fill(term);
        await q('#model-choices button').first().waitFor();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await ready();
        assert.match(await q('#model-title').textContent(),re);
      }
      assert(requests.some(r=>r.endsWith('geometry/dokripmun.bin')));
      assert.equal(requests.filter(r=>r.includes('/north/detail/')).length,3);
      assert(!requests.some(r=>r.includes('/geometry/buildings.bin')));
      // Exercise a station panel, a district with no separate detail file
      // and two buildings that share a source key across catalogues.
      for (const [term,id] of [['평양역','kp-station'],['Wonsan pier','kp-wonsan'],['국회의사당','assembly'],['만수대의사당','kp-assembly'],[exactName,'pagoda-tower'],['아라타워','ara-tower']]) {
        await action('choose');
        await q('#model-search').fill(term);
        await q('#model-choices button').first().waitFor();
        await page.keyboard.press('Enter');
        await ready();
        await action('share');
        const selected=new URL(await page.evaluate(()=>window.copied));
        assert.equal(selected.searchParams.get('model'),id);
        assert.equal(selected.hash,id.startsWith('kp-') ? '#north' : '#landmarks');
      }
      assert.equal(requests.filter(r=>r.includes('/geometry/buildings.bin')).length,1);
      assert(requests.some(r=>r.endsWith('/gangnam-pagoda.glb')));
      assert(requests.some(r=>r.endsWith('/gangnam-crossing.glb')));
      assert(requests.some(r=>r.endsWith('/north/station-art.webp')));
      assert(requests.some(r=>r.endsWith('/north/cities.bin')));
      assert.equal(await q('[data-model-action=night]').getAttribute('aria-pressed'),'true');
      const lost = await canvas.evaluate(c=>{
        const ext = c.getContext('webgl2').getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        return !!ext;
      });
      if (lost) {
        await q('[data-model-action=retry]').waitFor();
        await action('retry');
        await ready();
      }
      await close();
      assert(!new URL(page.url()).searchParams.has('model'));
      // Closing a deep link can leave the desktop pointer over a tile.
      // Select exactly the file whose request the test is about to interrupt.
      await q('#find').fill(lang==='en'?'Gwanghwamun Gate, Gyeongbokgung':'광화문, 경복궁');
      await q('#find').blur();
      assert.equal(await q('#site-title').textContent(),old);
      let rejected = 0;
      await page.route('**/gwanghwamun-gate.glb',r=>{
        rejected++;
        return r.fulfill({status:503,body:''});
      },{times:1});
      await hit('.atlas .model-launch');
      await q('[data-model-action=retry]').waitFor();
      assert.equal(rejected,1);
      await action('retry');
      await ready();
      await close();
      await page.route('**/gwanghwamun-gate.glb',async r=>{
        await new Promise(done=>setTimeout(done,250));
        await r.continue().catch(()=>{});
      },{times:1});
      await hit('.atlas .model-launch');
      await close();
      assert.equal(await canvas.count(),0);
      await hit('.north-scenes figure:first-child .model-launch');
      await ready();
      assert.match(await q('#model-title').textContent(),/류경호텔|Ryugyong/);
      await page.evaluate(()=>performance.mark('opened-in-place'));
      await action('locate');
      await q('#kr-view-model').waitFor();
      await page.waitForFunction(()=>document.activeElement?.id==='kr-go');
      assert.equal(new URL(page.url()).searchParams.get('mark'),'Ryugyong Hotel');
      assert.equal(await page.evaluate(()=>performance.getEntriesByName('opened-in-place').length),1);
      assert.equal(await canvas.count(),0);
      assert.match(await q('#kr-name').textContent(),/류경호텔|Ryugyong/);
      await hit('#kr-view-model');
      await ready();
      assert.match(await q('#model-title').textContent(),/류경호텔|Ryugyong/);
      await close();

      // An interrupted first map request keeps the chosen station through retry.
      await page.route('**/peninsula.json',r=>r.fulfill({status:503,body:''}),{times:1});
      await page.goto(base+'?lang='+lang+'&model=kp-station&studio=night#north');
      await ready();
      await action('locate');
      await hit('#kr-error button');
      await page.waitForFunction(()=>new URL(location.href).searchParams.get('mark')==='Pyongyang Station');
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      const game=await q('#kr-go').boundingBox();
      assert(game && game.y>=0 && game.y+game.height<=height+1, JSON.stringify(game));
      assert.equal(await q('#kr-go').evaluate(el=>el===document.activeElement),true);
      const url=new URL(page.url());
      assert.equal(url.hash,'#peninsula');
      assert(!['model','look','studio'].some(k=>url.searchParams.has(k)));
      assert.deepEqual(errors,[]);
      console.log(engine,width,'drag, lighting, pose link, keyboard, model formats, retry and cancellation passed');
      await page.close();
    }
  } finally { await browser.close(); }
}

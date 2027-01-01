// Play every scene through its own controls. The premiere is shown only
// after all sixteen finishes have been recorded in this fresh context.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {serve} from '../seoul-coop/fixture.mjs';

const host=await serve(resolve(process.argv[2]||'.'));
try {
  for(const en of [false,true]) {
    const browser=await chromium.launch({args:['--disable-dev-shm-usage','--disable-gpu']});
    try {
      const page=await browser.newPage({
        viewport:en?{width:1280,height:720}:{width:390,height:844},
        isMobile:!en,hasTouch:!en
      });
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(host.url+(en?'?en':''));
      await page.selectOption('#q-city-section','play');
      const enter=()=>page.getByText(en?'Visit the light workshop':'빛 작업실 입장',{exact:true}).first().click();
      await enter();
      await page.locator('.lw-actions button').last().click();
      await page.waitForSelector('.opening');
      const results=await page.evaluate(async en=>{
        const {scenes,progress}=await import('/journey/light/night/guide.js');
        const {shelf}=await import('/journey/light/notebook.js');
        const book=shelf(localStorage);
        const parent=document.querySelector('.lw-body');
        const t=pair=>pair[en?1:0];
        let steps=0,reloads=0;
        for(const [id,scene] of scenes.entries()) {
          const slot=book.show(id);
          const module=await scene.chapter.load();
          const tools={};
          let wins=0;
          function enter() {
            const root=document.createElement('div');
            parent.replaceChildren(root);
            return module.mount({
              root,level:scene.level,en,t,tools,
              save:v=>{if(!slot.save(v)) throw Error('Invalid save '+id)},
              restore:slot.status().draft,
              finish:({moves})=>{
                if(!slot.finish(moves)) throw Error('Missing result '+id);
                wins++;
              },
              notify:()=>{}
            });
          }
          function check() {
            if(parent.scrollWidth>parent.clientWidth+1) throw Error('Overflow '+id);
            if(en && /[가-힣]/.test(parent.innerText)) throw Error('Missing translation '+id);
          }
          let close=enter();
          check();
          for(let n=0;!wins && n<100;n++) {
            tools.step();
            steps++;
            if(!n&&!wins&&slot.status().draft) {
              close?.();
              close=enter();
              reloads++;
            }
          }
          check();
          if(wins!==1||slot.status().best===null) throw Error('Finish '+id);
          close?.();
        }
        return {count:progress(book).complete,steps,reloads};
      },en);
      assert.equal(results.count,16);
      await page.keyboard.press('Escape');
      await page.locator('#kw-light').waitFor({state:'detached'});
      await enter();
      await page.locator('.lw-actions button').last().click();
      await page.locator('.opening').waitFor();
      await page.locator('.lw-actions .primary').click();
      await page.locator('.lw-curtain').waitFor();
      assert.equal(await page.locator('.lw-curtain canvas').count(),4);
      await page.locator('.lw-actions .primary').click();
      await page.waitForFunction(()=>!document.querySelector('.lw-screen h3').textContent.includes('/ 1 '));
      await page.keyboard.press('Escape');
      await page.locator('#kw-light').waitFor({state:'detached'});
      assert.deepEqual(errors,[]);
      console.log(en?'en':'ko',results);
    } finally {
      await browser.close();
    }
  }
} finally {
  host.close();
}

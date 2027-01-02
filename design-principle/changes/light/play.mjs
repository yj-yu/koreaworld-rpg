// Local exhaustive check, separate from the short PR suite. The isolated
// mount tests use the same controls as the workshop in the quest modal.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {rooms} from '../../../public/journey/light/notebook.js';
import {serve} from '../seoul-coop/fixture.mjs';

const root=resolve(process.argv[2]||'.');
const selected=process.argv.slice(3);
const host=await serve(root);
try {
  for(const en of [false,true]) {
    if(process.env.LIGHT_LANGUAGE && (en?'en':'ko')!==process.env.LIGHT_LANGUAGE) continue;
    for(const room of rooms.filter(k=>!selected.length||selected.includes(k))) {
      const browser=await chromium.launch({args:['--disable-dev-shm-usage','--disable-gpu']});
      try {
        const page=await browser.newPage({viewport:en?{width:1280,height:720}:{width:390,height:844}});
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.goto(host.url+'journey/light/index.js');
        page.setDefaultTimeout(60000);
        await page.evaluate(async()=>{
          document.body.replaceChildren();
          const dialog=document.createElement('dialog');
          dialog.id='kw-light';
          document.body.append(dialog);
          dialog.showModal();
          const style=document.createElement('style');
          style.textContent=(await import('/journey/light/style.js')).css;
          dialog.append(style);
          const shell=document.createElement('div');
          shell.className='lw-body';
          dialog.append(shell);
        });

        const result=await page.evaluate(async({room,en})=>{
          const {labs}=await import('/journey/light/catalog.js');
          const {shelf,stops}=await import('/journey/light/notebook.js');
          const book=shelf(localStorage);
          const {mount}=await labs[room].open();
          const shell=document.querySelector('.lw-body');
          const root=document.createElement('div');
          shell.replaceChildren(root);
          let count=0,reloads=0,actions=0;
          const t=pair=>pair[en?1:0];
          const validate=where=>{
            if(shell.scrollWidth>shell.clientWidth+1) throw Error('Overflow at '+where);
            if(en && /[가-힣]/.test(root.innerText)) throw Error('Untranslated text at '+where);
          };
          for(const s of stops.filter(s=>s.room===room)) {
            const id=room+'/'+s.mode+'/'+s.level;
            const tools={};
            let wins=0;
            const enter=()=>{
              root.replaceChildren();
              return mount({...s,root,en,t,tools,notify:()=>{},
                restore:book.status(s).draft,
                save:value=>{
                  if(!book.save(s,value)) throw Error('Save failed '+id);
                },
                finish:({moves})=>{
                  wins++;
                  if(!book.finish(s,moves)) throw Error('Invalid result '+id);
                }});
            };
            let cleanup=enter();
            validate(id);
            let moves=0;
            while(!wins && moves<90) {
              tools.step();
              moves++;
              if(moves===1 && !wins && book.status(s).draft) {
                cleanup?.();
                cleanup=enter();
                reloads++;
              }
            }
            if(wins!==1 || book.status(s).best===null) throw Error('No clear '+id);
            validate(id+' complete');
            cleanup?.();
            count++;
            actions+=moves;
          }
          const studio=await labs[room].create();
          const play=()=>{
            root.replaceChildren();
            const tools={};
            const close=studio.mount({root,en,t,tools,notify:()=>{},...book.maker(room)});
            validate(room+' studio');
            return {tools,close};
          };
          const first=play();
          first.tools.step();
          validate(room+' edited');
          first.close?.();
          if(!book.maker(room).restore) throw Error('Missing studio draft '+room);
          const next=play();
          next.close?.();
          return {count,reloads,actions};
        },{room,en});
        console.log(en?'en':'ko',room,result);
        assert.equal(result.count,24);
        assert.deepEqual(errors,[]);
        await page.close();
      } finally { await browser.close(); }
    }
  }
} finally {
  host.close();
}

import {chromium} from 'playwright';
import {survey} from '../public/palaces/survey.js';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
try{
 for(const [width,height,en] of [[390,844,false],[844,390,true],[1280,720,true]]){
  const p=await browser.newPage({viewport:{width,height}});
  const url=process.argv[2]||'http://127.0.0.1:5173/';
  await p.route('**/__guide_fixture__',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel=stylesheet href="/ui/controls.css"><body style="background:#457f86"></body>'}));
  await p.goto(new URL('/__guide_fixture__',url).href);
  const result=await p.evaluate(async en=>{
    const {createPalaceGuide}=await import('/src/palace-guide.js');
    const {routes,tours,sideTours}=await import('/src/palace-sites.js');
    const THREE=await import('/src/three-ns.js');
    window.__i18n={on:en};
    const scene=new THREE.Scene(),P=new THREE.Vector3(),keys=new Set(),st={mode:'walk',camYaw:0};
    let modal=false;
    const guide=await createPalaceGuide({THREE,scene,P,keys,st,blocked:()=>modal,heightAt:()=>0,surfaceAt:()=>0});
    const ui=document.querySelector('#palace-guide'),btn=q=>ui.querySelector(q);
    const check=(v,s)=>{if(!v)throw Error(s)};
    const tick=()=>guide.update(.5);
    const visits={};
    for(const [id,[ko,name,stops]] of Object.entries({...tours,...sideTours})){
      const [x,z]=routes[id][0];P.set(x,0,z);tick();
      check(!ui.hidden&&ui.dataset.site===id,'invite '+id+' '+ui.dataset.site);
      btn('.invite').click();
      check(btn('header strong').textContent.includes(en?name:ko),'language');
      btn('.fold').click();check(btn('.notes').hidden,'collapse');
      btn('.fold').click();btn('.auto').click();
      check(guide.forward(.05),'forward');
      keys.add('KeyA');check(!guide.forward(.05),'manual');keys.clear();tick();
      check(ui.dataset.walking==='false','pause');
      btn('.auto').click();modal=true;tick();check(ui.hidden,'modal');modal=false;tick();
      btn('.auto').click();
      for(let j=1;j<stops.length;j++){
        if(j>1)btn('.auto').click();
        for(let k=0;ui.dataset.walking==='true'&&k<3000;k++){
          if(guide.forward(.1)){P.x-=.14*Math.sin(st.camYaw);P.z-=.14*Math.cos(st.camYaw);}
          guide.update(.1);
        }
        check(+ui.dataset.stop===j&&ui.dataset.arrived==='true',id+' '+j+' '+JSON.stringify(ui.dataset));
        const r=ui.getBoundingClientRect();check(r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight,'bounds '+id);
      }
      visits[id]=stops.length;
      btn('.go').click();tick();check(ui.hidden,'completion');
    }
    return visits;
  },en);
  // Count the original palace walks separately. Each measured model adds
  // its own approach and arrival, both of which must finish the walk above.
  const stops=Object.entries(result);
  const original=stops.filter(([id])=>!id.startsWith('survey-'));
  assert.equal(original.reduce((n,[,length])=>n+length,0),35);
  assert.deepEqual(Object.fromEntries(stops.filter(([id])=>id.startsWith('survey-'))),
    Object.fromEntries(survey.map(({id})=>['survey-'+id,2])));
  console.log(width,height,en,stops.length,'tours',35+2*survey.length,'stops');
  await p.close();
 }
}finally{await browser.close()}

import assert from 'node:assert/strict';
import {airports} from '../public/airports/layout.js';
import {cabinScreens} from '../public/airports/cabin-screens.js';

// Inspect only the route map's atlas cell, before the right-hand stats panel.
const labels=[], noop=()=>{};
let map=false, paints=0;
const context=new Proxy({
  translate(x,y){map=x===0&&y===0;},
  createLinearGradient(){return {addColorStop:noop};},
  fillText(code,x,y,max){
    if(!map||!airports.some(a=>a.code===code))return;
    const width=Math.min(max??54,54);
    const left=this.textAlign==='right'?x-width:x;
    labels.push({code,left,right:left+width,y});
  }
},{get:(target,key)=>target[key]??noop});
const old=globalThis.document;
try{
  globalThis.document={createElement:()=>({getContext:()=>context})};
  class CanvasTexture {
    set needsUpdate(value){if(value)paints++;}
  }
  const screens=cabinScreens({CanvasTexture});
  const pos={x:0,y:4000,z:0};
  const ride={run:{number:'KO531'},stage:'cruise'};
  let count=0;
  // Keep the flight number, stage, position and time fixed. A reused flight
  // number must not freeze the previous endpoints in a recycled atlas.
  for(const field of airports)for(const dest of airports){
    if(field===dest)continue;
    ride.field=field;
    ride.run.dest=dest;
    labels.length=0;
    screens.update(ride,pos,0,1);
    const pair=field.code+' to '+dest.code;
    assert.deepEqual(labels.map(l=>l.code),[field.code,dest.code],pair);
    for(const {code,left,right,y} of labels){
      assert.ok(left>=3&&right<=333,code+' intersects the panel or left edge');
      assert.ok(y>=13&&y<=275,code+' outside the map vertically');
    }
    const [a,b]=labels;
    assert.ok(a.right<b.left||b.right<a.left||Math.abs(a.y-b.y)>20,pair);
    screens.update(ride,pos,0,1);
    assert.equal(paints,++count,'no repaint when both endpoints are unchanged');
  }
  assert.equal(count,210);
  console.log('Cabin route map fits all',count,'ordered domestic airport pairs');
}finally{
  if(old===undefined)delete globalThis.document;
  else globalThis.document=old;
}

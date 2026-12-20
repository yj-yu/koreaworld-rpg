// Exercise the same restricted Three.js namespace the lazy guide receives.
// The browser runs the canvas art. Here we check all camera poses, geometry,
// visible groups and captions using a lightweight document.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';

const url=name=>new URL('../public/app-ext/'+name,import.meta.url);
const guide=readFileSync(url('north-guide.js'),'utf8');
const names=[...guide.matchAll(/'((?:north-[a-z]+)-study\.js)'/g)].map(r=>r[1]);
assert.ok(names.length>=16);
assert.equal(new Set(names).size,names.length);
const en=JSON.parse(readFileSync(new URL('../public/i18n/en.json',import.meta.url)));
const prior=globalThis.document;
const priorPath=globalThis.Path2D;
if(!priorPath)globalThis.Path2D=class {
  ellipse(){} moveTo(){} lineTo(){} closePath(){}
  arc(){} arcTo(){} quadraticCurveTo(){} bezierCurveTo(){}
};
const gradient={addColorStop(){}};
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');
  const canvas={width:1,height:1};
  const ctx=new Proxy({
    canvas,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    createPattern:()=>({setTransform(){}}),measureText:t=>({width:t.length*9}),
    createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    getImageData:(x,y,w,h)=>ctx.createImageData(w,h),
  },{get:(m,key)=>m[key]??(()=>{})});
  canvas.getContext=()=>ctx;
  return canvas;
}};
try{
  for(const file of ['north-study.js',...names]){
    const module=readFileSync(url(file),'utf8');
    for(const [,key] of module.matchAll(/\bT\.(\w+)/g))assert.ok(key in T,file+' needs '+key);
    if(file==='north-study.js')continue;
    const {build}=await import(url(file));
    const {root,views,caption}=build(T);
    const paired=pair=>{
      assert.ok(Array.isArray(pair)&&pair.length===2,file);
      assert.match(pair[0],/[가-힣]/);
      assert.match(pair[1],/[a-zA-Z]/);
      assert.doesNotMatch(pair[1],/[가-힣]/);
      assert.ok(en[pair[0]],pair[0]);
    };
    paired(caption);
    assert.ok(views.length>=3);
    assert.equal(views[0].mode,'orbit');
    const labels=new Set();
    let triangles=0;
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.geometry)return;
      const g=o.geometry;
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),file);
      const count=g.index?.count??g.attributes.position.count;
      assert.ok(count>0 && count%3===0);
      if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
      triangles+=count/3;
    });
    assert.ok(triangles>0);
    for(const view of views){
      paired(view.label);
      paired(view.note);
      assert.ok(!labels.has(view.label[0]),view.label[0]);
      labels.add(view.label[0]);
      assert.ok(['look','orbit'].includes(view.mode));
      for(const p of [view.target,view.position])assert.ok(p.length===3&&p.every(Number.isFinite));
      const distance=new T.Vector3(...view.position).distanceTo(new T.Vector3(...view.target));
      assert.ok(distance>.015&&distance<600);
      assert.ok((view.fov??44)>6&&(view.fov??44)<130);
      for(const n of view.hide||[])assert.ok(root.getObjectByName(n),file+' missing '+n);
    }
    console.log('[PASS]',file,views.length,'views',triangles,'triangles');
  }
}finally{
  if(!priorPath)delete globalThis.Path2D;
  if(prior===undefined)delete globalThis.document;
  else globalThis.document=prior;
}

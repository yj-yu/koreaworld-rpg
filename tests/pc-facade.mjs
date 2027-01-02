// The Unreal wall material draws the windows of the browser from numbers: the class and finish in the vertex colour and one
// table of openings. Check that both still say what the browser says. Nothing here opens Unreal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { Document } from '@gltf-transform/core';
import { FRAME,SILL,LINTEL,cladding,finish,wallClass,openWidth,estateTone,louvre,sample as baySample } from '../public/props-ext/facade-relief.js';
import { bayBars,HEIGHT,BOARD,margin,boardColor,shuttered,folds,isLobby,stairOf } from '../public/props-ext/shop-frames.js';
import { facadeColours,facadeCode,readFacade,CURTAIN,ESTATE,TILE,STONE,METAL,PLAIN } from '../tools/pc/world/facade-finish.mjs';
import { openMap,locate,manifest } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { windowCoordinates } from '../tools/pc/world/windows.mjs';
import { python } from '../scripts/lib/python.mjs';
import { shopRooms } from '../tools/pc/world/shop-rooms.mjs';
import { checkShopRooms } from '../tools/pc/world/check-shop-rooms.mjs';
import { tileGeometry } from '../tools/pc/world/tile-geometry.mjs';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';

const text=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const material=text('apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h');
const relief=text('public/props-ext/facade-relief.js');
const wall=text('data/shaders/streamer-shaders/wall.0.1.glsl');

// Openings and recesses.
const depth=[...relief.match(/const PART = \[([\s\S]*?)\];/)[1].matchAll(/\[(\.\d+)/g)].map(m=>+m[1]);
const holes=[...material.match(/float4 holes\[11\]=\{([\s\S]*?)\};/)[1].matchAll(/float4\(([\d.,]+)\)/g)].map(m=>m[1].split(',').map(Number));
assert.equal(holes.length,11);
for(let k=0;k<=ESTATE;k++) assert.deepEqual(holes[k],[FRAME[k],SILL[k],LINTEL[k],depth[k]],'openings of wall class '+k);
assert.deepEqual(holes.slice(9),[[.025,.17,.985,.05],[.06,.11,.89,.12]],'curtain wall and street retail');
const narrow=Number(material.match(/if\(estate && !wide\) hole\.x=([\d.]+)/)[1]);
for(let bay=-16;bay<17;bay++) {
  const col=bay&3;
  assert.equal(col===0||col===3?holes[ESTATE][0]:narrow,openWidth(ESTATE,bay));
}

// Use the original shop coordinates and check both sides of the centre-post threshold.
const [,height]=material.match(/float shopY=f\.y\*([\d.]+)/).map(Number);
const [,right,left]=material.match(/float doorX=lerp\(bayWidth-([\d.]+),([\d.]+),odd\)/).map(Number);
const [,doorWidth]=material.match(/step\(leafX,([\d.]+)\)/).map(Number);
const [,offset,shift]=material.match(/float centre=abs\(shopX-\(bayWidth-([\d.]+)\)\*\.5-odd\*([\d.]+)\)/).map(Number);
const [,threshold]=material.match(/float split=step\(([\d.]+),bayWidth\)/).map(Number);
const [,transom]=material.match(/float barY=abs\(shopY-lerp\(([\d.]+),/).map(Number);
assert.equal(height,HEIGHT);
for(const width of [2.6,3.649,3.65,4.2,10.5]) for(const odd of [0,1]) {
  const bars=bayBars(width,odd),door=odd?left:width-right;
  const posts=bars.filter(([, ,y])=>y===2.12).map(([a,b])=>(a+b)*.5);
  assert.equal(posts.length,2);
  assert.ok(Math.abs(posts[0]-door)<1e-6 && Math.abs(posts[1]-door-doorWidth)<1e-6);
  const midpoint=(width-offset)*.5+odd*shift;
  assert.equal(bars.some(([a,b,y])=>y===.345 && Math.abs((a+b)*.5-midpoint)<1e-6),width>=threshold);
  assert.ok(bars.some(([, ,a,b])=>Math.abs((a+b)*.5-transom)<1e-6));
}

// The same trade mix for bays whose tenant is unknown. Real signs win
// over the estimate, including the 24-hour convenience store flag.
const shops=text('data/shaders/streamer-shaders/shop.1.1.glsl');
const mix=shader=>[...shader.matchAll(/hR<([\d.]+)\?(\d+)/g)].map(m=>[+m[1],+m[2]]);
assert.ok(mix(shops).length>0);
assert.deepEqual(mix(material),mix(shops));
assert.match(material,/if\(retail && trade==14\) rate=1\./);
assert.match(material,/if\(trade==14\) picture=2/);
assert.match(material,/if\(trade==8 \|\| trade==15\) picture=odd\?13:7/);
// A shop's colour is the original board paint, never a continuous
// surround copied from the raw shop tint. Keep the original palette.
const paint=material.slice(material.indexOf('float3 board=h5<'),material.indexOf('board*=.90'));
const colours=[...paint.matchAll(/(?:h5<([\d.]+)\?)?float3\(([\d.,]+)\)/g)].map(([,limit,rgb])=>[+(limit||2),rgb.split(',').map(Number)]);
assert.equal(colours.length,8);
const [,begin,end]=material.match(/dyBoard=min\(y-([\d.]+),([\d.]+)-y\)/).map(Number);
assert.deepEqual([begin,end],BOARD);
const [,minPad,pad]=material.match(/float margin=max\(([\d.]+),bayWidth\*([\d.]+)\)/).map(Number);
const [,shut,fold,,leaf]=material.match(/uint4 fitted=byBay\^\(uint4\((\d+)u,(\d+)u,(\d+)u,(\d+)u\)/).map(Number);
const [,closeAt,closeBy]=material.match(/closed=trade!=(\d+) && !well && \(NightAmount>([\d.]+)/).map(Number);
assert.equal(closeAt,14);
assert.match(material,/lobby=trade==0 && hR>=\.72/);
assert.match(material,/stair=lobby && hR>=\.80 && 1\.\/per\.y>4\.1/);
assert.match(material,/folding=bayWidth>=3\.65 && fitting\.y<\.30/);
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
for(const width of [2.6,3.649,3.65,4.7,10.5]) {
  assert.equal(Math.max(minPad,width*pad),margin(width));
  for(let seed=0;seed<32;seed++) for(let bay=-3;bay<=7;bay++) {
    const h5=baySample(seed,bay,19),k=.90+.20*(h5*19.3%1);
    assert.deepEqual(colours.find(([limit])=>h5<limit)[1].map(c=>c*k),boardColor(seed,bay));
    assert.equal(width>=3.65 && baySample(seed,bay,fold)<.30,folds(width,seed,bay));
    const at=baySample(seed,-23,37)+bay*.618034,hR=at-Math.floor(at);
    assert.equal(hR>=.72,isLobby(seed,bay));
    const stair=stairOf(width,seed,bay);
    assert.equal(hR>=.80,!!stair);
    if(stair)assert.equal(baySample(seed,bay,leaf)<=.45,stair.leaf);
    for(const [night,rate] of [[0,.20],[.85,.93],[.86,.81],[1,.93],[1,.78]]) {
      const eyelid=baySample(seed,bay,shut),dusk=smooth((night-.20)/.72);
      const closed=night>closeBy ? eyelid<=.22-.17*smooth((rate-.80)/.12) ||
        baySample(seed,bay,0)>rate*(.26+.74*dusk*dusk) : eyelid<=.05;
      assert.equal(closed,shuttered(seed,bay,0,night,rate));
      assert.equal(shuttered(seed,bay,0,night,rate,true),false);
    }
  }
}

function checkFront(source,rooms,tx,tz) {
  const doc=new Document(),scene=doc.createScene(),buffer=doc.createBuffer();
  tileGeometry(doc,buffer,scene,[tx*1000,0,tz*1000],true)('shop','shop',{...source,rooms});
  const node=scene.listChildren()[0],mesh=encodeMesh(node,node.getMesh().listPrimitives()[0]);
  if (!rooms) assert.equal(mesh.readUInt32LE(4),source.pos.length/3);
  return checkShopRooms(mesh,source,rooms??new Float32Array(source.pos.length),tx,tz);
}
// Alternate trades on a wall starting at an odd U. Neither packed word
// may bleed into the following unknown bays when the pane is split.
const v=512*63+16;
const longFront={
  pos:Float32Array.of(0,1,0,54,1,0,54,5.2,0,0,5.2,0),
  uv:Float32Array.of(3,v,15,v,15,v+1,3,v+1),
  norm:Float32Array.from([0,0,1,0,0,1,0,0,1,0,0,1]),
  col:new Float32Array(12).fill(.36),idx:Uint32Array.of(0,2,1,0,3,2)
};
const trades=Float32Array.from(Array(4).fill([-4,0x54321,0xfedcb]).flat());
assert.equal(checkFront(longFront,trades,0,0),10);
assert.equal(checkFront(longFront,undefined,0,0),0);

// The same plant floors at short and long viewing distances.
const [,firstFloor,repeat]=material.match(/ij\.y>=(\d+)\+\(int\)service[\s\S]*?fmod\(ij\.y-\d+\.-service,(\d+)\.\+service\)/).map(Number);
for(let k=0;k<7;k++) for(let floor=-2;floor<=92;floor++) {
  const shift=k===5?4:(2*k+1)%5;
  const row=floor-firstFloor-shift;
  assert.equal(![3,4,6].includes(k) && row>=0 && row%(repeat+shift)===0,louvre(k,floor));
}

// The class survives the engine's 8-bit vertex colour.
const old=new Set([255]);
for(let kind=0;kind<=CURTAIN;kind++) for(let skin=0;skin<4;skin++) {
  const a=facadeCode(kind,skin);
  assert.equal(a,(kind*4+skin+.5)/32,'preserve old bins');
  old.add(Math.round(a*255));
  assert.deepEqual(readFacade(Math.round(a*255)/255),{kind,skin});
}
assert.equal(readFacade(1),null);

// The three wall finishes and all three apartment patterns produced by
// worker-init-data. The frames need no accent. Test the actual encoder,
// 8-bit rounding and a reader which only knows the former 32 classes.
const apartment=new Set(),sample=[.58,.59,.55];
for(const materialBase of [6000,7000,8000]) for(const plan of [9,10,11]) {
  const D=materialBase+plan*10;
  const out=facadeColours({pos:[0,10,0],norm:[1,0,0],col:sample,detail:[D]},[2,1],'wall');
  const byte=Math.round(out[3]*255);
  assert.ok(byte<255 && !old.has(byte));
  assert.deepEqual(readFacade(byte/255),{kind:ESTATE,skin:PLAIN});
  assert.equal(Math.floor(byte/255*32)>>2,CURTAIN,'legacy tower fallback');
  const slot=((byte-224)>>3)*2+Number((byte&7)===6);
  const encodedPlan=slot===0?9:slot<=3?10:11;
  const encodedD=6000+(slot===0?0:1000*((slot-1)%3))+10*encodedPlan;
  for(const row of [0,3,12]) for(let bay=0;bay<4;bay++)
    assert.deepEqual(estateTone(sample,encodedD,bay,row),estateTone(sample,D,bay,row));
  assert.equal(plan,encodedPlan);
  apartment.add(byte);
}
assert.equal(apartment.size,7);

// The finish (tile, stone or metal) of every hue is the one of the wall shader.
const table=name=>{
  const body=wall.match(new RegExp('vec4 '+name+'\\(vec3 c\\)\\{([\\s\\S]*?)return'))[1];
  const first=+body.match(/vec4 k=vec4\([^)]*,([\d.]+)\)/)[1];
  return [[-9,first],...[...body.matchAll(/k=mix\(k,vec4\([^)]*,([\d.]+)\),S\((-?[\d.]+),(-?[\d.]+)/g)].map(m=>[(+m[2]+ +m[3])/2,+m[1]])];
};
const skins={0:TILE,.5:STONE,1:METAL},seen=new Set();
const one=(r,g,b)=>facadeColours({pos:[0,20,0],norm:[1,0,0],col:[r,g,b],detail:[5]},[1,1],'wall');
for(const [name,own] of [['claddingOf',cladding],['finishOf',finish]]) {
  const steps=table(name);
  for(let h=-.3;h<.124;h+=.0037) {
    const g=.4,r=g*(1+1.5*h),b=g*(1-1.5*h),v=name==='finishOf'?(r-b)/(r+g+b):(b-r)*10/(r+g+b)-.55;
    if (steps.some(s=>Math.abs(s[0]-v)<.012)) continue;
    const [kind]=wallClass(r,g,b,5,0,0,0,15);
    if (![0,1,2,5].includes(kind) || (kind===0)!==(name==='claddingOf')) continue;
    const out=one(r,g,b),code=readFacade(out[3]);
    assert.equal(code.kind,kind);
    assert.equal(code.skin,skins[steps.findLast(s=>v>=s[0])[1]],name+' at '+v.toFixed(3));
    own(r,g,b).forEach((c,k)=>assert.ok(Math.abs(c-out[k])<1e-6));
    seen.add(code.skin);
  }
}
assert.equal(seen.size,3);

// A real tile: every wall with windows has a class, and nothing else changes shape or count.
const map=await openMap(),send=await localWorker(manifest),kinds=new Set();
const [tx,tz]=locate(37.4979,127.0276).tile;
const chunk=await send({type:'build',id:1,key:'facade',lod:'near',...await map.cell(tx*2,tz*2,'near')},'built');
for(const group of ['wall','glass','det']) {
  const part=chunk[group],tags=windowCoordinates(group,part.uv)?.tag,colours=facadeColours(part,tags,group);
  assert.equal(colours.length,part.pos.length/3*4);
  for(let i=0;i<colours.length/4;i++) {
    assert.ok([0,1,2,3].every(k=>colours[i*4+k]>=0 && colours[i*4+k]<=1));
    const code=readFacade(colours[i*4+3]);
    if (tags?.[i*2+1]===1) assert.ok(code,'a window wall without a class');
    if (group==='det') assert.equal(code,null);
    if (code) kinds.add(code.kind);
    if (code?.skin<PLAIN && group==='wall') assert.ok([0,1,2,5].includes(code.kind));
  }
}
for(const kind of [0,1,2,3,4,5,CURTAIN]) assert.ok(kinds.has(kind),'Gangnam has wall class '+kind);
// On Busan slopes a regional repaint threshold can pass through a wall.
// A varying class would interpolate through unrelated window layouts.
for (const x of [367,368]) {
  const {wall}=await send({type:'build',id:x,key:'slope'+x,lod:'near',...await map.cell(x,535,'near')},'built');
  const {tag}=windowCoordinates('wall',wall.uv),rgba=facadeColours(wall,tag,'wall');
  let checked=0;
  for (let i=0;i<wall.idx.length;i+=3) {
    const a=wall.idx[i],b=wall.idx[i+1],c=wall.idx[i+2];
    if (tag[a*2+1]!==1) continue;
    const alpha=rgba[a*4+3];
    assert.ok(alpha===rgba[b*4+3] && alpha===rgba[c*4+3],'one window class per wall triangle');
    checked++;
  }
  assert.ok(checked>0);
}

// Busan hills can cross a repaint threshold between the ends of a wall.
// In the Seoul sample a registered apartment and a tower must stay distinct.
for(const [x,z,lod] of [[367,535,'near'],[0,0,'near'],[1,-2,'mid']]) {
  const fronts={},job=await map.cell(x,z,lod,fronts);
  const raw=await send({id:2,...job},'built'),{wall}=raw;
  const rooms=shopRooms(raw,job,manifest,send,fronts.rows);
  if (lod==='near') {
    assert.ok(rooms,'signs resolve to original storefronts');
    assert.ok(checkFront(raw.shop,rooms,Math.floor(x/2),Math.floor(z/2))>0);
  } else {
    assert.equal(fronts.rows,undefined);
    assert.equal(rooms,undefined);
  }
  const {tag}=windowCoordinates('wall',wall.uv),rgba=facadeColours(wall,tag,'wall');
  let count=0;
  for(let i=0;i<wall.idx.length;i+=3) {
    const a=wall.idx[i],b=wall.idx[i+1],c=wall.idx[i+2];
    if (tag[a*2+1]!==1) continue;
    const alpha=rgba[a*4+3];
    assert.ok(alpha===rgba[b*4+3] && alpha===rgba[c*4+3],'one opening class per wall triangle');
    const code=readFacade(Math.round(alpha*255)/255);
    assert.ok(code);
    if (code.kind===ESTATE) {
      assert.ok([9,10,11].includes(Math.round(wall.detail[a]/10)%100));
      count++;
    }
  }
  if(x===1) assert.ok(count>0,'registered apartments retain their opening pattern in the mid tier');
}
map.restore?.();

// Compile the expressions with whichever compiler is installed, or at least read them all.
const shaders=spawnSync(python,['apps/unreal/BuildTools/shaders.py'],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
assert.equal(shaders.status,0,shaders.stderr);
console.log('PASS PC facades: openings, finishes and classes match the browser.',shaders.stdout.trim());
process.exit();

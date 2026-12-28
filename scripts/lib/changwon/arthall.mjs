// Main theatre, Seongsan Art Hall. Retain the mapped stage block and
// -55.3 degree baked bearing. For evidence and limits see the Blender file.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {prune,weld,quantize} from '@gltf-transform/functions';
import {PNG} from 'pngjs';
import {createLeveled,exportLeveled,edge,walls,ribbon,GLASS,GLOW} from '../leveled-kit.mjs';
import {oneDraw} from '../one-draw.mjs';
import {watermarkGlbBuffer} from '../glb-watermark.mjs';
import {panels,fin,parapet,plant,sheet,rect} from './modern.mjs';
import {turn,wind} from './giwa.mjs';
import {ID,local,plan} from './arthall-site.mjs';

const STONE=0xc9c0b8, PALE=0xd3cbc2, BASE=0x977e78, ROOF=0x769786, FRAME=0xb4babb;
const ROSE=0xA87E79;

function theatre({b,d}) {
  const dir=mkdtempSync(join(tmpdir(),'seongsan-'));
  try {
    const source=fileURLToPath(new URL('../../blender/seongsan_arthall.py',import.meta.url));
    const input=join(dir,'plan.json'),output=join(dir,'geometry.json');
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',source,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for(const [near,material,colour,...points] of JSON.parse(readFileSync(output,'utf8'))) {
      if(!(near?d:b).pushTri(material,...points,colour))throw Error('Invalid theatre triangle '+JSON.stringify(points));
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}

export function arthall(L) {
  const {b,d}=L, low=-12, H=17, X0=-26.5, X1=32.2, Zf=36, PANE=0x325969;
  // The lobby facing the open-air foyer has tall glazed slots behind
  // substantial stone piers. Across the street the same bays are shorter.
  for(const left of [true,false]) {
    const e=left ? edge([X0,Zf],[X0,-37],1) : edge([X1,-37],[X1,Zf],1);
    e.quad(b,0,e.len,low,.42,0,BASE);
    panels(L,e,0,e.len,.42,H,STONE,{w:2.25,h:1.125});
    for(const y of [1.2,4.8,7.15]) e.quad(b,0,e.len,y,y+.42,.036,ROSE);
    for(let k=0;k<10;k++) {
      const s=(k+.5)*e.len/10, foot=left ? .25 : 3.8;
      const w=left?1.87:1.39;
      e.quad(b,s-w,s+w,foot,6.8,.055,PANE,GLASS);
      for(const offset of [-w-.39,w]) fin(b,e,s+offset,s+offset+.39,foot,7.15,.058,.54,PALE);
      for(const dx of [-w*.5,0,w*.5])e.quad(d,s+dx-.036,s+dx+.036,foot,6.83,.083,FRAME);
      for(const y of left?[2.93,3.64,5.34]:[5.34])e.quad(d,s-w,s+w,y,y+.084,.096,FRAME);
      e.quad(b,s-w,s+w,9.52,12.3,.055,0x355264,GLASS);
      fin(b,e,s-w-.21,s+w+.21,9.35,9.54,0,.41,PALE);
      for(const dx of [-w,0,w])fin(d,e,s+dx-.057,s+dx+.057,9.48,12.32,.055,.235,0x878480);
      if(left && k%3===1)e.quad(d,s-w+.18,s+w-.18,3.21,3.27,.089,0xF9D3A4,GLOW);
    }
  }
  // Rear bay with stage doors.
  const rear=plan.rear;
  for (const i of [0, 1, 2, 3, 4]) { const f = edge(rear[i], rear[i + 1], 1); f.quad(b, 0, f.len, low, H, 0, STONE); if (i === 0 || i === 4) for (let k = 0; k < 3; k++) f.quad(b, 3 + k * 4.4, 5 + k * 4.4, 6, 11, .04, PANE, GLASS);
    if (i === 2) { panels(L, f, 0, f.len, 1, H, STONE, { w: 2.6, h: 1.3, o: .01 }); f.quad(b, 6, 11, .2, 5.4, .05, 0x7d8586); f.quad(b, 14, 19, .2, 5.4, .05, 0x7d8586); for (let y = .7; y < 5.3; y += .5) for (const s of [6, 14]) f.quad(d, s, s + 5, y, y + .05, .07, 0x666d6e); fin(b, f, 4.5, 20.5, 5.8, 6.2, 0, 2.2, PALE); f.bar(b, 15, 15.4, 9, 9.3, 0, .4, 0xd8d4c4, GLOW); } }
  parapet(b, [...rear, [X1, Zf], [X0, Zf]], H, 1.2, PALE, 0x74957F, .5);
  // Stage tower, taller than everything.
  const T = [-14, 20, -34, -14], t = 32.3; walls(rect(...T), e => { panels(L, e, 0, e.len, H, t, STONE, { w: 3.4, h: 2 }); for (let i = 1; i < 6; i++) fin(b, e, e.len * i / 6 - .22, e.len * i / 6 + .22, H + 1.2, t - 1.9, 0, .32, PALE); fin(b, e, -.35, e.len + .35, t - 1.8, t - .2, 0, .35, PALE); });
  parapet(b, rect(T[0] - .35, T[1] + .35, T[2] - .35, T[3] + .35), t - .2, .9, PALE, 0x809987); plant(L, 3, -24, t - .2, 7, 5, 2.2);
  // Metal roof over the hall, falling in a curve from the stage tower to the lobby.
  const y = v => 27.5 - 7.4 * v ** 1.7, roof = (u, v) => [-19 + 44 * u, y(1 - v) + 1.5 * Math.sin(Math.PI * u), -14 + 48 * (1 - v)];
  sheet(b, roof, 10, 8, .5, ROOF, 0x9b9b95, FRAME);
  for (let i = 1; i < 22; i++) ribbon(d, [0, .25, .5, .75, 1].map(v => { const p = roof(i / 22, v); return [p[0], p[1] + .06, p[2]]; }), .16, 0xa9b4b8);
  for (const [x, s] of [[-18.6, 1], [24.6, -1]]) for (let i = 0; i < 8; i++) { const a = i / 8, c = (i + 1) / 8, z = v => -14 + 48 * v; b.pushQuad(0, [x, H, z(a)], [x, y(a) - .4, z(a)], [x, y(c) - .4, z(c)], [x, H, z(c)], PALE, [-s, 0, 0]); }
  b.pushQuad(0, [-18.6, H, 33.6], [24.6, H, 33.6], [24.6, 20.4, 33.6], [-18.6, 20.4, 33.6], PALE, [0, 0, 1]);
  theatre(L);
  for (const [x, z] of [[-22, -20], [27, -24], [27, -8]]) plant(L, x, z, H, 4, 6, 2.2);
  turn(L, -55.3);
}

// Re-use the two oneDraw textures. Warm reflections at the lobby and the
// paired pools of light under the lattice come from the fixture positions.
function lightPlaza(prim) {
  const mat=prim.getMaterial(), night=mat.getEmissiveTexture(), rough=mat.getMetallicRoughnessTexture();
  const pixels=t=>PNG.sync.read(Buffer.from(t.getImage())).data;
  const old=pixels(night), mr=pixels(rough);
  const atlas=new PNG({width:256,height:128}), finish=new PNG({width:256,height:1});
  const encode=(f,r,g,b)=>[r,g,b].map(a=>Math.round(a*Math.max(0,Math.min(1,f))**.45)).concat(255);
  for(let i=0;i<256;i++){
    const k=i<112 ? 0 : i<240 ? 1 : Math.floor((i-240)*3/16);
    finish.data.set(mr.subarray(4*k,4*k+4),4*i);
    const x=(i+.5-2)*86/108-64;
    for(let j=0;j<128;j++){
      const v=(j+.5)/128;
      let rgba;
      if(i<112) {
        const z=(v-.02)*88-21;
        let warm=0;
        for(const [u,t] of plan.doors)warm+=.66*Math.exp(-((x-u)**2/12+(z-t-1.75)**2/6.7));
        for(const [u,t] of plan.poles)warm+=.58*Math.exp(-((x-u)**2+(z-t)**2)/18);
        const glow=.079*Math.exp(-((x+44.6)**2/171+(z-3.5)**2/530));
        rgba=encode(warm+glow,255,229,165);
        rgba[1]=Math.min(255,rgba[1]+Math.round(glow*490));
      } else if(i<240) {
        const h=v*25.5, u=(i-114)*.52-32;
        const edge=.35+.65*Math.sin((u+2.7)*1.375)**8;
        // Warm light behind the three banks of doors falls away at
        // each mullion. Preserve cooler reflections along the curved
        // upper glass, with a thin band of light at the gallery floor.
        const low=.07+.25*edge*Math.exp(-Math.abs(h-8)/4);
        const ribbon=.19*Math.exp(-Math.abs(h-16)/1.8);
        const bay=Math.min(1,plan.doors.reduce((n,[x])=>n+Math.exp(-((x-u)**2)/11),0));
        rgba=h<5 ? encode(.11+bay*(.39+.24*edge),255,222,176)
          : encode(low+ribbon,153,197,225);
      } else if(i<=241) {
        const f=.025+.27*(Math.exp(-v*5)+Math.exp((v-1)*5));
        rgba=encode(f,254,228,199);
      } else if(i===244 || i===245) {
        rgba=encode(.066+.32*Math.exp(-v*5),245,223,185);
      } else rgba=old.subarray(4*k,4*k+4);
      atlas.data.set(rgba,4*(i+256*j));
    }
  }
  const p=prim.getAttribute('POSITION'), uv=prim.getAttribute('TEXCOORD_0'), normal=prim.getAttribute('NORMAL');
  const kind=new Uint8Array(p.getCount());
  for(let i=0;i<p.getCount();i++){
    const [a,h,b]=p.getElement(i,[]), [u,v]=local(a,b);
    const k=Math.floor(uv.getElement(i,[])[0]*3);
    const up=Math.abs(normal.getElement(i,[])[1]);
    // Continue the paving across the sloped edge, below the nominal datum.
    if(k===0 && h<.36 && u<20 && v>-20 &&
      (h>=.045 && up>.99 || v>38.9 && h>=-1.7 && up>.985)){
      kind[i]=1;
      uv.setElement(i,[(2+(u+64)*108/86)/256,Math.min(.99,.02+(v+21)/88)]);
    }else if(k===0 && v>43.3 && v<43.63 && (u<-16 || u>22) && h>12 && h<21.5){
      uv.setElement(i,[241/256,(h-12)/9.5]);
    }else if(k===0 && v>43.16 && (u<-14.7 || u>20.7) && h<23.8){
      uv.setElement(i,[245/256,Math.max(.01,h/24)]);
    }else if(k===0 && Math.abs(u+44.6)<2.1 && Math.abs(v-3.5)<2.1 && h>.55 && h<14.4){
      uv.setElement(i,[245/256,h/14.4]);
    }else if(k===1) {
      kind[i]=2;
      uv.setElement(i,[(114+Math.max(0,u+32)/.52)/256,Math.min(1,h/25.5)]);
    }else uv.setElement(i,[(243+5*k)/256,.5]);
  }
  const index=prim.getIndices().getArray();
  for(let i=0;i<index.length;i+=3) {
    const [a,b,c]=index.subarray(i,i+3);
    if(kind[a]!==kind[b]||kind[b]!==kind[c])
      throw Error('Mixed theatre finish '+JSON.stringify([a,b,c].map(j=>[kind[j],p.getElement(j,[])])));
  }
  night.setImage(new Uint8Array(PNG.sync.write(atlas)));
  rough.setImage(new Uint8Array(PNG.sync.write(finish)));
  mat.getEmissiveTextureInfo().setMagFilter(9729).setMinFilter(9729);
}

export async function writeArtHall(opts={matte:{rough:.7,metal:.06},emissive:[1,.88,.66]}) {
  const L=createLeveled({...opts,flat:false});
  arthall(L); wind(L);
  const dir=mkdtempSync(join(tmpdir(),'seongsan-glb-'));
  try {
    const raw=await exportLeveled(L,ID,{root:dir,file:'raw.glb'});
    const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
    const doc=await io.read(join(dir,'raw.glb'));
    const ranges=doc.getRoot().listNodes().map(node=>{
      const n=node.getMesh().listPrimitives()[0].getIndices().getCount();
      return [node.getExtras().standardCount || n,n];
    });
    if(!oneDraw(doc))throw Error('Missing theatre finishes');
    const [node]=doc.getRoot().listNodes(), [prim]=node.getMesh().listPrimitives();
    const indices=prim.getIndices().getArray(), sorted=new Uint32Array(indices.length);
    let offset=0, base=0, detail=raw.standard*3;
    for(const [n,total] of ranges) {
      sorted.set(indices.subarray(offset,offset+n),base);
      sorted.set(indices.subarray(offset+n,offset+total),detail);
      offset+=total; base+=n; detail+=total-n;
    }
    if(base!==raw.standard*3 || detail!==indices.length)throw Error('Unexpected theatre ranges');
    prim.getIndices().setArray(sorted);
    lightPlaza(prim);
    node.setExtras({standardCount:base,detailWithin:221,everyDevice:true});
    await doc.transform(prune({keepAttributes:true,keepExtras:true}),weld(),quantize({
      quantizePosition:16,quantizeNormal:8,quantizeColor:8,quantizeTexcoord:12}));
    if(prim.getIndices().getCount()!==sorted.length)throw Error('Theatre detail boundary moved');
    const file='models/heroes/'+ID+'.glb';
    const packed=watermarkGlbBuffer(await io.writeBinary(doc),file);
    writeFileSync(join('public',file),packed.buffer);
    return {...raw,drawCalls:1,bytes:packed.bytes};
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}

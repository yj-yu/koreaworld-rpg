// The realistic people of the game (public/people) as a fitted outfit.
// public/people builds the body, face, hair, clothes and recorded motion.
// This file only turns the result into what KWO1 can carry: one colour per
// vertex and no pictures. Fine meshes are cut out of the drawn hair, lashes
// and brows, and the face gets enough vertices to hold its painted skin.
//
// Simplified on purpose: hair follows the head only, cloth is sampled at its
// own vertices, and grain, pores and weave are left to the UE materials.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { createParts } from '../../../public/people/parts.js';
import { createStore,createShelf } from '../../../public/people/pack.js';
import { createBody } from '../../../public/people/pose.js';
import { createMoves } from '../../../public/people/faces.js';
import { patternTone,PATTERNS } from '../../../public/people/props.js';
import { openMotion } from '../../../public/avatar/motion-clips.js';
import { recordings } from './walk-clips.mjs';
import { walkingPhone } from './handsets.mjs';
import { MeshoptSimplifier } from '../../../public/lib/meshopt_simplifier.js';
import { channels } from './person-format.mjs';
import { armRoom,backDepths,coverWrists,fitCuffs,measureRoom } from './arm-room.mjs';
import { fitWaist } from './waist.mjs';

const root=new URL('../../../public/',import.meta.url),packs=new URL('people-packs/',root).href;
const bytes=url=>{
  const file=new URL(String(url).replace(/\?.*$/,''));
  if (!file.href.startsWith(root.href)) throw Error('Unexpected people file');
  const b=readFileSync(file);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const step=(a,b,x)=>{ x=clamp((x-a)/(b-a));return x*x*(3-2*x); };
const linear=Float64Array.from({length:256},(_,i)=>{ const x=i/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4; });

// Body vertices are stored once per pose, the head once. See KoopOutfit.h.
const BODY=47000;
// Hairs light each other. The game adds that light in its hair shader, here
// it is part of the colour (an estimate, judged by eye).
const SHEEN=1.9;
// Halvings of the painted face, the eyes, and the lashes and brows. Columns
// in a strip of hair where it is dense and at its thin end, and rows between
// two of its rungs there. hair: vertices it may use, wide strips are then cut
// into fewer hairs.
export const DETAIL=Object.freeze({
  crowd:{face:0,eyes:0,lines:1,headOnly:true}, // the head for passer.mjs, which has hair and clothes of its own
  rink:{face:1,eyes:1,lines:1,columns:1,least:1,tips:2,rows:1,hair:26000}, // the head of a skater, two activity models (skate-face.mjs)
  rider:{face:0,eyes:0,lines:1,hair:0}, // somebody on a bicycle, with the closed hair of passer.mjs (rider.mjs)
  mini:{face:1,eyes:2,lines:2,columns:3,tips:5,rows:1,hair:60000},
  full:{face:2,eyes:3,lines:3,columns:5,tips:14,rows:2,hair:220000},
  ultra:{face:2,eyes:3,lines:3,columns:8,tips:24,rows:3,hair:480000}
});

// ---- looks

const WORD=/^[A-Za-z0-9_-]{1,64}$/,TEXT=/^[A-Za-z0-9 #_.:-]{0,64}$/;
// A look can come from the page. It names packs and holds numbers, no paths.
export function checkPerson(look) {
  let left=600;
  const visit=(v,depth)=>{
    if (--left<0 || depth>5) throw Error('Unsupported person');
    if (v==null || typeof v==='boolean') return;
    if (typeof v==='number' && Number.isFinite(v)) return;
    if (typeof v==='string' && TEXT.test(v)) return;
    if (typeof v!=='object') throw Error('Unsupported person');
    for (const [k,x] of Object.entries(v)) {
      if (!WORD.test(k)) throw Error('Unsupported person');
      visit(x,depth+1);
    }
  };
  if (!look || typeof look!=='object' || !['f','m'].includes(look.sex) || !Array.isArray(look.wear)) throw Error('Unsupported person');
  visit(look,0);
  for (const w of [...look.wear,look.shoes,{name:look.hair?.style}])
    if (w?.name!=null && !WORD.test(w.name)) throw Error('Unsupported person');
  return look;
}

// ---- pictures

async function picture(name,size) {
  const {default:sharp}=await import('sharp');
  let image=sharp(Buffer.from(bytes(packs+name+'.webp'))).ensureAlpha();
  if (size) image=image.resize(...size,{fit:'fill'});
  const {data,info:{width:W,height:H}}=await image.raw().toBuffer({resolveWithObject:true});
  // colour: linear light. Otherwise the plain values from 0 to 1.
  return (x,y,out,colour=true)=>{
    const u=clamp(x*W-.5,0,W-1),v=clamp(y*H-.5,0,H-1),i=u|0,j=v|0,s=u-i,t=v-j;
    const a=(j*W+i)*4,b=i+1<W?a+4:a,down=j+1<H?W*4:0;
    for (let k=0;k<4;k++) {
      const get=q=>colour && k<3?linear[data[q+k]]:data[q+k]/255;
      out[k]=mix(mix(get(a),get(b),s),mix(get(a+down),get(b+down),s),t);
    }
    return out;
  };
}

// ---- small meshes: { a: { name: [array, width] }, index }

const size=m=>m.a.position[0].length/3;
function take(m,index) {
  const to=new Map(),from=[],list=new Uint32Array(index.length);
  index.forEach((v,i)=>{
    if (!to.has(v)) { to.set(v,from.length);from.push(v); }
    list[i]=to.get(v);
  });
  const a={};
  for (const [k,[x,w]] of Object.entries(m.a)) {
    const o=new x.constructor(from.length*w);
    from.forEach((v,i)=>{ for (let c=0;c<w;c++) o[i*w+c]=x[v*w+c]; });
    a[k]=[o,w];
  }
  return {a,index:list};
}
const triangles=(m,keep)=>{
  const out=[];
  for (let i=0;i<m.index.length;i+=3) {
    const t=[m.index[i],m.index[i+1],m.index[i+2]];
    if (keep(...t)) out.push(...t);
  }
  return out;
};
const uvOf=(m,i)=>m.a.uv[0].subarray(i*2,i*2+2),pointOf=(m,i)=>m.a.color[0].subarray(i*3,i*3+3),lidOf=(m,i)=>m.a.lid[0].subarray(i*4,i*4+4);
// Every triangle becomes four. Shared edges share their middle.
export function halve(m) {
  const n=size(m),edges=new Map(),pairs=[],index=[];
  const middle=(p,q)=>{
    const key=Math.min(p,q)*n+Math.max(p,q);
    let v=edges.get(key);
    if (v===undefined) { edges.set(key,v=n+pairs.length);pairs.push([p,q]); }
    return v;
  };
  for (let i=0;i<m.index.length;i+=3) {
    const [p,q,r]=[m.index[i],m.index[i+1],m.index[i+2]],a=middle(p,q),b=middle(q,r),c=middle(r,p);
    index.push(p,a,c,a,q,b,c,b,r,a,b,c);
  }
  const a={};
  for (const [k,[x,w]] of Object.entries(m.a)) {
    const o=new Float32Array((n+pairs.length)*w);
    o.set(x);
    pairs.forEach(([p,q],i)=>{ for (let c=0;c<w;c++) o[(n+i)*w+c]=(x[p*w+c]+x[q*w+c])/2; });
    a[k]=[o,w];
  }
  return {a,index:Uint32Array.from(index)};
}
const finer=(m,times)=>{ for (let i=0;i<times;i++) m=halve(m);return m; };

// ---- colours, the painted part of materials.js

const FACE=[1310,700,738,760].map(x=>x/2048),HAND=[730,1636,862,404].map(x=>x/2048),FRONT=[1552,840,440,440].map(x=>x/2048);
function skinColour(u,art) {
  const st=[0,0,0,0],was=[0,0,0,0],mark=[0,0,0,0],near=[0,0,0,0],[stubble,freckles,sun,blush]=u.uMark;
  const mole=(m,x,y)=>m[3]<.01?0:m[3]*Math.exp(-((Math.hypot(x-m[0],y-m[1])/(m[2]*.72))**4));
  return (uv,point,lid,out)=>{
    const [x,y]=uv,[scalp0,red,sky]=point,[up,low,rim,along]=lid;
    art.map(x,y,st);
    const lip=clamp((1-st[3])*2.2),c=st.slice(0,3);
    const hx=(x-FACE[0])/FACE[2],hy=(y-FACE[1])/FACE[3],gx=(x-HAND[0])/HAND[2],gy=(y-HAND[1])/HAND[3];
    const inFace=step(0,.06,hx)*step(0,.04,hy)*step(0,.03,1-hx)*step(0,.04,1-hy);
    const hand=Math.min(gx,gy,1-gx,1-gy)>=0 && scalp0<=.1?1:0;
    if (art.old && u.uAge*inFace>.01) {
      art.old(clamp(hx),clamp(hy),was);
      const k=(c[0]+c[1]+c[2])/Math.max(was[0]+was[1]+was[2],.02);
      const tone=was.slice(0,3).map((v,i)=>mix(v,c[i]/k,.6));
      for (let i=0;i<3;i++) c[i]=mix(c[i],tone[i],u.uAge*inFace);
    }
    if (hand) art.marks(gx,.6875+gy*.3125,mark,false);
    else if (hx>=0 && hx<=1 && hy>=0 && hy<=1) { art.marks(hx,hy*.6875,mark,false);for (let i=0;i<3;i++) mark[i]*=step(0,.06,hx)*step(0,.03,1-hx); }
    else mark.fill(0);
    const fx=(x-FRONT[0])/FRONT[2],fy=(y-FRONT[1])/FRONT[3],front=step(0,.08,fx)*step(0,.08,fy)*step(0,.08,1-fx)*step(0,.08,1-fy);
    art.close(clamp(fx),clamp(fy),near,false);
    const crease=mix(.62,near[0],front),uneven=(mix(.5,near[2],front)-.5)*2*(1-.6*u.uMake*(1-hand)*front);
    const scalp=step(.15,.75,scalp0)*(1-hand),flush=clamp(red*mix(mix(.62,.34,u.uMake),1,hand));
    const mul=(k,by)=>{ for (let i=0;i<3;i++) c[i]*=mix(1,by[i],k); };
    const to=(k,by)=>{ for (let i=0;i<3;i++) c[i]=mix(c[i],by[i],k); };
    for (let i=0;i<3;i++) c[i]*=u.uTone[i];
    mul(flush,[1.03,.73,.70]);
    for (let i=0;i<3;i++) c[i]*=[1.02,.73,.70][i]**(uneven*.85);
    mul(1-step(.1,.75,sky),[.90,.86,.84]);
    const f=1-hand;
    mul(f*mark[1]*freckles,[.80,.62,.50]);
    mul(clamp(sun*mark[2]),[.86,.76,.68]);
    mul(f*clamp(red*1.1*blush),[1.05,.74,.74]);
    to(f*clamp(mark[0]*stubble*1.5,0,.85)*(1-lip),c.map((v,i)=>v*[.52,.56,.60][i]+u.uHair[i]*.25));
    to(f*clamp(mole(u.uMole,x,y)+mole(u.uMole2,x,y),0,.85),[.075,.036,.024]);
    if (hand) {
      mul(step(0,.3,.47-mark[0])*(.55+.45*u.uAge),[.74,.60,.54]);
      const nail=step(.34,.50,along),end=step(.93,.97,along),moon=step(.60,.54,along)*.35;
      let paint=[.50,.285,.225].map((v,i)=>mix(u.uTone[i]*v,[.52,.39,.32][i],Math.max(end*.75,moon)));
      if (along>=.5) paint=paint.map((v,i)=>mix(v,u.uNail[i],u.uNail[3]));
      to(nail*.85,paint);
    }
    to(lip,c.map((v,i)=>v*u.uLips[i]*(1+uneven*.8)));
    for (let i=0;i<3;i++) c[i]*=1-[.8,1.05,1.1][i]*clamp(.57-crease,0,.5)*front*mix(.5+.7*u.uAge,1,lip);
    // lash line, crease of the lid and the wet rim
    const wet0=step(.3,.8,rim),cave=up>=.99?wet0:0,wet=wet0-cave,inEye=step(.02,.24,along)*step(1.02,.85,along)*f;
    const line=step(.13,.02,up)*.6*inEye+step(.09,.02,low)*.22*inEye;
    const at=(.075+.145*step(0,.55,along)+.02*step(.6,1,along))*mix(.75,1.25,u.uCrease),d=up-at;
    const fold=step(.02,.22,u.uCrease)*step(.02,.16,along)*f*step(1.25,1,up)*(1-step(.93,1,along)*.6);
    for (let i=0;i<3;i++) c[i]*=1-fold*([.36,.45,.46][i]*Math.exp(-((d/.02)**2))+(d<0?[.13,.17,.175][i]*Math.exp(-((d/.055)**2)):0));
    mul(line*(1-wet*.7),[.30,.22,.20]);
    to(wet*.65,u.uTone.map((v,i)=>v*[.42,.19,.15][i]));
    const roll=step(.10,.32,along)*step(1,.80,along)*f*(1-wet),deep=(.35+.65*u.uMake)*(1-.8*u.uAge);
    for (let i=0;i<3;i++) {
      c[i]*=1+roll*deep*(.10*Math.exp(-(((low-.24)/.11)**2))-[.12,.155,.16][i]*Math.exp(-(((low-.50)/.09)**2)));
      c[i]*=1-u.uMake*inEye*[.14,.20,.20][i]*step(.55,.08,up);
      c[i]*=1-u.uMake*inEye*[.52,.60,.62][i]*step(.10,.03,up)*(1-wet)*step(.10,.45,along)*step(1,.86,along);
    }
    to(cave,[.075,.018,.015]);
    to(scalp*.97,u.uHair.map(v=>v*1.1));
    // the game shades folds that see little sky, a plain material cannot
    const open=mix(.55,1,clamp(sky*1.12));
    for (let i=0;i<3;i++) out[i]=clamp(c[i]*open);
    out[3]=lip;out[4]=wet;
    return out;
  };
}
function eyeColour(u,map) {
  const t=[0,0,0,0];
  return (uv,shade,out)=>{
    const x=(uv[0]-.5)*2/u.uIrisR,y=(uv[1]-.5)*2/u.uIrisR,r=Math.hypot(x,y);
    map(clamp(x*.22+.5),clamp(y*.22+.5),t);
    const k=step(1.06,.86,r),lit=(t[1]*t[1]*1.7+.26*step(.28,.42,r))*(.80+.50*step(-.7,.9,.35*y))*mix(.45,1,step(.94,.86,r));
    for (let i=0;i<3;i++) {
      const white=t[i]*[.96,.90,.865][i]*mix([.90,.72,.67][i],1,step(2.25,1.35,r));
      out[i]=clamp(mix(white,u.uIris[i]*lit,k)*shade[i]);
    }
  };
}

// ---- one person

// The browser unpacks in a stream. Node aborts the whole process when a worker
// is stopped while such a stream opens, so here the packs are unpacked at once.
const Streamed=globalThis.DecompressionStream;
globalThis.DecompressionStream=class {
  constructor(format) {
    if (format!=='deflate-raw') return new Streamed(format);
    const parts=[];
    return new TransformStream({transform(x){parts.push(x);},
      flush(out){out.enqueue(new Uint8Array(inflateRawSync(Buffer.concat(parts))));}});
  }
};

// Loaded once and shared by the detailed people and the crowd (passer.mjs).
let shared;
export const kit=()=>shared??=open();
async function open() {
  await MeshoptSimplifier.ready;
  const read=async url=>bytes(url),shelf=await createShelf(packs,async url=>JSON.parse(Buffer.from(bytes(url)))).ready;
  const bank=openMotion(bytes(new URL('avatar-assets/motion.bin',root)));
  // the small pictures that the browser averages for the shape of somebody further away
  const small=new Map(),pixels=name=>{
    if (!small.has(name)) small.set(name,import('sharp').then(async ({default:sharp})=>{
      const {data,info:{width,height}}=await sharp(Buffer.from(bytes(packs+name+'.webp'))).ensureAlpha()
        .resize(128,128,{fit:'fill'}).raw().toBuffer({resolveWithObject:true});
      return {data,width,height};
    }));
    return small.get(name);
  };
  // The browser caches these hands for distant crowds. The desktop uses
  // the same source mesh up close, where individual fingers grip a prop.
  // Reserve 280 skin triangles below the far head in that pass only. Keep
  // the original attribute weights, locks, garment and face budgets.
  const streetSkin=new WeakSet();
  const simplifier={...MeshoptSimplifier,
    simplifyWithAttributes(index,position,stride,attributes,width,weights,lock,target,...options) {
      if (lock && streetSkin.has(position)) target=Math.min(index.length,Math.max(target,280*3));
      return MeshoptSimplifier.simplifyWithAttributes(index,position,stride,attributes,width,weights,lock,target,...options);
    }
  };
  const parts=createParts({base:packs,pack:createStore(packs,read,{shelf}),simplifier,pixels,bank});
  async function street(h,sex) {
    streetSkin.add(h.kinds.skin.position);
    try { return await parts.far(h,sex); }
    finally { streetSkin.delete(h.kinds.skin.position); }
  }
  let rigs;
  return {bank,parts,street,rigs:()=>rigs??=parts.start()};
}
const triple=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]];

export async function fitPerson(raw,level='full',social=false,walk=0) {
  // A numbered source clip and the social pose bank are independent.
  if (typeof social==='number') {walk=social;social=false;}
  const look=checkPerson(structuredClone(raw)),detail=DETAIL[level];
  if (!detail) throw Error('Realistic people need a detailed level');
  const {bank,parts}=await kit();
  const h=await parts.harvest(look),K=h.kinds,scale=look.scale||1;
  const names=h.bones.map(b=>b.name),headAt=names.indexOf('Head'),bind=h.bones[headAt];
  const home=new THREE.Matrix4().compose(new THREE.Vector3(...bind.bindP),new THREE.Quaternion(...bind.bindQ),new THREE.Vector3(1,1,1)).invert();
  const settings=slot=>h.slots[slot],body=[],rigid=[];

  // how far each point of the head goes for an expression, in head space
  const [faces,plain]=await Promise.all([parts.people.pack('faces'),parts.people.pack('body-'+(look.sex==='m'?'m':'f'))]);
  const moves=createMoves(THREE,faces,plain).face(plain,plain.a.position,{seed:0}).uniforms.uMoves.value.image.data;
  const half=THREE.DataUtils.fromHalfFloat,{uMood,uMood2,uFit}=h.slots[0];
  const push=(point,kind,k,at)=>{ // kind: shut, smile, jaw, round, brows, frown, sad
    if (point>65000) return;
    for (let set=0;set<2;set++) {
      const o=(point+(kind+7*set)*4096)*4;
      for (let c=0;c<3;c++) at[set*3+c]+=k*half(moves[o+c]);
    }
  };
  const [smile,open,round,frown]=uMood,[sad,brows,blink]=uMood2,shut=clamp(blink);
  const mood=[[0,shut*uFit],[1,smile*(1-.22*smile)],[2,clamp(open)],[3,clamp(round)],[4,brows],[5,frown],[6,sad]];
  const live={LidHalf:p=>push(p.v,0,.5*(1-shut)*uFit,p.at),Blink:p=>push(p.v,0,(1-shut)*uFit,p.at),
    Joy:p=>push(p.v,1,Math.max(0,.78-smile*(1-.22*smile)),p.at),BrowUp:p=>push(p.v,4,Math.max(0,1-brows),p.at)};

  if (social) {
    live.Jaw=p=>push(p.v,2,1-clamp(open),p.at);
    live.Frown=p=>push(p.v,5,1-clamp(frown),p.at);
  }

  // the face as this person holds it, with the changes beside every point
  function soup(kind,m=K[kind]) {
    const n=m.position.length/3,p=Float32Array.from(m.position),q=Float32Array.from(m.normal);
    const a={position:[p,3],normal:[q,3],uv:[Float32Array.from(m.uv),2],color:[Float32Array.from(m.color),3]};
    if (m.lid) a.lid=[Float32Array.from(m.lid,x=>x/255),4];
    if (m.sheer) a.sheer=[Float32Array.from(m.sheer),1];
    if (['skin','eyes','lash'].includes(kind)) for (const name of Object.keys(live)) a[name]=[new Float32Array(n*6),6];
    if (a.Joy) for (let i=0;i<n;i++) {
      const v=m.point[i];
      if (v>65000) continue;
      const at=[0,0,0,0,0,0];
      for (const [k,w] of mood) if (Math.abs(w)>.002) push(v,k,w,at);
      for (let c=0;c<3;c++) { p[i*3+c]+=at[c];q[i*3+c]+=at[3+c]; }
      for (const [name,move] of Object.entries(live)) { at.fill(0);move({v,at});a[name][0].set(at,i*6); }
    }
    // the first joint that is not the head decides where a point belongs
    a.own=[Float32Array.from({length:n},(_,i)=>i),1];
    a.stiff=[Float32Array.from({length:n},(_,i)=>{ let w=0;for (let c=0;c<4;c++) if (m.joints[i*4+c]===headAt) w+=m.weights[i*4+c];return w>=(detail.headOnly?90:253)?1:0; }),1];
    a.slot=[Float32Array.from(m.slot),1];
    return {a,index:m.index,joints:m.joints,weights:m.weights};
  }
  const bySlot=m=>[...new Set(Array.from(m.index,v=>m.a.slot[0][v]))].map(slot=>[settings(slot),{...m,index:triangles(m,v=>m.a.slot[0][v]===slot)}]);

  // parts of the head: a mesh in head space with its expressions
  function onHead(name,m,colours,{rough,metal=0,lift=0}={}) {
    if (!m.index.length) return;
    const g=new THREE.BufferGeometry(),n=size(m),[p]=m.a.position,[q]=m.a.normal,v=new THREE.Vector3();
    const P=new Float32Array(n*3),N=new Float32Array(n*3),turn=new THREE.Matrix3().setFromMatrix4(home);
    for (let i=0;i<n;i++) {
      v.fromArray(q,i*3).normalize();
      const away=v.clone().multiplyScalar(lift);
      v.applyMatrix3(turn).toArray(N,i*3);
      v.fromArray(p,i*3).add(away).applyMatrix4(home).toArray(P,i*3);
    }
    g.setAttribute('position',new THREE.BufferAttribute(P,3));
    g.setAttribute('normal',new THREE.BufferAttribute(N,3));
    g.setIndex(new THREE.BufferAttribute(m.index,1));
    const moving=(social?[...channels,'Jaw','Frown']:channels).filter(k=>m.a[k]?.[0].some(x=>Math.abs(x)>1e-6));
    if (moving.length) {
      g.morphTargetsRelative=true;g.morphAttributes.position=[];g.morphAttributes.normal=[];
      for (const k of moving) {
        const [a]=m.a[k],dp=new Float32Array(n*3),dn=new Float32Array(n*3);
        for (let i=0;i<n;i++) {
          v.fromArray(a,i*6).applyMatrix3(turn).toArray(dp,i*3);
          v.fromArray(a,i*6+3).applyMatrix3(turn).toArray(dn,i*3);
        }
        const one=new THREE.BufferAttribute(dp,3);
        one.name=k;
        g.morphAttributes.position.push(one);g.morphAttributes.normal.push(new THREE.BufferAttribute(dn,3));
      }
    }
    const mesh=new THREE.Mesh(g);
    rigid.push({name,mesh,index:m.index,vertices:Uint32Array.from({length:n},(_,i)=>i),colours,rough,metal,rigid:true});
  }
  // parts that bend with the body: the points of the source and their joints
  function onBody(name,m,colours,{rough,metal=0,cloth=false}) {
    if (!m.index.length) return;
    body.push({name,index:m.index,colours,rough,metal,position:m.a.position[0],normal:m.a.normal[0],
      joints:m.joints,weights:m.weights,own:Uint32Array.from(m.a.own[0]),mesh:{userData:{fabric:cloth}}});
  }
  const paint=(m,f)=>{
    const n=size(m),out=new Float32Array(n*3),c=[0,0,0,0,0];
    for (let i=0;i<n;i++) { f(i,c);out[i*3]=c[0];out[i*3+1]=c[1];out[i*3+2]=c[2]; }
    return out;
  };
  const split=(m,f)=>{ // stiff triangles go to the head, the others to the body
    const [s]=m.a.stiff,on=(a,b,c)=>s[a] && s[b] && s[c],t=keep=>Object.assign(take(m,triangles(m,keep)),{joints:m.joints,weights:m.weights});
    const bends=new Uint8Array(s.length),all=m.index;
    for (let i=0;i<all.length;i+=3) if (!on(all[i],all[i+1],all[i+2])) for (let k=0;k<3;k++) bends[all[i+k]]=1;
    // one ring of the head stays on the body too, so no crack opens at the seam
    f(t((...x)=>on(...x)),true);f(t((...x)=>!on(...x) || x.some(v=>bends[v])),false);
  };
  
  // skin
  let tone=[.5,.3,.23];
  const skin=soup('skin');
  if (social && !detail.headOnly) coverWrists(h,skin,plain.a['skin.t']);
  for (const [u,part] of bySlot(skin)) {
    const [map,marks,close,old]=await Promise.all([picture(u.map),picture('marks'),picture('close'),u.uAge>.01 && u.uOld && u.uOld!==u.map?picture(u.uOld):null]);
    const colour=skinColour(u,{map,marks,close,old});
    split(part,(m,head)=>{
      if (head) { // the painted front in full, the rest of the head once
        const {uv:[uv],lid:[lid]}=m.a,front=(v)=>uv[v*2]>FRONT[0] && uv[v*2]<FRONT[0]+FRONT[2] && uv[v*2+1]>FRONT[1] && uv[v*2+1]<FRONT[1]+FRONT[3] || lid[v*4+3]>0;
        const list=triangles(m,(...t)=>t.some(front)),inside=new Set(list);
        const near=take(m,list),far=take(m,triangles(m,(...t)=>!t.some(front) || !t.every(v=>inside.has(v) && front(v))));
        for (const [mesh,times] of [[near,detail.face],[far,detail.face-1]]) {
          const f=finer(mesh,times),kinds=new Uint8Array(size(f));
          const colours=paint(f,(i,c)=>{
            colour(uvOf(f,i),pointOf(f,i),lidOf(f,i),c);
            kinds[i]=c[4]>.5?2:c[3]>.5?1:0;
          });
          // every triangle is one surface, so neighbours keep points of their own
          const most=(a,b,c)=>kinds[a]===kinds[b] || kinds[a]===kinds[c]?kinds[a]:kinds[b]===kinds[c]?kinds[b]:0;
          f.a.colour=[colours,3];
          for (const [k,name,rough] of [[0,'skin',.56],[1,'lips',.46],[2,'waterline',.2]]) {
            const x=take(f,triangles(f,(...t)=>most(...t)===k));
            onHead(name,x,x.a.colour[0],{rough});
          }
          if (mesh===near) {
            const sum=[0,0,0];
            for (let i=0;i<colours.length;i+=3) for (let c=0;c<3;c++) sum[c]+=colours[i+c];
            tone=sum.map(x=>x/(colours.length/3));
          }
        }
      } else onBody('skin',m,paint(m,(i,c)=>colour(uvOf(m,i),pointOf(m,i),lidOf(m,i),c)),{rough:.56});
    });
  }

  // eyes: the iris slides under the lids, the corners stay
  for (const [u,part] of bySlot(soup('eyes'))) {
    const colour=eyeColour(u,await picture(u.map)),m=finer(take(part,part.index),detail.eyes),n=size(m),look=new Float32Array(n*6);
    for (let i=0;i<n;i++) {
      const r=Math.hypot(m.a.uv[0][i*2]-.5,m.a.uv[0][i*2+1]-.5)*2;
      look[i*6]=.00256*step(1.2,.5,r);
    }
    m.a.Look=[look,6];
    // Behind closed lids the ball sinks back a little, so a sideways glance
    // never shows it through the corner.
    const shutting=m.a.Blink[0];
    for (let i=0;i<n;i++) shutting[i*6+2]-=.0015;
    onHead('eyes',m,paint(m,(i,c)=>colour(uvOf(m,i),pointOf(m,i),c)),{rough:.14});
  }

  // lashes, brows and beard: cells of the drawing that hold enough ink
  const [line,soft]=await Promise.all([picture('hairline'),picture('hairline',[320,320])]);
  for (const [u,part] of [...bySlot(soup('lash')),...(h.beard?bySlot(soup('lash',h.beard)):[])]) {
    const beard=!!part.a.sheer,m=finer(take(part,part.index),beard?0:detail.lines),[x0,y0,w,k]=u.uCell,t=[0,0,0,0],{uv:[uv],color:[own]}=m.a;
    const ink=new Float32Array(size(m));
    const colours=paint(m,(i,c)=>{
      let a;
      if (beard) a=m.a.sheer[0][i];
      else {
        (u.uNear?soft:line)(x0+clamp(uv[i*2],.002,.998)*w,y0+clamp(uv[i*2+1],.002,.998)*k,t,false);
        a=1-(1-clamp(t[1]*2*u.uAmount[0]))*(1-t[0]*clamp(u.uAmount[1]));
        if (w>.9 && uv[i*2+1]>.9605) a*=.22;
      }
      ink[i]=a;
      const solid=u.uNear?step(0,.95,a)*.9:step(.2,.6,a);
      for (let j=0;j<3;j++) c[j]=mix(tone[j],u.uInk[j]*(beard?own[i*3+j]:1),solid);
    });
    m.a.colour=[colours,3];
    const cut=take(m,triangles(m,(a,b,c)=>ink[a]+ink[b]+ink[c]>(beard?.75:u.uNear?.3:1.2)));
    onHead('brows',cut,cut.a.colour[0],{rough:.8,lift:.0002+u.uNear*.05});
  }

  const actor=createBody(THREE,bank,h);
  const rest=detail.headOnly || social ? measureRoom(actor,h,bank.clips.get('stand')) : undefined;
  if (detail.headOnly) return {rest,head:rigid.map(l=>({name:l.name,index:l.index,colours:l.colours,
    moves:Object.fromEntries((l.mesh.geometry.morphAttributes.position??[]).map(a=>[a.name,a.array])),
    position:l.mesh.geometry.attributes.position.array,normal:l.mesh.geometry.attributes.normal.array,
    motion:social?l.mesh.geometry.morphAttributes:undefined})),h,skin:plain.a['skin.t'],from:plain.a['skin.from']};

  // hair: strips with a drawing of strands. Each cell full of hair becomes a ribbon.
  const ribbons=async columns=>{
    const m=soup('hair'),{uv:[uv],color:[depth],position:[p],normal:[q]}=m.a,u=settings(K.hair.slot[0]);
    const strand=await picture('strand',[8*Math.round(detail.tips*columns),96]),t=[0,0,0,0];
    const out={position:[],normal:[],colour:[]},index=[],ink=[];
    const grown=step(.3,.5,1-u.uHair[2]/Math.max(u.uHair[0],1e-3)),fair=step(.02,.3,u.uHair[1]);
    const put=(quad,s,d)=>{ // place in a strip: s across, d along
      const [a,b,c,e]=quad,w=[(1-s)*(1-d),s*(1-d),(1-s)*d,s*d],mean=(x,n,k)=>x[a*n+k]*w[0]+x[b*n+k]*w[1]+x[c*n+k]*w[2]+x[e*n+k]*w[3];
      strand(mean(uv,2,0),mean(uv,2,1),t,false);
      const rootK=mean(depth,3,0),deep=mean(depth,3,1),old=.62*(1-step(.02,.42,rootK))*grown,v=out.position.length/3;
      const base=u.uHair.map((x,i)=>mix(x,Math.min(x,[.024,.013,.009][i]),old)),grey=base[0]*.4+base[1]*.4+base[2]*.2;
      const lit=SHEEN*mix(.45+1.1*t[0],.70+.60*t[0],fair)*mix(.35,1,deep)*(1.06+.08*rootK);
      for (let k=0;k<3;k++) { out.position.push(mean(p,3,k));out.normal.push(mean(q,3,k));out.colour.push(clamp(mix(base[k],grey,.18)*lit)); }
      ink.push(t[3]);
      return v;
    };
    for (let i=0;i<m.index.length;i+=6) {
      const quad=[m.index[i],m.index[i+2],m.index[i+1],m.index[i+5]],thin=Math.max(...quad.map(v=>uv[v*2+1]))>.4 || quad.some(v=>uv[v*2]>.5);
      const [C,R]=thin?[Math.round(detail.tips*columns),detail.rows]:[Math.max(detail.least??2,Math.round(detail.columns*columns)),1],grid=new Int32Array((C+1)*(R+1)).fill(-1);
      const v=(x,y)=>{ const at=y*(C+1)+x;return grid[at]<0?grid[at]=put(quad,x/C,y/R):grid[at]; };
      for (let y=0;y<R;y++) for (let x=0;x<C;x++) {
        const a=v(x,y),b=v(x+1,y),c=v(x,y+1),d=v(x+1,y+1);
        // cut along the diagonal that leaves the smoother tip
        for (const t of ink[a]+ink[d]>ink[b]+ink[c]?[[a,c,d],[a,d,b]]:[[a,c,b],[b,c,d]])
          if (ink[t[0]]+ink[t[1]]+ink[t[2]]>1.2) index.push(...t);
      }
    }
    return take({a:{position:[Float32Array.from(out.position),3],normal:[Float32Array.from(out.normal),3],colour:[Float32Array.from(out.colour),3]}},index);
  };
  if (K.hair && detail.hair) {
    let cut=await ribbons(1);
    if (size(cut)>detail.hair) cut=await ribbons(Math.max(.3,.9*detail.hair/size(cut)));
    onHead('hair',cut,cut.a.colour[0],{rough:.47});
  }

  // hats, glasses, bags and what a job brings
  if (K.prop) {
    const m=soup('prop'),f=K.prop.finish,e=K.prop.edge,kind=v=>Math.round(clamp(f[v*4])*20)+(f[v*4+1]>.5?100:0);
    for (const k of new Set(Array.from(m.index,kind))) {
      const part={...m,index:triangles(m,(a,b,c)=>kind(a)===k && Math.max(e[a],e[b],e[c])>=0)};
      split(part,(x,head)=>(head?onHead:onBody)('prop',x,Float32Array.from(x.a.color[0],v=>clamp(v)),{rough:(k%100)/20,metal:k>=100?1:0}));
    }
  }

  // clothes: what the body has room for
  const used=body.reduce((s,l)=>s+l.own.length,0),dressed=soup('cloth');
  let index=K.cloth.index;
  for (let goal=index.length/3;new Set(index).size+used>BODY;goal*=.85) {
    if (goal<4000) throw Error('Too much cloth for one outfit');
    index=parts.garments(K.cloth,goal,[.35,.5,.1]);
  }
  for (const [u,part] of bySlot({...dressed,index})) {
    const map=await picture(u.map,[384,384]),m=Object.assign(take(part,part.index),{joints:part.joints,weights:part.weights}),t=[0,0,0,0];
    const colours=paint(m,(i,c)=>{
      const v=m.a.own[0][i],fold=m.a.color[0];
      map(m.a.uv[0][i*2],m.a.uv[0][i*2+1],t);
      for (let k=0;k<3;k++) c[k]=t[k]*u.uTint[k]*fold[i*3+k];
      if (u.uPattern) patternTone(PATTERNS[u.uPattern-1],K.cloth.pat.subarray(v*5,v*5+4),K.cloth.pat[v*5+4],u.uCuff,c.slice(0,3),fold[i*3+1]).forEach((x,k)=>{ c[k]=x; });
      for (let k=0;k<3;k++) c[k]=clamp(c[k]);
    });
    // outer layers are drawn a little nearer in the game. Here they stand off
    if (u.uLift) m.a.position[0].forEach((_,i,p)=>{ p[i]+=m.a.normal[0][i]*u.uLift*.5; });
    onBody('cloth',m,colours,{rough:clamp(u.roughness??.9),cloth:true});
  }
  if (social) {
    fitWaist(h,body);
    fitCuffs(h,body);
  }

  // motion: the recorded clips the browser uses. Phase zero is the same foot
  // as in the crowd (passer.mjs), so a change of detail never swaps the legs.
  const relax=armRoom(actor,rest),joints=new Float32Array((names.length+27)*12),frame=new THREE.Matrix4();
  const female=look.sex==='f',kid=(look.age??30)<13,old=(look.age??30)>=72;
  const clips={walk:kid?'kid':old?'old':female?'plain2':'plain',run:kid?'runKid':'jog',idle:'stand'};
  const back=social?new Float32Array(64).fill(Infinity):undefined;
  let backRow=-1;
  if (walk && bank.clips.has(recordings[walk-1])) clips.walk=recordings[walk-1];
  const phone=walk ? walkingPhone(bank,walk,h.bones,actor,scale) : undefined;
  function pose(kind,phase) {
    if (back) backRow=kind==='run'?-1:(kind==='idle'?16:0)+Math.round(16*phase)%16;
    const clip=bank.clips.get(clips[kind]);
    // Unreal repeats the held stand every few seconds: breathe in and back
    const at=kind==='idle'?1.2*(1-Math.cos(2*Math.PI*phase))/2/clip.T:phase%1;
    actor.play(clip,at);
    if (kind==='idle') relax();
    actor.settle();actor.world(0,0,0,0,scale);
    actor.write(joints,0);actor.joint('Head',frame);
    return frame;
  }
  const place=(l,p,n)=>{
    for (let i=0;i<l.own.length;i++) {
      const v=l.own[i];
      let px=0,py=0,pz=0,nx=0,ny=0,nz=0;
      const [x,y,z]=triple(l.position,i),[a,b,c]=triple(l.normal,i);
      for (let k=0;k<4;k++) {
        const w=l.weights[v*4+k]/255;
        if (!w) continue;
        const o=l.joints[v*4+k]*12,m=joints;
        px+=w*(m[o]*x+m[o+1]*y+m[o+2]*z+m[o+3]);py+=w*(m[o+4]*x+m[o+5]*y+m[o+6]*z+m[o+7]);pz+=w*(m[o+8]*x+m[o+9]*y+m[o+10]*z+m[o+11]);
        nx+=w*(m[o]*a+m[o+1]*b+m[o+2]*c);ny+=w*(m[o+4]*a+m[o+5]*b+m[o+6]*c);nz+=w*(m[o+8]*a+m[o+9]*b+m[o+10]*c);
      }
      const s=1/(Math.hypot(nx,ny,nz)||1);
      p[i*3]=px;p[i*3+1]=py;p[i*3+2]=pz;n[i*3]=nx*s;n[i*3+1]=ny*s;n[i*3+2]=nz*s;
    }
    if (backRow>=0 && l.name==='cloth') backDepths(p,bind.bindP[1]*1.1*scale,back,backRow);
  };
  // The fingers' resting curl varies with build and age. The solver must
  // subtract the same resting hand that is baked into this wardrobe.
  const motion=social?{bones:h.bones,leg:h.leg,bodyY:h.bodyY,seed:h.seed,age:h.age,scale,clips,rest,back}:undefined;
  return {body,rigid,pose,place,joints,phone,motion,bones:h.bones,dispose(){
    phone?.dispose();
    for (const l of rigid) l.mesh.geometry.dispose();
  }};
}

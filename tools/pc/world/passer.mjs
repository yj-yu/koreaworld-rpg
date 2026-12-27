// The realistic people of the game (public/people) for the wider street.
// The browser draws a citizen further away as one small mesh with its colours
// in the points and two joints a point. That is what a crowd rig here holds
// too, so this file keeps the shape, moves the recorded walks onto the 20
// joints KGC1 knows, and lays them out in the same 48 rows as before.
//
// Simplified on purpose: one person stands for each kind of citizen, dyed by
// the actor's own colours. Toes and skirts follow the foot and the thigh. The
// eyes stay open: no blinks or smiles until somebody is near.
import * as THREE from 'three';
import { kit,fitPerson } from './person.mjs';
import { MeshoptSimplifier } from '../../../public/lib/meshopt_simplifier.js';
import { createBody,farNames } from '../../../public/people/pose.js';
import { createPoser } from '../../../public/people/poser.js';
import { at as moment } from '../../../public/people/gestures.js';
import { archAvatar,archLook } from '../../../public/avatar/look.js';
import { lookFrom } from '../../../public/people/wardrobe.js';

export const rows=48;
// Rows of the table: first row, how many, clip and what an arm does on top.
const LINES=[[0,16,'walk'],[16,4,'idle'],[20,4,'phone'],[24,4,'sit'],[28,4,'hail'],[32,16,'run']];
const CLIPS={
  f:{walk:'plain2',run:'jog',idle:'stand'},m:{walk:'plain',run:'jog',idle:'stand'},
  kid:{walk:'kid',run:'runKid',idle:'stand'},old:{walk:'old',run:'jog',idle:'stand'}
};
const AGE={child:10,youth:24,senior:71};
// Material classes of KoopFaces.h: 0 keeps its paint, then skin, hair, top
// and legs, which take the colours of the actor. 7 glasses, 8 mask.
const PAINT=0,SKIN=1,HAIR=2,TOP=3,LEGS=4,GLASSES=7,MASK=8;
const BACKPACK=3*257,LONG=/coat|skirt|robe|gown|^dress/;

function person(arch) {
  const kind=arch.id.split('-')[1],size={heightM:arch.heightM};
  // The first one in trousers: a long hem needs joints of its own to sit down.
  let look;
  for (let k=0;k<40 && (!look || look.wear.some(w=>LONG.test(w.name)));k++) {
    const npc={uuid:'crowd-'+arch.id+(k?'-'+k:''),age:AGE[kind]??38};
    look=lookFrom(archAvatar(npc,arch.id,size,archLook(npc,arch.id)),{id:npc.uuid,age:npc.age,season:'m'});
  }
  // legs come first, what is worn over the rest comes last
  const bottom=look.wear.find(w=>w.name!=='leggings'),top=look.wear.findLast(w=>!/^(work-vest|vest-tactical|apron)/.test(w.name));
  look.dye={top:top?.name,bottom:bottom?.name,shoes:look.shoes?.name};
  return {look,clips:CLIPS[kind==='child'?'kid':kind==='senior'?'old':arch.id.endsWith('-f')?'f':'m']};
}

// One 3x4 matrix for each row and joint, in the order of boneNames.
function table(bank,rig,scale,clips,boneNames) {
  const body=createBody(THREE,bank,{...rig,skirt:.08}),line=new Float32Array(27*12);
  const poser=createPoser(bank,{bones:body.bones,list:rig.bones,leg:rig.leg,bodyY:rig.bodyY});
  const at=boneNames.map(n=>bank.bones.indexOf(n)),out=Buffer.alloc(rows*boneNames.length*24);
  if (at.includes(-1)) throw Error('Unknown crowd joint');
  for (const [first,n,kind] of LINES) for (let k=0;k<n;k++) {
    const name=kind==='phone'?'standScreen':kind==='sit'?'sit':clips[kind]??clips.idle,clip=bank.clips.get(name);
    // slow clips are held for a few seconds only: a breath in and out again
    const phase=n===16?k/n:.6*(1-Math.cos(2*Math.PI*k/n))/clip.T;
    body.play(clip,phase%1);
    if (kind==='hail') poser.apply({},[moment('high_hand',1,{side:'R'})]);
    body.settle();body.world(0,0,0,0,scale);body.writeFar(line,0);
    at.forEach((b,j)=>{
      for (let c=0;c<12;c++) {
        const v=Math.round(line[b*12+c]*2048);
        if (!(Math.abs(v)<8192)) throw Error('Crowd joint out of range');
        out.writeInt16LE(v,((first+k)*boneNames.length+j)*24+c*2);
      }
    });
  }
  return out;
}

// The recording was made on a chair of the sitter's own height. Benches in the
// street are for adults: a child sits up there and the feet hang.
const SEAT=.42;
function raiseSeat(poses,boneNames,{position,pair,share}) {
  const size=boneNames.length*24,hips=[];
  for (let i=0;i<pair.length;i++) {
    const a=pair[i]>>8,b=pair[i]&255;
    if (a!==boneNames.indexOf('Hips')) continue;
    const y=j=>[0,1,2,3].reduce((s,c)=>s+(c<3?position[i*3+c]:1)*poses.readInt16LE(24*size+j*24+(4+c)*2)/2048,0);
    hips.push(share[i]*y(a)+(1-share[i])*y(b));
  }
  const lift=SEAT-hips.sort((a,b)=>a-b)[Math.floor(hips.length*.05)];
  if (!(lift>.08)) return;
  for (let row=24;row<28;row++) for (let j=0;j<boneNames.length;j++) {
    const at=row*size+j*24+14;
    poses.writeInt16LE(poses.readInt16LE(at)+Math.round(lift*2048),at);
  }
}

// Things worn on the face are kept hidden until the actor wears them. They
// are laid over the surface of this head, seen from the front.
function faceThings(mesh,skins,eyes) {
  const p=mesh.position,front=(x,y)=>{
    let z=-9;
    for (let i=skins[1];i<skins[2];i+=3) {
      const a=mesh.index[i]*3,b=mesh.index[i+1]*3,c=mesh.index[i+2]*3;
      const d=(p[b+1]-p[c+1])*(p[a]-p[c])+(p[c]-p[b])*(p[a+1]-p[c+1]);
      if (Math.abs(d)<1e-12) continue;
      const u=((p[b+1]-p[c+1])*(x-p[c])+(p[c]-p[b])*(y-p[c+1]))/d,v=((p[c+1]-p[a+1])*(x-p[c])+(p[a]-p[c])*(y-p[c+1]))/d;
      if (u>=-1e-6 && v>=-1e-6 && u+v<=1+1e-6) z=Math.max(z,u*p[a+2]+v*p[b+2]+(1-u-v)*p[c+2]);
    }
    return z;
  };
  const points=[],index=[],{x:gap,y:line,mid}=eyes,add=(x,y,z,colour,kind)=>points.push({p:[x,y,z],colour,kind})-1;
  // mask: from under the eyes to below the chin
  const W=8,H=6,tall=gap*2.35,first=points.length,z0=front(mid,line-gap*1.2);
  for (let j=0;j<=H;j++) for (let i=0;i<=W;i++) {
    const v=j/H,u=i/W*2-1,wide=gap*(1.62-.55*v*v),x=mid+u*wide,y=line-gap*.52-tall*v-gap*.12*(1-u*u)*(1-v)*-1;
    let z=front(x,y);
    if (z<z0-.09) z=z0-.085*Math.abs(u)**1.6-.02*v;
    add(x,y,z+.009+.006*(1-u*u)*Math.sin(Math.PI*v),[.80,.81,.82],MASK);
  }
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) { const a=first+j*(W+1)+i,b=a+W+1;index.push(a,b,a+1,a+1,b,b+1); }
  // glasses: two rims, the bridge and the sides
  const z=Math.max(front(mid-gap,line),front(mid+gap,line),front(mid,line)-.004)+.008,dark=[.03,.028,.027];
  const bar=(a,b,t)=>{ // a flat bar that shows from the front and from the side
    for (const s of [[0,t,0],[t*.7,0,t*.7]]) {
      const q=[a,b].flatMap(e=>[-1,1].map(k=>add(...e.map((c,i)=>c+k*s[i]),dark,GLASSES)));
      index.push(q[0],q[1],q[2],q[2],q[1],q[3]);
    }
  };
  for (const side of [-1,1]) {
    const ring=Array.from({length:12},(_,k)=>{ const a=k/12*2*Math.PI,c=Math.cos(a),s=Math.sin(a);return [mid+side*gap*1.02+Math.sign(c)*Math.abs(c)**.7*gap*.70,line-.003+Math.sign(s)*Math.abs(s)**.7*gap*.52,z-.004*Math.abs(c)]; });
    ring.forEach((a,k)=>bar(a,ring[(k+1)%12],.0013));
    bar([mid+side*gap*.34,line,z],[mid,line+.002,z+.002],.0012);
    bar([mid+side*gap*1.72,line+.003,z-.004],[mid+side*gap*1.98,line+.003,z-.10],.0014);
  }
  return {points,index};
}

// The browser's far shape has some 200 triangles for a head, enough for twenty
// pixels. Here the same shape comes closer, so the head is made anew: the full
// one painted first and then simplified where neither form nor colour changes.
const HEAD={skin:900,eyes:90,brows:170},SHELL=[20,14,.97,.34,.35];
function lighter({position,normal,colours},index,most) {
  const n=position.length/3,at=new Float32Array(n*6);
  for (let i=0;i<n*3;i++) { const v=Math.floor(i/3)*6+i%3;at[v]=normal[i];at[v+3]=Math.sqrt(colours[i]); }
  return index.length<=most*3?index:MeshoptSimplifier.simplifyWithAttributes(index,position,3,at,6,[.15,.15,.15,1.2,1.2,1.2],null,most*3,1)[0];
}
// Points of the same place and colour, met again by its surfaces, become one.
function weld(list) {
  const seen=new Map(),o={position:[],normal:[],colours:[]},index=[];
  for (const m of list) for (const v of m.index) {
    const key=[0,1,2].map(k=>Math.round(m.position[v*3+k]*1e5)).join();
    if (!seen.has(key)) {
      seen.set(key,seen.size);
      for (const k in o) o[k].push(...m[k].subarray(v*3,v*3+3));
    }
    index.push(seen.get(key));
  }
  return {position:Float32Array.from(o.position),normal:Float32Array.from(o.normal),colours:Float32Array.from(o.colours),index:Uint32Array.from(index)};
}
function fineHead({head,h},parts) {
  const by=(...names)=>weld(head.filter(m=>names.includes(m.name))),out=[];
  for (const [kind,m] of [['skin',by('skin','lips','waterline')],['eyes',by('eyes')],['brows',by('brows')]])
    if (m.index.length) out.push({...m,index:lighter(m,m.index,HEAD[kind]),kind:PAINT});
  if (h.kinds.hair) {
    const m=parts.shell(h.kinds.hair,...SHELL),bone=h.bones.find(b=>b.name==='Head'),ink=h.slots[h.kinds.hair.slot[0]].uHair;
    const q=new THREE.Quaternion(...bone.bindQ).invert(),origin=new THREE.Vector3(...bone.bindP),v=new THREE.Vector3(),n=m.position.length/3;
    const turn=(from,move)=>{ const o=new Float32Array(n*3);for (let i=0;i<n;i++) { v.fromArray(from,i*3);if (move) v.sub(origin);v.applyQuaternion(q).toArray(o,i*3); }return o; };
    out.push({position:turn(m.position,true),normal:turn(m.normal),colours:Float32Array.from({length:n*3},(_,i)=>ink[i%3]*.75),index:m.index,kind:HAIR});
  }
  return out;
}

// arch: an entry of models/citizens/manifest.json. Positions are metres in the
// bind pose. pair and share are the joints as in the original files: first*256
// + second, and how much of the first. The poses are a table of its own.
export async function fitPasser(arch,boneNames) {
  const {look,clips}=person(arch),{bank,parts,rigs}=await kit(),bodies=await rigs();
  // Fit once. The detailed head already has the exact body, clothing
  // and joint data that the street mesh needs.
  const fitted=await fitPerson(look,'crowd'),fine=fineHead(fitted,parts);
  const {rig,scale,mesh,spans}=await parts.far(fitted.h,look.sex);
  const n=mesh.position.length/3,size=scale*(look.scale||1),bones=bodies[rig].bones;
  const near=x=>x==='Body'?'Hips':x.startsWith('Toe.')?'Foot'+x.slice(3):x.startsWith('Skirt.')?'UpperLeg.'+x.at(-1):x;
  const joint=farNames(bank,bones.map(b=>b.name)).map(x=>boneNames.indexOf(near(x)));
  if (joint.includes(-1)) throw Error('Unknown crowd joint');
  const span=Object.fromEntries(spans.map(x=>[x[0],x])),pair=new Float32Array(n),share=new Float32Array(n);
  const colour=new Float32Array(n*3),normal=new Float32Array(n*3),classes=new Uint8Array(n);
  const head=boneNames.indexOf('Head'),fixed=new Set(['Neck','Head','Wrist.L','Wrist.R','Foot.L','Foot.R'].map(x=>boneNames.indexOf(x)));
  const index=Uint32Array.from(mesh.index.subarray(0,mesh.solid));
  const each=(kind,f)=>{ if (span[kind]) new Set(index.subarray(span[kind][1],span[kind][2])).forEach(f); };
  for (let i=0;i<n;i++) {
    const a=joint[mesh.joints[i*4]],b=joint[mesh.joints[i*4+1]];
    pair[i]=a*256+b;share[i]=a===b?1:mesh.joints[i*4+2]/255;
    const open=.55+.45*mesh.color[i*4+3]/255,l=Math.hypot(...mesh.normal.subarray(i*4,i*4+3))||1;
    for (let k=0;k<3;k++) { colour[i*3+k]=Math.min(1,(mesh.color[i*4+k]/255)**2*open);normal[i*3+k]=mesh.normal[i*4+k]/l; }
  }
  const first=i=>pair[i]>>8;
  each('skin',i=>{ classes[i]=fixed.has(first(i))?PAINT:SKIN; });
  each('hair',i=>{ classes[i]=HAIR; });
  each('cloth',i=>{ classes[i]=[PAINT,TOP,LEGS,PAINT][mesh.joints[i*4+3]]; });
  // what hangs on the body keeps its own colour, as the bags of the first crowd did
  each('prop',i=>{ if (!fixed.has(first(i))) { pair[i]=BACKPACK;share[i]=1; } });
  // the coarse head goes, up to the ring that bends with the neck
  const kept=[],stiff=v=>first(v)===head && share[v]>.99;
  for (let i=0;i<index.length;i+=3) {
    const t=index.subarray(i,i+3),kind=spans.find(x=>i>=x[1] && i<x[2])[0];
    if (kind==='marks' || kind==='hair' || kind==='skin' && t.every(stiff)) continue;
    kept.push(...t);
  }
  const all={position:[...mesh.position],normal:[...normal],colour:[...colour],pair:[...pair],share:[...share],classes:[...classes]};
  const seat=bones.find(b=>b.name==='Head'),turn=new THREE.Quaternion(...seat.bindQ),origin=new THREE.Vector3(...seat.bindP),v=new THREE.Vector3();
  let eyes;
  fine.forEach((m,part)=>{
    const start=all.pair.length,box=new THREE.Box3();
    for (let i=0;i<m.position.length/3;i++) {
      v.fromArray(m.position,i*3).divideScalar(scale).applyQuaternion(turn).add(origin);
      box.expandByPoint(v);
      all.position.push(...v.toArray());all.normal.push(...v.fromArray(m.normal,i*3).applyQuaternion(turn).normalize().toArray());
      all.colour.push(...m.colours.subarray(i*3,i*3+3));all.pair.push(head*257);all.share.push(1);all.classes.push(m.kind);
    }
    m.start=kept.length;
    for (const x of m.index) kept.push(x+start);
    m.end=kept.length;
    if (part===1) eyes={mid:(box.min.x+box.max.x)/2,x:(box.max.x-box.min.x)*.36,y:(box.min.y+box.max.y)/2};
  });
  // leave out the points nobody uses any more
  const use=[...new Set(kept)],place=new Map(use.map((v,i)=>[v,i])),pick=(a,w)=>use.flatMap(v=>a.slice(v*w,v*w+w)),final=Uint32Array.from(kept,v=>place.get(v));
  const position=Float32Array.from(pick(all.position,3)),things=faceThings({position,index:final},['skin',fine[0].start,fine[0].end],eyes),at=k=>bones.find(b=>b.name===k).bindP;
  const pairs=Float32Array.from(pick(all.pair,1)),shares=Float32Array.from(pick(all.share,1)),poses=table(bank,bodies[rig],size,clips,boneNames);
  raiseSeat(poses,boneNames,{position,pair:pairs,share:shares});
  return {look,position,normal:Float32Array.from(pick(all.normal,3)),colour:Float32Array.from(pick(all.colour,3)),
    pair:pairs,share:shares,index:final,classes:Uint8Array.from(pick(all.classes,1)),things,
    pivot:[at('Head')[0],at('Head')[2],at('Abdomen')[1]],
    poses};
}

// One record of the face table (KGF1), see KoopFaces.h.
export function passerFace(id,{classes,things:{points,index},pivot}) {
  const out=Buffer.alloc(56+28*points.length+4*index.length+classes.length+points.length);
  out.write(id,0,31);
  [classes.length,points.length,index.length].forEach((v,i)=>out.writeUInt32LE(v,32+4*i));
  pivot.forEach((v,i)=>out.writeFloatLE(v,44+4*i));
  let at=56;
  for (const {p,colour} of points) for (const v of [...p,...colour,1]) { out.writeFloatLE(v,at);at+=4; }
  for (const v of index) { out.writeUInt32LE(v,at);at+=4; }
  out.set(classes,at);
  points.forEach((x,i)=>{ out[at+classes.length+i]=x.kind; });
  return out;
}

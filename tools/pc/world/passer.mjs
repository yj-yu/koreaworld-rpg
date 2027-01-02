// The realistic people of the game (public/people) for the wider street.
// The browser draws a citizen further away as one small mesh with its colours
// in the points and two joints a point. That is what a crowd rig here holds
// too, so this file keeps the shape, moves the recorded walks onto the 20
// joints KGC1 knows, and lays them out in the same 48 rows as before.
//
// Simplified on purpose: one person stands for each kind of citizen, dyed by
// the actor's own colours. Toes and skirts follow the foot and the thigh.
// Facial motion is optional for both the shared and fitted rigs.
import * as THREE from 'three';
import { kit,fitPerson } from './person.mjs';
import { armRoom } from './arm-room.mjs';
import { tuckWaist } from './waist.mjs';
import { soleWeights } from './footwear.mjs';
import { bindPhones } from './handsets.mjs';
import { phoneFingers } from './crowd-grip.mjs';
import { joinGarmentEdges } from './garment-edges.mjs';
import { surfaces } from './person-format.mjs';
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
function table(bank,rig,scale,clips,boneNames,rest,alternatives) {
  const body=createBody(THREE,bank,{...rig,skirt:.08}),line=new Float32Array(27*12);
  const relax=armRoom(body,rest);
  const poser=createPoser(bank,{bones:body.bones,list:rig.bones,leg:rig.leg,bodyY:rig.bodyY});
  const at=boneNames.map(n=>bank.bones.indexOf(n)),count=alternatives?alternatives.length*16:rows;
  const out=Buffer.alloc(count*boneNames.length*24);
  if (at.includes(-1)) throw Error('Unknown crowd joint');
  const lines=alternatives?.map((name,i)=>[16*i,16,'walk',name])??LINES;
  for (const [first,n,kind,override] of lines) for (let k=0;k<n;k++) {
    const name=override??(kind==='phone'?'standScreen':kind==='sit'?'sit':clips[kind]??clips.idle),clip=bank.clips.get(name);
    // slow clips are held for a few seconds only: a breath in and out again
    const phase=n===16?k/n:.6*(1-Math.cos(2*Math.PI*k/n))/clip.T;
    body.play(clip,phase%1);
    if (kind==='idle') relax();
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

// citizen-avatar.js assigns glasses to the individual, not the archetype.
// Some source outfits already include frames. Only extract a complete
// prop span known to be a single rigid pair. Never move a hat, a bag or
// a mixed span into the optional face layer.
function eyewear(look,span,index,stiff,position,colour) {
  if (look.props?.length!==1 || !/^glasses-/.test(look.props[0].name) || !span) return;
  const triangles=index.subarray(span[1],span[2]);
  if (!triangles.length || triangles.length>11000 || !triangles.every(stiff)) return;
  const ids=[...new Set(triangles)];
  if (ids.length>1900) return;
  const local=new Map(ids.map((v,i)=>[v,i]));
  return {index:Array.from(triangles,i=>local.get(i)),points:ids.map(i=>({
    p:Array.from(position.subarray(i*3,i*3+3)),colour:Array.from(colour.subarray(i*3,i*3+3)),kind:GLASSES
  }))};
}

// Things worn on the face are kept hidden until the actor wears them. They
// are laid over the surface of this head, seen from the front.
function faceThings(mesh,skins,eyes,frames) {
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
  if (frames) {
    for (const i of frames.index) index.push(points.length+i);
    points.push(...frames.points);
    return {points,index};
  }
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
const HEAD={skin:960,eyes:100,brows:100},SHELL=[22,12,.97,.34,.35];
function lighter({position,normal,colours,origin},index,most) {
  if (index.length<=most*3) return index;
  // Protect the moving lid, mouth and cheek in addition to the painted
  // face. Less weight on colour leaves room for the nose and jaw profile.
  const n=position.length/3,at=new Float32Array(n*10);
  for (let i=0;i<n;i++) {
    const [moves,v]=origin[i],base=i*10;
    for (let j=0;j<3;j++) {
      at[base+j]=normal[i*3+j];
      at[base+j+3]=Math.sqrt(colours[i*3+j]);
      at[base+j+6]=moves.Blink?.[v*3+j]??0;
    }
    at[base+9]=moves.Joy?.[v*3+1]??0;
  }
  return MeshoptSimplifier.simplifyWithAttributes(index,position,3,at,10,
    [.1,.1,.1,.38,.38,.38,2,2,2,2],null,most*3,1)[0];
}
// Points of the same place and colour, met again by its surfaces, become one.
function weld(list) {
  const seen=new Map(),o={position:[],normal:[],colours:[]},index=[],source=[],finish=[],origin=[];
  for (const m of list) for (const v of m.index) {
    const key=[0,1,2].map(k=>Math.round(m.position[v*3+k]*1e5)).join();
    if (!seen.has(key)) {
      seen.set(key,seen.size);
      if (m.motion) source.push([m.motion,v]);
      finish.push(surfaces[m.name]);
      origin.push([m.moves,v]);
      for (const k in o) o[k].push(...m[k].subarray(v*3,v*3+3));
    }
    index.push(seen.get(key));
  }
  return {source,position:Float32Array.from(o.position),normal:Float32Array.from(o.normal),colours:Float32Array.from(o.colours),index:Uint32Array.from(index),finish,origin};
}
// parts.shell replaces the root and density channels by a constant to
// close holes between strands. Sample the source locks before that step.
// A soft 15 mm neighbourhood keeps the paint on the same side of the
// parting without transferring individual transparent points to the shell.
function hairShade(hair,shell) {
  const p=hair.position,c=hair.color,m=shell.position,out=new Float32Array(m.length/3).fill(1);
  if (!c || c.length!==p.length) return out;
  const reach=.015,cell=v=>Math.floor(v/reach),hash=(x,y,z)=>x+256*(y+256*z);
  const used=new Uint8Array(p.length/3),grid=new Map();
  for(const vertex of hair.index) {
    if (used[vertex]) continue;
    used[vertex]=1;
    const i=vertex*3,key=hash(cell(p[i]),cell(p[i+1]),cell(p[i+2]));
    if (!grid.has(key)) grid.set(key,[]);
    grid.get(key).push(i);
  }
  for(let i=0;i<m.length;i+=3) {
    const x=m[i],y=m[i+1],z=m[i+2],key=hash(cell(x),cell(y),cell(z));
    let weight=0,total=0;
    for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++) for(let d=-1;d<=1;d++) {
      const points=grid.get(key+hash(a,b,d));
      if (!points) continue;
      for(const j of points) {
        const r=((p[j]-x)**2+(p[j+1]-y)**2+(p[j+2]-z)**2)/(reach*reach);
        if (r>=1) continue;
        // The depth and root terms of person.mjs, without a second dye.
        const w=(1-r)**2;
        total+=w*(.35+.65*c[j+1])*(1.06+.08*c[j])/1.14;
        weight+=w;
      }
    }
    if(weight>0) out[i/3]=Math.min(1,Math.max(0,total/weight));
  }
  return out;
}

// A shell at the final polygon count cuts straight across the temples.
// Sample the same authored hair at a finer spacing first, keeping more
// rows for loose ends. The short clipped crown already fits the coarse
// rings. Use the original caps even when the mesh has several open hems.
function streetHair(parts,hair) {
  const base=parts.shell(hair,...SHELL);
  let bottom=Infinity,top=-Infinity;
  for (const i of hair.index) {
    const y=hair.position[i*3+1];
    bottom=Math.min(bottom,y);top=Math.max(top,y);
  }
  if (!(top-bottom>.11)) return base;
  // The same short-rung test as parts.shell, in actual strand order.
  const strips=parts.strips(hair),tapered=strips.filter(s=>s[1]<4).length>strips.length*.3;
  const columns=tapered?38:30,rows=tapered?15:17;
  const source=parts.shell(hair,columns,rows,1,.34,.26);
  const cap=new Set(base.index).size;
  let limit=base.index.length-3*(columns-SHELL[0]);
  for (let attempt=0;attempt<3 && limit>=180;attempt++) {
    const [index]=MeshoptSimplifier.simplifyWithAttributes(source.index,source.position,3,
      source.normal,3,[.025,.025,.025],null,limit,1);
    if (index.length<180) break;
    const [remap,n]=MeshoptSimplifier.compactMesh(index);
    if (index.length<=base.index.length && n<=cap) {
      const position=new Float32Array(n*3),normal=new Float32Array(n*3);
      for (let i=0;i<remap.length;i++) if (remap[i]<n) {
        position.set(source.position.subarray(i*3,i*3+3),remap[i]*3);
        normal.set(source.normal.subarray(i*3,i*3+3),remap[i]*3);
      }
      return {position,normal,index};
    }
    limit-=6*Math.max(1,n-cap);
  }
  return base;
}

function fineHead({head,h},parts) {
  const by=(...names)=>weld(head.filter(m=>names.includes(m.name))),out=[];
  for (const [kind,m] of [['skin',by('skin','lips','waterline')],['eyes',by('eyes')],['brows',by('brows')]])
    if (m.index.length) out.push({...m,index:lighter(m,m.index,HEAD[kind]),kind:PAINT});
  if (h.kinds.hair) {
    const m=streetHair(parts,h.kinds.hair),bone=h.bones.find(b=>b.name==='Head'),ink=h.slots[h.kinds.hair.slot[0]].uHair;
    const q=new THREE.Quaternion(...bone.bindQ).invert(),origin=new THREE.Vector3(...bone.bindP),v=new THREE.Vector3(),n=m.position.length/3;
    const turn=(from,move)=>{ const o=new Float32Array(n*3);for (let i=0;i<n;i++) { v.fromArray(from,i*3);if (move) v.sub(origin);v.applyQuaternion(q).toArray(o,i*3); }return o; };
    out.push({position:turn(m.position,true),normal:turn(m.normal),colours:Float32Array.from({length:n*3},(_,i)=>ink[i%3]*.75),
      index:m.index,kind:HAIR,shade:hairShade(h.kinds.hair,m)});
  }
  return out;
}

// A simplified cuff or collar can part from a turning hand or jaw. Retain
// an inset strip of original skin across the joint, including triangles
// that the full outfit hid. Both ends follow the existing skeleton.
function jointSkin({h,skin,from},bones,names,scale,all,out) {
  const m=h.kinds.skin,v=new THREE.Vector3(),n=v.clone();
  for (const [joint,arm] of [['Wrist.L','LowerArm.L'],['Wrist.R','LowerArm.R'],['Head','Neck']]) {
    const neck=joint==='Head';
    if (!neck && h.gloved) continue;
    const j=h.bones.findIndex(b=>b.name===joint),w=names.indexOf(joint),u=names.indexOf(arm);
    const target=bones.find(b=>b.name===joint);
    const origin=new THREE.Vector3(...h.bones[j].bindP),ref=new THREE.Vector3(...target.bindP);
    const rotation=new THREE.Quaternion(...target.bindQ).multiply(new THREE.Quaternion(...h.bones[j].bindQ).invert());
    const axis=origin.clone().sub(new THREE.Vector3(...h.bones.find(b=>b.name===arm).bindP));
    const length=axis.length(),ids=[],band=new Int32Array(from.length).fill(-1),original=new Map();
    axis.normalize();
    for (let i=0;i<from.length;i++) {
      v.fromArray(m.position,3*i).sub(origin).divideScalar(length);
      const t=v.dot(axis),r2=v.lengthSq()-t*t;
      if (neck ? t<=-1.42 || t>=.08 || r2>=.49 : t<=-.24 || t>=.16 || r2>=.04) continue;
      // UV seams are one surface on the vertex-coloured rig.
      if (!original.has(from[i])) original.set(from[i],i);
      band[i]=original.get(from[i]);
    }
    for (let i=0;i<skin.length;i+=3) {
      const a=band[skin[i]],b=band[skin[i+1]],c=band[skin[i+2]];
      if (a>=0 && b>=0 && c>=0) ids.push(a,b,c);
    }
    const tint=all.pair.findIndex(p=>p>>8===(neck?u:w))*3;
    if (tint<0 || !ids.length) continue;
    const [indices]=MeshoptSimplifier.simplify(Uint32Array.from(ids),m.position,3,(neck?80:40)*3,.5,['Sparse']);
    const link=new Map();
    for (const i of indices) {
      if (!link.has(i)) {
        link.set(i,all.pair.length);
        n.fromArray(m.normal,i*3).normalize();
        v.fromArray(m.position,i*3).sub(origin);
        const t=v.dot(axis)/length;
        // Estimated overlap, tapered into the sleeve and the collar.
        const inset=neck ? .034+.19*Math.max(0,-t-.74) : .014+.29*Math.max(0,t-.04,-t-.05);
        v.addScaledVector(n,-inset*length).applyQuaternion(rotation).divideScalar(scale).add(ref);
        all.position.push(...v.toArray());
        all.normal.push(...n.applyQuaternion(rotation).toArray());
        all.colour.push(...all.colour.slice(tint,tint+3));
        all.classes.push(PAINT);
        all.finish.push(surfaces.skin);all.shade.push(all.shade[tint/3]);
        all.pair.push(w*256+u);
        let blend=Math.max(0,Math.min(1,.5+t/.18));
        if (neck) {
          blend=0;
          for (let k=i*4;k<i*4+4;k++) if (m.joints[k]===j) blend+=m.weights[k]/255;
        }
        all.share.push(blend);
      }
      out.push(link.get(i));
    }
  }
}

// arch: an entry of models/citizens/manifest.json. Positions are metres in the
// bind pose. pair and share are the joints as in the original files: first*256
// + second, and how much of the first. The poses are a table of its own.
export async function fitPasser(arch,boneNames,social=false) {
  const {look,clips}=person(arch),{bank,parts,street,rigs}=await kit(),bodies=await rigs();
  // Fit once. The detailed head already has the exact body, clothing
  // and joint data that the street mesh needs.
  const fitted=await fitPerson(look,'crowd',social),fine=fineHead(fitted,parts);
  const {rig,scale,mesh,spans}=await street(fitted.h,look.sex);
  const n=mesh.position.length/3,size=scale*(look.scale||1),bones=bodies[rig].bones;
  const near=x=>x==='Body'?'Hips':x.startsWith('Toe.')?'Foot'+x.slice(3):x.startsWith('Skirt.')?'UpperLeg.'+x.at(-1):x;
  const joint=farNames(bank,bones.map(b=>b.name)).map(x=>boneNames.indexOf(near(x)));
  if (joint.includes(-1)) throw Error('Unknown crowd joint');
  const span=Object.fromEntries(spans.map(x=>[x[0],x])),pair=new Float32Array(n),share=new Float32Array(n);
  const colour=new Float32Array(n*3),normal=new Float32Array(n*3),classes=new Uint8Array(n);
  // Dye ownership and surface are separate. A painted lip or an undyed
  // shoe retains its own finish without changing the actor's colour.
  const finish=new Uint8Array(n),shade=new Float32Array(n);
  const head=boneNames.indexOf('Head'),fixed=new Set(['Neck','Head','Wrist.L','Wrist.R','Foot.L','Foot.R'].map(x=>boneNames.indexOf(x)));
  const index=Uint32Array.from(mesh.index.subarray(0,mesh.solid));
  const sole=soleWeights(boneNames,bones);
  const each=(kind,f)=>{ if (span[kind]) new Set(index.subarray(span[kind][1],span[kind][2])).forEach(f); };
  for (let i=0;i<n;i++) {
    const a=joint[mesh.joints[i*4]],b=joint[mesh.joints[i*4+1]];
    pair[i]=a*256+b;
    share[i]=a===b?1:sole(pair[i],mesh.position[i*3+1],mesh.joints[i*4+2]/255);
    const open=.55+.45*mesh.color[i*4+3]/255,l=Math.hypot(...mesh.normal.subarray(i*4,i*4+3))||1;
    shade[i]=open;
    for (let k=0;k<3;k++) { colour[i*3+k]=Math.min(1,(mesh.color[i*4+k]/255)**2*open);normal[i*3+k]=mesh.normal[i*4+k]/l; }
  }
  const first=i=>pair[i]>>8;
  each('skin',i=>{ classes[i]=fixed.has(first(i))?PAINT:SKIN; finish[i]=surfaces.skin; });
  each('hair',i=>{ classes[i]=HAIR; finish[i]=surfaces.hair; });
  each('cloth',i=>{ classes[i]=[PAINT,TOP,LEGS,PAINT][mesh.joints[i*4+3]]; finish[i]=surfaces.fabric; });
  // what hangs on the body keeps its own colour, as the bags of the first crowd did
  each('prop',i=>{ if (!fixed.has(first(i))) { pair[i]=BACKPACK;share[i]=1; } });
  // the coarse head goes, up to the ring that bends with the neck
  const kept=[],stiff=v=>first(v)===head && share[v]>.99;
  const frames=eyewear(look,span.prop,index,stiff,mesh.position,colour);
  for (let i=0;i<index.length;i+=3) {
    const t=index.subarray(i,i+3),kind=spans.find(x=>i>=x[1] && i<x[2])[0];
    if (kind==='marks' || kind==='hair' || kind==='skin' && t.every(stiff) || kind==='prop' && frames) continue;
    kept.push(...t);
  }
  const all={position:[...mesh.position],normal:[...normal],colour:[...colour],pair:[...pair],share:[...share],classes:[...classes],
    finish:[...finish],shade:[...shade]};
  const poses=table(bank,bodies[rig],size,clips,boneNames,fitted.rest);
  joinGarmentEdges(all,kept,bones,poses,boneNames.length*24);
  const seat=bones.find(b=>b.name==='Head'),turn=new THREE.Quaternion(...seat.bindQ),origin=new THREE.Vector3(...seat.bindP),v=new THREE.Vector3();
  jointSkin(fitted,bones,boneNames,scale,all,kept);
  const motion=[];
  let eyes;
  fine.forEach((m,part)=>{
    const start=all.pair.length,box=new THREE.Box3();
    m.offset=start;
    for (let i=0;i<m.position.length/3;i++) {
      v.fromArray(m.position,i*3).divideScalar(scale).applyQuaternion(turn).add(origin);
      box.expandByPoint(v);
      all.position.push(...v.toArray());all.normal.push(...v.fromArray(m.normal,i*3).applyQuaternion(turn).normalize().toArray());
      all.colour.push(...m.colours.subarray(i*3,i*3+3));all.pair.push(head*257);all.share.push(1);all.classes.push(m.kind);
      all.finish.push(m.kind===HAIR?surfaces.hair:m.finish[i]);all.shade.push(m.shade?.[i]??1);
    }
    m.start=kept.length;
    // The simplifier preserves vertex indices. Take only the surviving
    // points, using the exact bind rotation and scale of the neutral head.
    if (m.origin) for (const i of new Set(m.index)) {
      const [moves,j]=m.origin[i];
      const delta=name=>{
        if (!moves[name]) return [0,0,0];
        v.fromArray(moves[name],3*j).multiplyScalar(1000/scale).applyQuaternion(turn);
        return [-v.z,v.x,v.y]; // north, east, up in millimetres
      };
      const blink=delta('Blink'),joy=delta('Joy'),gaze=delta('Look')[1];
      if (gaze || Math.hypot(...blink,...joy)>.001)
        motion.push({vertex:start+i,kind:m.finish[i],blink,joy,gaze});
    }
    for (const x of m.index) kept.push(x+start);
    m.end=kept.length;
    if (part===1) eyes={mid:(box.min.x+box.max.x)/2,x:(box.max.x-box.min.x)*.36,y:(box.min.y+box.max.y)/2};
  });
  // leave out the points nobody uses any more
  const use=[...new Set(kept)],place=new Map(use.map((v,i)=>[v,i])),pick=(a,w)=>use.flatMap(v=>a.slice(v*w,v*w+w)),final=Uint32Array.from(kept,v=>place.get(v));
  const position=Float32Array.from(pick(all.position,3)),things=faceThings({position,index:final},['skin',fine[0].start,fine[0].end],eyes,frames),at=k=>bones.find(b=>b.name===k).bindP;
  const pairs=Float32Array.from(pick(all.pair,1)),shares=Float32Array.from(pick(all.share,1));
  for (const move of motion) move.vertex=place.get(move.vertex);
  const dyes=Uint8Array.from(pick(all.classes,1));
  tuckWaist({position,classes:dyes,pair:pairs,index:final});
  raiseSeat(poses,boneNames,{position,pair:pairs,share:shares});
  let grips;
  const phoneGrips=()=>grips??=bindPhones(bank,bones,boneNames);
  return {look,position,normal:Float32Array.from(pick(all.normal,3)),colour:Float32Array.from(pick(all.colour,3)),
    finish:Uint8Array.from(pick(all.finish,1)),shade:Float32Array.from(pick(all.shade,1)),
    pair:pairs,share:shares,index:final,classes:dyes,things,motion,
    pivot:[at('Head')[0],at('Head')[2],at('Abdomen')[1]],
    socialMotion:social?{bones,leg:bodies[rig].leg,bodyY:bodies[rig].bodyY,scale:size,height:arch.heightM,clips,rest:fitted.rest}:undefined,
    faceMotion:social?()=>headMovement(arch.id,fine,place,use.length+things.points.length,turn,scale):undefined,
    phoneGrips,
    gripMotion(){return phoneFingers(this,fitted.h,bodies[rig],scale,bank,phoneGrips());},
    poses,walkRows:names=>table(bank,bodies[rig],size,clips,boneNames,fitted.rest,names)};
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

// KGM1. Reuse the exact head-local displacements from the fitted mesh,
// following simplification back to the surviving source vertex. Keep the
// face in the regular draw call and the KGC1 and KGF1 files unchanged.
function headMovement(id,fine,place,total,turn,scale) {
  const channels=['LidHalf','Blink','Look','Joy','BrowUp','Jaw','Frown'];
  const rows=[];
  for (const m of fine) if (m.source) {
    for (const i of new Set(m.index)) rows.push([place.get(m.offset+i),...m.source[i]]);
  }
  if (!rows.length || rows.length>2048) throw Error('Unsupported street face');
  const first=rows[0][0],out=Buffer.alloc(44+rows.length*channels.length*12);
  out.write(id,0,31);
  out.writeUInt32LE(total,32);out.writeUInt32LE(first,36);out.writeUInt32LE(rows.length,40);
  const v=new THREE.Vector3();
  for (const [i,motion,original] of rows) {
    for (const [j,target] of (motion.position??[]).entries()) {
      const k=channels.indexOf(target.name);
      if (k<0) continue;
      let at=44+12*((i-first)*channels.length+k);
      for (const [attr,size] of [[target,100/scale],[motion.normal[j],1]]) {
        v.fromBufferAttribute(attr,original).applyQuaternion(turn).multiplyScalar(size);
        for (const c of [-v.z,v.x,v.y]) {
          if (!(Math.abs(c)<=4)) throw Error('Invalid face displacement');
          out.writeInt16LE(Math.round(c*4096),at);at+=2;
        }
      }
    }
  }
  return out;
}

// 에그옐로우. 기존 청크의 실측 외벽에만 프레임을 덧댄다. 충돌, 상점과 옥상은 그대로 쓴다.
// OSM way 475187413 (OpenStreetMap contributors, ODbL 1.0): 15층, 72m.
// 기여 사진에서 본 입면과 상단 프레임을 반영. 게임 내 지붕 높이 60m, 패널 색과 치수는 추정.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';
const raw = readFileSync('public/chunks/c_-5_18.bin');
const chunk = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const { lat, lon, building } = JSON.parse(readFileSync('contributions/places/seoul-snu-eggyellow.json'));
const o = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const ox = (lon-o.lon)*o.kx, oz = (o.lat-lat)*o.kz;
const [target, extra] = chunk.buildings.filter(b => b.pts.length === 18 && b.pts.every((v,i) => Math.abs(v-(i%2?oz:ox))<32));
const hlod = readFileSync('public/chunks/hlod.bin');
const blocks = decodeHLOD(new Uint8Array(hlod).buffer);
const [far, duplicate] = blocks.filter(b=>Math.hypot(b.cx-ox,b.cz-oz)<1);
const encode = () => Buffer.from(encodeChunk(chunk.tx,chunk.tz,chunk.buildings,chunk.roads));
const pack = () => Buffer.from(encodeHLOD(blocks));
if (extra || duplicate || ![target,far].every(b=>b && [718,600].includes(Math.round(b.h*10))) ||
    !raw.equals(encode()) || !hlod.equals(pack())) throw Error('Egg Yellow source geometry changed');
far.h = target.h = 60;
target.hEst = 1;
[far.r,far.g,far.b] = [1,3,5].map(i=>Math.round(parseInt(building.wall.slice(i,i+2),16)*.86));
const p = target.pts, doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
const ivory = building.wall, graphite = building.accent, trim = '#bcb39f';
const buckets = [[], []];
if (p[16]-p[14]<24 || p[17]-p[15]<35 || p[14]-p[12]<18) throw Error('Egg Yellow street front changed');
for (let i=0; i<p.length; i+=2) {
  const j = (i+2)%p.length, x = p[i]-ox, z = p[i+1]-oz;
  const dx = p[j]-p[i], dz = p[j+1]-p[i+1], w = Math.hypot(dx,dz);

  // The long northeast wall follows the bend in Nambusunhwan-ro. Estimate
  // the visible bays from the contributed street photo, normalized to the
  // existing 60 m envelope. No measured heights or shop entrances inferred.
  const u=dx/w, v=dz/w;
  const front=w>40 && v>.75 && u>.5, side=w>18 && u>.95 && Math.abs(v)<.12;
  // Extend the cladding to the adjacent offset plane at exposed corners.
  const joinAt=(a,b)=>{
    const ex=p[b]-p[a], ez=p[b+1]-p[a+1];
    return (u*ez-v*ex)/(Math.hypot(ex,ez)+u*ex+v*ez);
  };
  const left=joinAt((i+p.length-2)%p.length,i), right=joinAt(j,(j+2)%p.length);
  const point = (a,y,d) => {
    if(a===0) a+=left*d;
    if(a===w) a+=right*d;
    return [x+u*a+v*d,y,z+v*a-u*d];
  };
  const rect = (l,r,b,t,d,hex,lit=0,top) => {
    const corners=[point(l,b,d),point(l,t,d),point(r,t,d),point(r,b,d)];
    buckets[lit].push([corners,[v,0,-u],new Color(hex).toArray(),top && new Color(top).toArray()]);
  };
  const sill = (l,r,y,depth,up) => {
    const q=[point(l,y,.17),point(l,y,depth),point(r,y,depth),point(r,y,.17)];
    if(up) q.reverse();
    buckets[0].push([q,[0,up?1:-1,0],new Color(up?'#b2a995':'#564e43').toArray()]);
  };
  // Keep the first 4.1 m open for the existing street shops.
  rect(0,w,4.1,60,.13,ivory);
  const spacing=front || side ? .78 : w<6 ? 4.8 : 1.4;
  for(let y=7.1;y<59.8;y+=spacing) {
    if((y>21.5 && y<27.6)||(y>30.9 && y<34)||(y>54.8 && y<59.4)) continue;
    rect(0,w,y,y+.035,.155,trim);
  }
  const cols=Math.ceil(w/3.6);
  for(let k=1;k<cols;k++) rect(k*w/cols,k*w/cols+.035,6.65,59.9,.16,trim);
  // Baked tint at the glass edges. All panes still share a single material.
  function ribbon(l,r,y,h,n,base='#29475e',sky='#567e99') {
    rect(l,r,y,y+h,.18,'#172c40');
    for(let k=0;k<n;k++) {
      const g=l+(r-l)*k/n;
      rect(g+.047,g+(r-l)/n-.047,y+.07,y+h-.09,.21,base,0,front || side ? (k%5===2 ? '#46677f' : sky) : null);
    }
    rect(l,r,y-.115,y,.24,'#998d79');
  }
  rect(0,w,4.1,6.65,.17,'#282e33');
  rect(0,w,4.14,4.5,.45,'#686c6a');
  rect(0,w,4.17,4.26,.47,'#ffdfac',1);
  sill(0,w,4.14,.45,false);
  sill(0,w,4.5,.45,true);
  if(front){
    // From the left of the photograph. Slots cross in offset groups, with
    // a few larger paired louvres in the otherwise solid cinema wall.
    const slots=[
      [25,31,50,56,80], [7,23,34,49,59,75,84,98], [10,21,37,46,62,73,86,96],
      [13,19,40,44,64,71,89], [17,42,67,91], [15,39,45,65,69,93], [13,36,48,62,72,88,97],
    ];
    for(const [row,centres] of slots.entries()) for(const a of centres) {
      const c=w*(1-a/100), y=52.12-row*2.97;
      rect(c-.29,c+.29,y,y+2.52,.19,'#867d6c');
      rect(c-.20,c+.20,y+.08,y+2.47,.22,'#526b79',0,'#91acb6');
    }
    for(const [a,y] of [[.165,46.9],[.735,40.25],[.87,40.9]]) {
      const c=w*(1-a);
      for(const x of [c-.67,c+.13]) rect(x,x+.54,y,y+2.54,.205,'#4b423b');
    }
    for(const a of [.16,.84]) for(const y of [9.8,14.75,18.35]) {
      rect(w*(a-.09),w*(a+.09),y,y+.6,.19,'#64717a',0,'#8b948e');
      for(let k=-2;k<=2;k++) rect(w*(a+k*.03),w*(a+k*.03)+.075,y,y+.6,.21,'#655f52');
    }
    rect(.29*w,.71*w,8.61,19.05,.17,'#9e917e');
    ribbon(.30*w,.70*w,8.85,9.85,15,'#16314a','#49789f');
    for(const y of [11.15,13.6,16.08]) rect(.30*w,.70*w,y,y+.09,.245,graphite);
    rect(.29*w,.71*w,8.56,8.81,.32,'#887b6e');
    sill(.29*w,.71*w,8.56,.32,false);
    sill(.29*w,.71*w,8.81,.32,true);
    // Glazed gallery above the shops. Keep the diagonal frames off the doors.
    for(let k=0;k<8;k++) {
      const a=w*k/8, step=w/16;
      rect(a+.13,a+2*step-.13,4.56,6.51,.20,'#162431',0,'#465451');
      rect(a,a+.17,4.52,6.65,.25,'#9c9183');
      for(const g of [a,a+step]) for(const sign of [-1,1]){
        const pt=(s,t)=>point(s,5.53+t*sign,.24);
        const corners=[pt(g,-.95),pt(g+.13,-.95),pt(g+step,.95),pt(g+step-.13,.95)];
        if(sign>0) corners.reverse();
        buckets[0].push([corners,[v,0,-u],new Color('#1f2426').toArray()]);
      }
      rect(a+.43,a+step-.14,6.3,6.37,.23,'#f6d6a0',1);
    }
    for(const [y,start,count] of [[23.97,2,5],[23.97,17,8],[27.13,9,6],[27.13,23,3]]) {
      const step=w*.9/Math.ceil(.9*w/1.35);
      for(let k=start;k<start+count;k++) rect(k*step+.18,(k+1)*step-.22,y,y+.075,.225,'#f5d6a6',1);
    }
  } else if(side) {
    // The short north return has solid stone below the wraparound glazing.
    for(let k=0;k<6;k++) for(const a of k%2?[.28,.62]:[.19,.54]) {
      const c=w*(a+.04*k), y=35+k*3.13;
      rect(c-.22,c+.22,y,y+2.55,.19,'#657985');
    }
    rect(.072*w,.16*w,34.15,54.5,.21,'#554a3f');
    for(let y=34.5;y<54;y+=1.35) rect(.072*w,.16*w,y,y+.17,.23,trim);
  } else if(w>12){
    // Retain the simplified treatment on unobserved elevations.
    ribbon(.3*w,.7*w,8.85,9.85,Math.ceil(w/5));
    for(const y of [12,15.3]) rect(.3*w,.7*w,y,y+.16,.24,graphite);
    for(let k=0;k<5;k++) for(const sign of k===2?[1]:[-1,1]) {
      const c=w*(.5+sign*(k-2)*.15), y=35+k*4.1;
      rect(c-.25,c+.25,y,y+2.35,.22,graphite);
    }
  }
  if(w>12){
    const end=front?w*.90:w, n=Math.ceil(end/(front || side ? 1.35 : 3.4));
    ribbon(0,end,21.58,2.94,n,'#314b67','#7198b1');
    ribbon(0,end,24.6,3,n,'#1e3959','#5386a3');
    rect(0,end,22.34,22.41,.235,graphite);
    rect(0,end,25.78,25.85,.235,graphite);
    ribbon(0,front?w*.92:w,30.95,1.1,n,'#394f5e','#627f91');
    rect(0,front?w*.92:w,32.05,34,.23,'#132136');
  }
  ribbon(0,w,54.8,4.55,Math.max(1,Math.ceil(w/(front || side ? 1.25 : 3.6))),'#132e4c','#6e96ae');
  rect(0,w,56.7,56.82,.235,graphite);
  rect(0,w,59.7,60.1,.23,'#c5baa1');
  if(front) {
    const frame='#a8977d';
    for(let k=0;k<=10;k++){
      const a=w*(.025+.88*k/10);
      rect(a-.16,a+.16,60,63.7,.03,frame);
    }
    for(const y of [60.1,63.32]) rect(w*.02,w*.91,y,y+.43,.05,frame);
    // Lowercase gold rooftop lettering built from strokes on the frame.
    const stroke=(a,b,c,d)=>{
      const thickness=a<3.35 ? .14 : .10, L=Math.hypot(c-a,d-b),dx=(b-d)*thickness/L,dy=(c-a)*thickness/L;
      const glyph=(s,t)=>point(w*.435+(5.50-s)*1.46,61.19+t*1.2,.36);
      buckets[1].push([[glyph(a+dx,b+dy),glyph(a-dx,b-dy),glyph(c-dx,d-dy),glyph(c+dx,d+dy)],[v,0,-u],new Color('#e2aa45').toArray()]);
    };
    for(const [k,c] of [...'egg yellow'].entries()){
      const a=k*1.12;
      if('ego'.includes(c)){
        const end=c==='e'?14:16;
        for(let j=0;j<end;j++){
          const P=q=>[a+.51+.46*Math.cos(q*Math.PI/8),.6+.57*Math.sin(q*Math.PI/8)];
          stroke(...P(j),...P(j+1));
        }
        if(c==='e')stroke(a+.06,.6,a+.98,.6);
        if(c==='g'){stroke(a+.97,1.2,a+.97,-.39);stroke(a+.97,-.39,a+.74,-.56);stroke(a+.74,-.56,a+.19,-.56);}
      }
      if(c==='l')stroke(a+.55,0,a+.55,1.83);
      if(c==='y'){stroke(a+.1,1.2,a+.53,.06);stroke(a+.97,1.2,a+.3,-.59);}
      if(c==='w')for(let j=0;j<4;j++)stroke(a+.27*j,j%2?0:1.15,a+.27*(j+1),j%2?1.15:0);
    }
  }
}
for(const [lit,faces] of buckets.entries()) {
  const pos=[],norm=[],color=[],idx=[];
  for(const [pts,n,c,top] of faces) {
    const k=pos.length/3;
    for(const [i,q] of pts.entries()){pos.push(...q);norm.push(...n);color.push(...(top && (i===1 || i===2) ? top : c))}
    idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  const attr=(array,type='VEC3')=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const mat=doc.createMaterial().setRoughnessFactor(.48).setMetallicFactor(.14);
  if(lit) mat.setEmissiveFactor([.61,.34,.08]);
  const prim=doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(idx),'SCALAR'));
  for(const [k,a] of Object.entries({POSITION:pos,NORMAL:norm,COLOR_0:color}))prim.setAttribute(k,attr(new Float32Array(a)));
  scene.addChild(doc.createNode(lit?'Egg_window_glow':'Egg_panel').setMesh(doc.createMesh().addPrimitive(prim)));
}
const tmp=mkdtempSync(join(tmpdir(),'egg-yellow-'));
try {
  const file=join(tmp,'raw.glb');
  await new NodeIO().write(file,doc);
  execFileSync('node_modules/.bin/gltf-transform',['meshopt',file,'public/models/heroes/egg-yellow.glb','--level','medium']);
} finally { rmSync(tmp,{recursive:true,force:true}); }
// ARCH covers other buildings in this tile. Refresh the source fingerprint only.
const archFile='public/data/arch-inst/-5_18.bin', mapFile='public/data/arch-map/index.json';
const arch=readFileSync(archFile), index=readFileSync(mapFile,'utf8');
const id=chunk.buildings.indexOf(target), sha=b=>createHash('sha256').update(b).digest('hex');
const old=arch.toString('hex',16,48), next=sha(encode());
if (old!==JSON.parse(index).chunks['c_-5_18.bin'].chunkSha256) throw Error('ARCH map mismatch');
for (let i=48; i<arch.length; i+=28) if(arch.readUInt16LE(i+26)===id) throw Error('Rebake ARCH first');
arch.write(next,16,32,'hex');
writeFileSync(archFile,arch);
writeFileSync(mapFile,index.replace(old,next));
writeFileSync('public/chunks/c_-5_18.bin',encode());
writeFileSync('public/chunks/hlod.bin',pack());

// Bank of Korea, Namdaemun-ro 39. Keep the museum and all source footprints.
// The game already has the 12 m base. Model the white tower above its
// wider east end, a narrow screen at the entrance, and the new annex in the
// west court. All positions in metres. Rebuild with Noto Sans CJK KR Bold:
// node scripts/gen-bok-head-office.mjs --write
// See docs/ASSETS.md for the reference dates, dimensions and approximations.
import assert from 'node:assert/strict';
import { readFileSync as read, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { Color } from 'three';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { bokCanopy } from './lib/bok-canopy.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { officeSheet, pane, fin, badge, letters, hall, door, slats, spill, plain, line, graze } from './bok-office-light.mjs';

const {cos,sin,PI,round,hypot,min,max,abs}=Math;
const id='bok-head-office', name='한국은행 본관', glb='models/heroes/'+id+'.glb';
const X=152, Z=443, T=.646, A=11.72, H=70.35;
const origin=JSON.parse(read('public/chunks/manifest.json')).origin;
const dem=decodeTerrainTile(read('public/chunks/height_0_0.bin'));
const Y=sampleTri(dem.heights,dem.n,dem.n,dem.x0,dem.z0,dem.cell,X,Z,dem.cover);
const {buildings}=decodeChunk(read('public/chunks/c_0_0.bin'));
const base=buildings[116];
assert.equal(base.h,12);
assert.deepEqual([...base.pts].map(v=>round(v*10)),[
  1274,4761,1262,4744,1264,4725,1166,4591,1144,4590,1135,4576,1197,4527,1193,4521,
  1302,4438,1309,4445,1354,4410,1324,4368,1353,4346,1346,4334,1647,4106,1665,4093,
  1676,4105,1707,4083,1725,4106,1765,4160,1907,4348,1876,4374,1885,4386,1765,4477,
  1564,4628,1557,4619,1521,4645,1490,4601,
],'recheck the office plinth before regenerating');

const doc=new Document(), buffer=doc.createBuffer(), scene=doc.createScene();
doc.getRoot().setDefaultScene(scene);
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const sheet=async n=>doc.createTexture(n?'Occupancy':'Limestone')
  .setMimeType('image/png').setImage(await officeSheet(n));
const clay=await sheet(false), light=await sheet(true);
function batch(key,r,m,glow,shadow) {
  const mat=doc.createMaterial(key).setRoughnessFactor(r).setMetallicFactor(m)
    .setBaseColorTexture(clay).setEmissiveTexture(light).setEmissiveFactor([glow,glow,glow]);
  if(shadow)mat.setExtras({receiveShadow:true});
  return {key,mat,xyz:[],norm:[],inks:[],uv:[],idx:[],seen:new Map()};
}
const stone=batch('Fluted stone',.77,.035,.30,true);
const glass=batch('Recessed office glazing',.34,.125,.77,false);
const scale=402, middle=32;
const ash=0xd5cfc3, silver=0xacaea9, ivory=0xe3ddd3, lintel=0xada99e, reveal=0x8a8a86;
const black=0x293139, bronze=0x897558, steel=0x738089, pale=0xbbc0bf, white=0xffffff;
const coll=[],plat=[],far=[],walls=[];
function box(x,z,w,d,y,h,angle,tint,tag) {
  far.push(['b',x,y,z,w,h,d,angle,tint]);
  walls.push(tag);
}
const ink=new Color();
function vertex(batch,p,n,c,u,v) {
  const xyz=p.map((s,i)=>round(scale*(s-(i===1?middle:0))));
  assert.ok(xyz.every(x=>abs(x)<32767));
  const norm=n.map(x=>round(127*x));
  const rgb=ink.setHex(c).toArray().map(x=>round(255*x));
  const tex=[round(65535*u/512),round(65535*v/512)];
  const k=xyz.concat(norm,rgb,tex).join(',');
  let index=batch.seen.get(k);
  if(index!==undefined)return index;
  batch.seen.set(k,index=batch.xyz.length/3);
  batch.xyz.push(...xyz);batch.norm.push(...norm);batch.inks.push(...rgb);batch.uv.push(...tex);
  return index;
}
// All four walls use the same right handed frame. Keep jambs in the
// geometry. At a glancing angle a mullion must occlude the glass behind it.
function wall(x,z,a) {
  const c=cos(a), s=sin(a);
  const xy=(u,d)=>[x+c*u+s*d,z-s*u+c*d];
  const world=([u,y,d])=>[x+c*u+s*d,y,z-s*u+c*d];
  function face(quad,color,tile=plain,batch=stone) {
    const q=quad.map(world), [p,r,t]=q;
    const U=r.map((v,i)=>v-p[i]), V=t.map((v,i)=>v-p[i]);
    const n=U.map((_,i)=>U[(i+1)%3]*V[(i+2)%3]-U[(i+2)%3]*V[(i+1)%3]);
    const len=hypot(...n);assert.ok(len>.00001);
    const N=n.map(v=>v/len);
    const [l,b,w,h]=tile, left=l+1,right=l+w-1,up=b+1,down=b+h-1;
    const [i,j,k,m]=q.map((p,i)=>vertex(batch,p,N,Array.isArray(color)?color[i]:color,
      i===0||i===3?left:right,i<2?down:up));
    batch.idx.push(i,j,k,k,m,i);
  }
  function panel(l,r,b,t,d,color,tile,batch){
    face([[l,b,d],[r,b,d],[r,t,d],[l,t,d]],color,tile,batch);
  }
  function cap(l,r,y,d,f,color,tile){
    face([[l,y,f],[r,y,f],[r,y,d],[l,y,d]],color,tile);
  }
  function ends(l,r,b,t,d,f,col) {
    face([[l,b,d],[l,b,f],[l,t,f],[l,t,d]],col);
    face([[r,b,f],[r,b,d],[r,t,d],[r,t,f]],col);
  }
  function trim(l,r,b,t,d,f,col,side=reveal,tile=plain) {
    panel(l,r,b,t,f,col,tile);
    ends(l,r,b,t,d,f,side);
    cap(l,r,t,d,f,col);
    cap(l,r,b,f,d,side);
  }
  function rib(cx,r,b,t,d,p,col,tile=plain) {
    const points=[[-1,0],[-1,.55],[-.7,.9],[0,1],[.7,.9],[1,.55],[1,0]];
    for(let j=0;j<points.length-1;j++){
      const [u,v]=points[j], [u2,v2]=points[j+1];
      const P=[cx+r*u,d+p*v], Q=[cx+r*u2,d+p*v2];
      face([[P[0],b,P[1]],[Q[0],b,Q[1]],[Q[0],t,Q[1]],[P[0],t,P[1]]],j===0||j===5?lintel:col,tile);
    }
  }
  const slab=(l,r,b,t)=>[xy(l,b),xy(r,b),xy(r,t),xy(l,t)];
  return {xy,slab,panel,trim,cap,ends,rib,face};
}
// The 28-point footprint has a 47 x 36 m eastern section and a narrower
// western shoulder. Leave a margin around the upper, rectangular floor plate.
const site=wall(0,0,T), [x0,z0]=site.xy(A,0);
const W=22.4,D=15.94, pitch=4.07, first=9.2, last=first+11*pitch, crown=66.15;
const main=wall(x0,z0,T);
function elevation(i) {
  const w=i%2?D:W, d=i%2?W:D, bays=i%2?7:11;
  const side=wall(x0,z0,T+i*PI/2), {panel,trim,cap,ends,rib}=side;
  const hw=1.61*bays;
  // Angled pale returns at the two tall piers frame the eleven deep
  // recesses. The half bays beside each pier are deliberately retained.
  panel(-w,w,11.56,H,d-.51,black);
  for(const j of [-1,1]){
    const u=j*(hw+.82), l=j<0?-w:u, r=j<0?u:w;
    panel(l,r,11.56,crown,d,ash);
    ends(l,r,11.56,crown,d-.52,d,lintel);
    panel(l,r,crown,H-.31,d,ash);
    const seam=j*(w-.68);
    panel(seam-.03,seam+.03,11.56,crown,d+.014,lintel);
    for(let a=1;a<16;a++){
      const y=first+3.75*a;
      panel(l,r,y,y+.034,d+.009,lintel);
    }
  }
  for(let j=0;j<11;j++){
    const y=first+pitch*j;
    if(j>0){
      const b=y-.76,t=y+.76;
      trim(-hw-.85,hw+.85,b,t,d-.53,d-.05,ash,lintel);
      panel(-hw-.85,hw+.85,t-.053,t,d-.041,reveal);
    }
    for(let k=0;k<=bays;k++){
      const u=(k*2-bays)*1.61;
      panel(u-.5,u+.5,y+.75,y+pitch-.75,d-.05,(k+j)%4?ash:ivory);
      if(i!==2)ends(u-.5,u+.5,y+.75,y+pitch-.75,d-.52,d-.05,lintel);
      if(k===bays)continue;
      const tile=pane((i*7+k*11+j*13+Math.floor(k/3))%20);
      panel(u+.47,u+2.75,y+.7,y+pitch-.7,d-(i===2?.065:.49),white,tile,glass);
      if(i===0||i===3)cap(u+.49,u+2.73,y+.771,d-.54,d+.01,silver);
    }
  }
  trim(-hw-1.3,hw+1.3,last-.76,last+.36,d-.53,d+.2,ash,lintel);
  for(let j=0;j<=bays;j++){
    const u=(2*j-bays)*1.61;
    rib(u,.58,last+.36,crown-.53,d-.49,.78,ivory,spill);
    trim(u-.652,u+.652,last+.36,last+.63,d-.49,d+.24,ash);
    trim(u-.635,u+.635,crown-.75,crown-.53,d-.49,d+.29,ivory);
    if(j<bays)for(let k=0;k<3;k++){
      const y=last+.36+(crown-.89-last)*k/3;
      panel(u+.52,u+2.7,y,y+(crown-.9-last)/3,d-.48,white,fin((j*7+i*5+2)%24),glass);
    }
  }
  trim(-hw-1.27,hw+1.27,crown-.53,H-.25,d-.52,d+.29,ash,lintel,graze);
  trim(-w,w,H-.31,H,d-.54,d+.025,silver,lintel);
  trim(-hw-1.43,hw+1.43,crown-.6,crown-.46,d+.28,d+.43,ivory,lintel);
  if(!i)panel(-hw+.34,-hw+14.85,crown-.39,H-.45,d+.31,white,badge,glass);
  // Divider stones and anchor sockets below the top entablature.
  for(let j=0;j<=bays;j++){
    const u=(2*j-bays)*1.61;
    trim(u-.48,u+.48,last-1.0,last-.72,d-.18,d+.19,lintel);
  }
}
for(let i=0;i<4;i++)elevation(i);
coll.push({pts:main.slab(-W,W,-D,D),h:H});
// Far silhouettes use both the 10 m city DEM and the 100 m overview.
// Slab undersides sit below the lower surface. Split the blank limestone
// crest from the illuminated office floors to preserve the photo profile.
box(x0,z0,W*2,D*2,-1.35,crown+1.35,T,0xc8c7bf,1);
box(x0,z0,W*2+.09,D*2+.24,crown-.05,H-crown+.05,T,ash,0);
// Keep these plates inside their respective outlines so the near
// pedestrian geometry is the only reference for steps and collision.
box(x0,z0,W*2-.58,D*2-.58,H-.04,.08,T,steel,0);
box(x0,z0,.88*W,.88*D,H-.06,.65,T,pale,0);
// The long low shoulder in parcel 116 has no city HLOD of its own.
// Recess its roof and all four walls within the game footprint.
box(...site.xy(-24,0),27.8,22.5,-1.5,12.8,T,lintel,0);
// A recessed band is visible above the museum. Match the eleven front
// bays at the far swap with the same pier spacing as the close model.
box(...main.xy(0,D+.045),36.4,.118,last+.32,crown-last-.70,T,0x677583,4);
for(let k=0;k<=11;k++)box(...main.xy((2*k-11)*1.61,D+.151),1.13,.15,last+.3,crown-last-.72,T,ivory,0);


// The original podium carries the side and rear entrances, parcels and
// tenant records. Only dress the 40 m front between vertices 22 and 24.
// Its door sits between the columns, not behind a new collision box.
{
  const d=18.61, {panel,trim,cap,ends,rib,slab}=main;
  const left=-19.85, right=19.97, width=17.71;
  panel(left,right,-.48,12.79,d,black);
  for(const j of [-1,1]) {
    const l=j<0?left:18.61,r=j<0?-18.61:right;
    trim(l,r,-.56,12.68,d-.15,d+.12,ash,lintel,spill);
    for(let k=1;k<13;k++) panel(l,r,k,k+.026,d+.125,lintel);
  }
  for(let i=0;i<11;i++){
    const u=-width+i*3.22, l=u+.46,r=u+2.76;
    const central=i>=4&&i<=6;
    panel(l,r,.32,4.18,d+.038,white,central?door:hall,glass);
    panel(l,r,4.25,8.47,d+.039,white,fin(10+i%6),glass);
    panel(l,r,9.94,12.58,d+.04,white,pane((i+3)%20),glass);
    trim(l,r,4.13,4.35,d,d+.15,steel,black);
    trim(l,r,-.45,.47,d,d+.08,lintel,black);
    for(const end of [l+.11,r-.11]){
      trim(end-.048,end+.048,.47,8.44,d+.03,d+.119,bronze,black);
    }
    if(central){
      for(const sign of [-1,1]){
        const x=u+1.61+sign*.124;
        trim(x-.023,x+.023,1.44,2.34,d+.04,d+.177,bronze,black);
        panel(x-.009,x+.009,1.45,2.30,d+.18,ivory,line,glass);
      }
    }
  }
  for(let j=0;j<=11;j++){
    const u=-width+3.22*j;
    rib(u,.562,.32,8.51,d-.02,.662,ivory,spill);
    trim(u-.64,u+.64,-.44,.63,d-.026,d+.69,lintel);
    trim(u-.63,u+.63,.63,.79,d,d+.646,ash);
    trim(u-.66,u+.66,8.28,8.48,d-.08,d+.695,ash,lintel,graze);
    panel(u-.46,u+.46,9.74,12.72,d+.24,ash);
    ends(u-.46,u+.46,9.74,12.72,d+.02,d+.24,lintel);
    coll.push({pts:slab(u-.6,u+.6,d-.13,d+.70),h:8.5});
  }
  trim(left,right,8.46,9.97,d-.12,d+.73,ash,lintel,graze);
  trim(left,right,9.88,10.05,d+.17,d+.78,ivory,lintel);
  trim(left,right,12.51,12.88,d-.65,d+.28,ash,lintel);
  for(let j=0;j<11;j++){
    const u=-width+3.22*j;
    panel(u+.52,u+2.70,8.54,8.593,d+.75,white,line,glass);
  }
  cap(left,right,12.85,D-.8,d+.14,lintel);
  // Head of the recess. Downlights sit above the landing and their light
  // is painted into the floor and shafts. There is no extra light pass.
  trim(-4.97,4.97,4.39,4.63,d+.1,d+1.62,bronze,black);
  panel(-4.91,4.91,4.53,4.56,d+1.636,white,line,glass);
  for(let j=-3;j<=3;j++){
    const a=1.36*j;
    cap(a-.2,a+.2,4.378,d+1.37,d+1.18,white,line);
  }
  for(let i=0;i<3;i++){
    const w=4.81+.075*i, y=.47-.15*i, start=i?d+1.80+(i-1)*.43:d-.02, end=d+1.8+i*.43;
    panel(-w,w,-.22,y,end,ash);
    ends(-w,w,-.22,y,start,end,lintel);
    cap(-w,w,y,start,end,ivory,graze);
    panel(-w,w,y-.044,y-.026,end+.009,silver);
    for(let j=-4;j<=4;j++){
      cap(j*1.13-.009,j*1.13+.009,y+.009,start,end,lintel);
    }
    // Each tread is a level walking plane. Civilians use its absolute
    // elevation too, as the DEM slopes across the outer doorways.
    plat.push({pts:slab(-w,w,start-.005,end+.005),slope:[y,0,0]});
  }
}
// Flat mechanical roof set back below a continuous coping. No helipad,
// advertisement, clock or other unconfirmed silhouette.
function roof(cx,cz,angle,w,d,y,core) {
  const f=wall(cx,cz,angle);
  f.cap(-w,w,y-.57,-d,d,steel);
  for(let j=0;j<4;j++){
    const a=j%2?d:w, b=j%2?w:d;
    const side=wall(cx,cz,angle+j*PI/2);
    side.trim(-a,a,y-.61,y,b-.29,b+.04,ash,lintel);
    const inner=wall(cx,cz,angle+(j+2)*PI/2);
    inner.panel(-a,a,y-.61,y,-b+.29,reveal);
    side.panel(-a*.44,a*.44,y-.6,y+core,b*.44,silver,slats);
  }
  f.cap(-w*.44,w*.44,y+core,-d*.44,d*.44,pale);
  // Louvered equipment banks set in from the edge.
  for(const u of [-1,1]){
    const p=u*w*.68;
    f.cap(p-1.55,p+1.55,y-.48,-7.05,7.05,black);
    for(let j=-2;j<=2;j++){
      const a=j*2.6;
      f.trim(p-1.45,p+1.45,y-.58,y+.32,a-1,a+1,pale,steel);
      wall(cx,cz,angle+PI).panel(-p-1.45,-p+1.45,y-.58,y+.32,1-a,steel,slats);
      f.cap(p-1.21,p+1.21,y+.34,a-.77,a+.77,steel,slats);
    }
  }
}
roof(x0,z0,T,W,D,H,.59);

// Annex. The east face seen behind the old visitor centre has bright
// vertical fins, dark spandrels, and two levels of horizontal tie beams.
// The glass volume is deliberately recessed from the game map’s service
// drive. No part touches building 87 or the historic gatehouse (90).
// The east fin line stops 1.84 m short of the service road edge. Extend the
// northern part over the lower west shoulder of building 116 rather than
// stacking a detached tower in the southern forecourt. The existing roof
// is 11.86 m above the anchor height. Omit the walls inside that volume.
const annex={x:118-X,z:481.1-Z,w:16,d:30.7,h:65.16};
{
  const {x,z,w,d,h}=annex;
  coll.push([x-w-.24,x+w+.24,z-d-.24,z+d+.24,h]);
  box(x,z,w*2,d*2,-1.05,h+1.05,0,0x7d8d99,4);
  box(x,z,w*2-.65,d*2-.65,h-.04,.08,0,steel,0);
  box(x,z,.88*(w-.13),.88*(d-.13),h-.06,.40,0,pale,0);
  for(let i=0;i<4;i++) {
    const width=i%2?d:w, depth=i%2?w:d;
    const wallSide=wall(x,z,i*PI/2), {panel,trim}=wallSide;
    const a=i%2?-width:i===0?-width+10.52:-width;
    const b=i===2?width-10.52:width, bays=i%2?19:7;
    const step=(b-a)/bays;
    // In the local wall frame, X grows west on the back (i=2)
    // and north on the right return (i=1).
    const inside=(l,r)=>i===1 ? l>9.7 : i===2 ? r< -4 : false;
    const low=(l,r)=>inside(l,r)?11.73:-1.16;
    const cut=i===1?9.70:i===2?-4:width;
    panel(-width,cut,low(-width,cut-.2),h-.50,depth-.13,black);
    if(cut<width)panel(cut,width,low(cut+.2,width),h-.50,depth-.13,black);
    if(i%2===0){
      const l=i===0?-width:b, r=i===0?a:width;
      for(let j=0;j<6;j++) panel(l,r,j*10.67-1,j*10.67+9.60,depth,reveal,slats);
      for(let j=0;j<5;j++) trim(l,r,j*10.67+9.15,j*10.67+9.43,depth-.11,depth+.12,steel,black);
    }
    const rise=(h-5.74)/15;
    for(let k=0;k<bays;k++){
      const u=a+k*step, v=u+step;
      if(!inside(u,v)){
        panel(u,v,-1.12,.20,depth,silver);
        panel(u,v,.21,5.50,depth-.061,white,i===0&&k===2?door:hall,glass);
      }
      for(let j=0;j<15;j++) {
        if(inside(u,v)&&j===0)continue;
        const y=max(5.50+j*rise,low(u,v)), top=5.50+(j+1)*rise;
        // Adjacent panes share occupancy, but the corners are not mirrors.
        panel(u,v,y,top,depth-.085,white,fin((i*4+Math.floor(k/2)*3+j*13+k%2*5)%24),glass);
      }
      for(const j of [0,5,10]){
        const y=5.5+j*rise;
        if(j||!inside(u,v))panel(u,v,y-.38,y-.08,depth+.12,steel);
      }
    }
    for(let k=0;k<=bays;k++){
      const u=a+k*step;
      const outer=k===0||k===bays;
      const a0=outer?.205:.145;
      panel(u-a0,u+a0,low(u,u),h+.21,depth+.205,pale);
      // Adjacent sides meet at the same outside edge. Avoid two
      // coplanar strips at each corner.
      const y0=low(u,u);
      if(u-a0> -width)wallSide.face([[u-a0,y0,depth-.12],[u-a0,y0,depth+.205],
        [u-a0,h+.21,depth+.205],[u-a0,h+.21,depth-.12]],steel);
      if(u+a0<width)wallSide.face([[u+a0,y0,depth+.205],[u+a0,y0,depth-.12],
        [u+a0,h+.21,depth-.12],[u+a0,h+.21,depth+.205]],steel);
      panel(u-a0,u-a0+.046,low(u,u),h+.18,depth+.21,ivory);
      for(const j of [0,5,10]){
        const y=5.5+j*rise;
        if(j||!inside(u,u))panel(u-a0-.03,u+a0+.03,y-.72,y-.59,depth+.24,steel);
      }
    }
    if(i===1){
      panel(-24.30,-9.81,h-8.29,h-4.94,depth+.24,white,letters,glass);
    }
    // The crown and the lower belt are continuous around the corner.
    trim(-width,width,h-.56,h,depth-.32,depth,pale,steel);
    if(i===0){
      trim(a,b,5.23,5.47,depth+.14,depth+.42,steel,black);
      panel(a+.11,b-.11,5.29,5.325,depth+.431,white,line,glass);
    }
  }
  roof(x,z,0,w-.13,d-.13,h,.34);
}


// Keep a single draw per material on low. The same two small atlases carry
// daytime reflections and night occupancy for both structures.
for(const batch of [stone,glass]){
  const {key,mat,xyz,norm,inks,uv,idx}=batch;
  assert.ok(xyz.length/3<65536);
  const acc=(type,values)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  const p=doc.createPrimitive().setMaterial(mat)
    .setAttribute('POSITION',acc('VEC3',Int16Array.from(xyz)))
    .setAttribute('NORMAL',acc('VEC3',Int8Array.from(norm)).setNormalized(true))
    .setAttribute('COLOR_0',acc('VEC3',Uint8Array.from(inks)).setNormalized(true))
    .setAttribute('TEXCOORD_0',acc('VEC2',Uint16Array.from(uv)).setNormalized(true))
    .setIndices(acc('SCALAR',Uint16Array.from(idx)));
  scene.addChild(doc.createNode(key).setScale([1/scale,1/scale,1/scale]).setTranslation([0,middle,0])
    .setMesh(doc.createMesh(key).addPrimitive(p)));
}
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression])
  .registerDependencies({'meshopt.encoder':MeshoptEncoder});
const signed=watermarkGlbBuffer(await io.writeBinary(doc),glb);
console.log(id,signed.bytes,'B',signed.tris,'triangles',signed.matchedBits,'watermark bits');
assert.ok(signed.bytes<235*1024 && signed.tris<12500);
const tiny=arr=>JSON.parse(JSON.stringify(arr,(_,v)=>typeof v==='number'?+v.toFixed(4):v));
const record={id,name,gu:'중구',inline:true,lat:origin.lat-Z/origin.kz,lon:origin.lon+X/origin.kx,
  h:H,r:90,far:true,near:650,pre:72,ev:395,approxDims:true,approxFacade:true,walkableRoof:true,walkSlope:1,
  emissiveNight:1.23,glb,coll:tiny(coll),plat:tiny(plat)};
const changes=new Map();
function stage(path,newBytes) {
  const dst=resolve('public',path), bytes=Buffer.from(newBytes);
  if(lstatSync(dst,{throwIfNoEntry:false})){
    const st=lstatSync(dst);
    if(read(dst).equals(bytes))return;
    assert.ok(st.isFile()&&st.nlink===1&&realpathSync(dst)===dst,'need private copy '+path);
  }
  changes.set(dst,bytes);
}
function edit(path,action) {
  const src=read('public/'+path,'utf8'), data=JSON.parse(src);
  const serialize=()=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__negativeZero__':v,
    src.startsWith('{\n')?2:undefined).replaceAll('"__negativeZero__"','-0')+(src.endsWith('\n')?'\n':'');
  assert.equal(serialize()===src,true,'unexpected '+path+' format');
  action(data);
  stage(path,serialize());
}
stage(glb,signed.buffer);
let installed=false;
edit('data/landmarks-meta.json',db=>{
  const matches=db.meta.filter(s=>s.id===id||s.name===name||s.glb===glb);
  assert.ok(!matches.length||matches.length===1&&matches[0].id===id&&matches[0].glb===glb);
  installed=matches.length===1;
  if(installed){
    const old=matches[0];
    assert.equal(old.name,name);
    assert.ok(hypot((old.lon-record.lon)*origin.kx,(old.lat-record.lat)*origin.kz)<.01,
      'unexpected office anchor');
    db.meta[db.meta.indexOf(old)]=record;
  } else {
    assert.ok(!db.farShapes[id]&&!db.skyline.walls[id],'existing far model');
    db.meta.push(record);
  }
  db.farShapes[id]=tiny(far);
  db.skyline.walls[id]=walls;
});
edit('data/world-static.json',db=>{
  assert.ok(!db.heroLandmarks.some(m=>m.id===id||m.name===name));
  if(!installed)assert.ok(!Object.hasOwn(db.landmarkDemY,id),'existing anchor');
  db.landmarkDemY[id]=Y;
});
const dict='i18n/en.json', original=read('public/'+dict,'utf8');
const existing=JSON.parse(original)[name];
if (existing)assert.equal(existing,'Bank of Korea Head Office');
else {
  const tail=JSON.stringify(name)+': "Bank of Korea Head Office"';
  const next=original.replace(/\n}(\n?)$/,',\n  '+tail+'\n}$1');
  assert.equal(JSON.parse(next)[name],'Bank of Korea Head Office');
  stage(dict,next);
}
// Keep the bake source and runtime tile in lockstep. Leave every other
// row byte-for-byte intact, including nearby underground entrances.
assert.equal(JSON.parse(read('public/chunks/bake-meta.json')).names[4],'building-glass-canopy');
let removed;
for(const f of ['chunks/bake.json','chunks/bake_0_0.json']) {
  const src=read('public/'+f,'utf8'), rows=JSON.parse(src), index=bokCanopy(rows);
  if(removed===undefined)removed=index>=0;
  assert.equal(index>=0,removed,'canopy source/tile mismatch');
  if(index<0){
    assert.ok(installed,'missing original office canopy');
    continue;
  }
  const exact=JSON.stringify(rows[index])+',', hit=src.indexOf(exact);
  assert.ok(hit>=0&&src.indexOf(exact,hit+1)<0,'cannot isolate canopy');
  stage(f,src.slice(0,hit)+src.slice(hit+exact.length));
}
if(process.argv.includes('--write')) {
  for(const [file,b]of changes)writeFileSync(file,b);
} else assert.deepEqual([...changes.keys()],[],'Regenerate with --write');

// Suwon Hwaseong Bongdon, wall 29. Plan from the Uigwe and OSM.
// See Commons Bongdon Interior, Doorway and From the Wall (2008-11-23).
import fs from 'node:fs';
import {fitWall} from './patches/seobuk-bastion.mjs';
import {finishBrickTower} from './lib/hwaseong-brick.mjs';
import {addBox,addQuad,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {writeTemple} from './lib/sansa-halls.mjs';
const id='suwon-bongdon',name='수원 화성 봉돈',title='Bongdon Beacon Tower, Suwon Hwaseong';
const x=3807.7,z=31631,angle=1.033,F=4.86;
const b=createHeritageBuilder({waterOpts:{rough:.91,metal:0}}),uv=[],brickUV=[],lights=[];
const {sin,cos,PI,hypot}=Math,stone=0xaaa18f,ink=0x211f20,cap=0x494644;
const box=(...args)=>addBox(b,...args);
function face(points,coords){
  if(!addQuad(b,...points,0xffffff,2))return;
  for(const [u,y] of coords){
    brickUV.push(u/5.12,y/2.56);
    lights.push(u/8.4,Math.max(.02,Math.min(.91,y/11)));
  }
}
// Extrude the same battered brick courses along the straight and angled faces.
function wall(a,d,lo,hi,depth,holes=0){
  const w=hypot(d[0]-a[0],d[1]-a[1]),c=(d[0]-a[0])/w,s=(d[1]-a[1])/w;
  const p=(u,y,v=0)=>[a[0]+u*c+v*s,y,a[1]+u*s-v*c];
  const strip=(l,r,y,h)=>{
    for(const v of [0,depth]){
      const q=[[l,y],[r,y],[r,h],[l,h]];
      face(q.map(([u,t])=>p(u,t,v)),q);
    }
  };
  const end=(u,y,h)=>addQuad(b,p(u,y),p(u,h),p(u,h,depth),p(u,y,depth),cap);
  end(0,lo,hi);end(w,lo,hi);
  let start=0;
  for(let j=0;j<holes;j++){
    const u=w*(j+.5)/holes,y=hi-.57;
    strip(start,u-.115,lo,hi);strip(u-.115,u+.115,lo,y);strip(u-.115,u+.115,y+.26,hi);
    for(const t of [u-.115,u+.115])end(t,y,y+.26);
    for(const h of [y,y+.26])addQuad(b,p(u-.115,h),p(u+.115,h),p(u+.115,h,depth),p(u-.115,h,depth),ink);
    start=u+.115;
  }
  strip(start,w,lo,hi);
  if(addQuad(b,p(0,hi,-.04),p(w,hi,-.04),p(w,hi,depth+.04),p(0,hi,depth+.04),0xffffff,1))
    uv.push(0,0,w/2,0,w/2,.28,0,.28);
  for(const y of [hi-.08,lo+.06])addQuad(b,p(0,y,-.014),p(w,y,-.014),p(w,y+.06,-.014),p(0,y+.06,-.014),cap);
}
const edge=[[-9.8,.94],[-7.94,3.95],[-5.1,6.05],[5.66,6.05],[9.18,3.84],[11,1]];
for(let i=1;i<edge.length;i++){
  const a=edge[i-1],d=edge[i],n=i===3?9:3;
  for(let j=0;j<4;j++){
    const cols=n+(j%2),pt=(k,y)=>[a[0]+(d[0]-a[0])*k/cols,y,a[1]+(d[1]-a[1])*k/cols];
    const y=-1.85+j*.74;
    for(let k=0;k<cols;k++)addQuad(b,pt(k,y),pt(k+1,y),pt(k+1,y+.74),pt(k,y+.74),(k+j)%3?stone:0x999184);
  }
  for(const [lo,hi] of [[1.11,2.72],[2.72,4.35],[4.35,6.18]])wall(a,d,lo,hi,.45,n);
}
// A level deck spans the two ends of the rampart. The court below
// descends toward the city with a flight on each side.
box(-9.85,11,-1.66,F,-1.41,1.02,stone);
// Pave each angled return to the inside of the brickwork.
for(let i=1;i<edge.length;i++){
  const [a,z0]=edge[i-1],[d,z1]=edge[i];
  addQuad(b,[a,F+.006,z0-.1],[d,F+.006,z1-.1],[d,F+.006,.93],[a,F+.006,.93],stone);
}
for(let j=0;j<3;j++)for(let i=0;i<17;i++){
  const u=-7.65+i*.96;
  box(u,u+.949,F+.01,F+.033,-1.4+j*.86,-.55+j*.86,(i+j)%4?0xbeb39b:stone);
}
box(-7.48,8.58,-1.6,F,.98,2.85,stone);
box(-5.1,5.63,-1.64,F,2.84,5.39,cap);
box(-5.1,5.63,F,6.07,3.08,5.45,cap);
for(let i=0;i<3;i++)wall([7.52,2.27+i*.22],[-6.52,2.27+i*.22],F+i*.4,F+(i+1)*.4,.44);
box(-7.2,8.35,-.6,.96,-7.92,-1.41,0xc4ae8e);
wall([6.8,-1.55],[-5.65,-1.55],.96,2.65,.49,7);
wall([6.8,-1.49],[-5.65,-1.49],2.65,F,.45,7);
for(const s of [-1,1]){
  const u=.57+s*6.86;
  for(let i=0;i<19;i++)box(u-.93,u+.93,.95,.96+(i+1)*3.9/19,-7.05+i*.29,-6.75+i*.29,i%2?stone:0xc5b49a);
  for(let i=0;i<6;i++){
    const v=-8+i*1.1,t=.34+s*8.04;
    wall([t,v],[t,v+1.11],-.45,3.47+i*.46,.46);
    box(t,t+.46,-1.23,-.44,v,v+1.1,stone);
  }
}
// Arch with radial voussoirs, a recessed pair of open door leaves.
wall([-.32,-7.95],[-7.7,-7.95],-.51,3.67,.49);
wall([8.84,-7.95],[1.46,-7.95],-.51,3.67,.49);
for(let i=0;i<18;i++){
  const point=(j,r,v)=>[.57+r*cos(j*PI/18),2.16+r*sin(j*PI/18),v];
  const a=point(i,.9,-8),d=point(i+1,.9,-8);
  addQuad(b,a,d,point(i+1,.9,-7.43),point(i,.9,-7.43),cap);
  addQuad(b,a,d,[d[0],3.67,-7.95],[a[0],3.67,-7.95],cap);
  addQuad(b,a,d,point(i+1,1.18,-8),point(i,1.18,-8),i%3?0x5a5653:0x69625c);
}
for(const u of [-.31,1.45]){
  for(let j=0;j<6;j++){
    const v=-7.53+j*.13;
    box(u-.045,u+.045,.96,2.2,v,v+.126,j%2?0x743527:0x823b29);
    for(const y of [1.12,1.96])box(u-.067,u+.067,y,y+.042,v+.04,v+.08,ink);
  }
  for(const y of [1.09,1.93])box(u-.054,u+.054,y,y+.095,-7.53,-6.75,cap);
  box(u-.22,u+.22,-.56,1.35,-8.06,-7.44,stone);
}
for(let j=0;j<3;j++)box(-.52,1.66,-.45,.62+.17*j,-8.74+j*.26,-8.47+j*.26,stone);
// Five open flues. Keep the brick bond continuous around the seam.
for(let k=-2;k<=2;k++){
  const cx=.37+k*2.42,N=32;
  const point=(j,r,y)=>[cx+r*sin(j*2*PI/N),y,4.35-r*cos(j*2*PI/N)];
  const rings=[[1.06,F],[1.06,6.26],[.96,7.68],[.84,8.42],[.79,8.5],[.53,8.5],[.55,8.32],[.68,6.23]];
  for(let j=0;j<N;j++){
    for(let l=1;l<rings.length;l++){
      const [r,y]=rings[l-1],[t,h]=rings[l];
      const pts=[point(j,r,y),point(j+1,r,y),point(j+1,t,h),point(j,t,h)];
      if(l<=3)face(pts,[[j*.16,y],[(j+1)*.16,y],[(j+1)*.16,h],[j*.16,h]]);
      else addQuad(b,...pts,l>=6?ink:j%3?cap:0x675f55);
    }
  }
  box(cx-.68,cx+.68,6.18,6.23,3.67,5.03,ink);
  if(k%2===0){
    box(cx-.22,cx+.22,6.51,7.38,3.26,3.51,ink);
    for(const s of [-1,1])box(cx+s*.23-.042,cx+s*.23+.042,6.47,7.43,3.24,3.48,cap);
    for(const y of [6.46,7.38])box(cx-.27,cx+.27,y,y+.05,3.24,3.51,cap);
  }
}
function finish(doc){
  const {body,roof}=finishBrickTower(doc,brickUV,lights);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,v]=pos.getElement(i,[]),[r,g]=color.getElement(i,[]);
    const signal=u<-3.6&&Math.abs(y-6.23)<.001&&v>3.6;
    const gain=v<-6&&Math.abs(u-.57)<1.3?.52:v<-6?.19:v<0?.25:.34;
    const falloff=.6+.35*Math.cos(1.48*u)*Math.cos(1.48*u);
    wash.setElement(i,[signal?.95:Math.max(.009,Math.min(.92,Math.max(r,g)*gain*falloff)),(signal?253:247)/256]);
  }
  roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.18,.15,.12]);
}
const stats=await writeTemple({id,b,uv,F,labels:[''],finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:10,kr:1,est:1});
world.landmarkDemY[id]=66.7;
const coll=[[-9.85,11,-1.55,1.05,F],[-7.92,9.2,1.05,4.05,h],[-5.1,5.66,4.05,6.05,h],[-7.26,8.36,-7.95,-1.55,3.67]];
upsert(catalog.meta,{id,r:15,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,yOff:0});
await fitWall(world,catalog,o,'kr-hwaseong-wall-29',id,5,({x,z})=>x>=-12&&x<=13&&z>=-2&&z<=7.3);
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,10,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Original geometry and textures by scripts/gen-bongdon.mjs. Plan based on OSM contributors (ODbL) and Hwaseong Seongyeok Uigwe. References https://en.wikipedia.org/wiki/Hwaseong_Fortress and Commons Suwon4.jpg. Estimated heights, arch, firing ports and lighting. Exterior collision only.'},null,2)+'\n');

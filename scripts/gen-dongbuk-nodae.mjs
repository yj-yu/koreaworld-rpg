// Suwon, Hwaseong. Commons Uigwe-dongbuk-nodae.jpg, outside, inside
// and plan views. Dimensions estimated between the surviving map runs.
import fs from 'node:fs';
import {finishBrickTower} from './lib/hwaseong-brick.mjs';
import {addBox,addQuad,addTri,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {writeTemple} from './lib/sansa-halls.mjs';
import {deck as F,walk} from './lib/dongbuk-nodae.mjs';
const id='suwon-dongbuk-nodae',name='수원 화성 동북노대';
const title='Dongbuk Nodae Northeast Crossbow Platform, Suwon Hwaseong';
const x=4159.1,z=30795.2,angle=-.625;
const b=createHeritageBuilder({waterOpts:{rough:.9,metal:0}}),uv=[],brickUV=[],lights=[];
const {PI,sin,cos,hypot}=Math,ash=0xb4ac98,stone=0xa39b88,cap=0x554f49;
const box=(...args)=>addBox(b,...args),quad=(...args)=>addQuad(b,...args);
const mix=(a,d,t)=>a.map((v,i)=>v+(d[i]-v)*t);
const coll=[];
const top=F+2.24;
// Build the wall deck, staggered masonry, and stone merlons between
// two cross sections. The inside corners share their end vertices.
function link(a,d,lo,hi,n,merlons){
  const p=(u,v,h)=>{const [x,z]=mix(mix(...a,v),mix(...d,v),u);return [x,lo+(hi-lo)*u+h,z];};
  const patch=(l,r,t,w,h,c)=>quad(p(l,t,h),p(r,t,h),p(r,w,h),p(l,w,h),c);
  const sides=(l,r,t,w,h,k,c)=>{
    for(const v of [t,w])quad(p(l,v,h),p(r,v,h),p(r,v,k),p(l,v,k),c);
    for(const u of [l,r])quad(p(u,t,h),p(u,w,h),p(u,w,k),p(u,t,k),c);
  };
  for(let j=0;j<n;j++){
    const l=j/n,r=(j+1)/n;
    patch(l,r,0,1,0,j%3?ash:stone);
  }
  for(const v of [0,1]){
    for(let j=0;j<15;j++){
      const count=n+(j%2),h=-.58*j;
      for(let i=0;i<count;i++){
        const l=i/count,r=(i+1)/count;
        const c=[0xa69f8e,0xb2a995,0xb7af9e,0xada695,0xb1aa9b][(j*13+i*7+i*j)%5];
        quad(p(l,v,h),p(r,v,h),p(r,v,h-.58),p(l,v,h-.58),c);
        const out=v===0?-.002:1.002;
        const joint=l+.018/count;
        quad(p(l,out,h),p(joint,out,h),p(joint,out,h-.58),p(l,out,h-.58),0x837b6e);
        quad(p(l,out,h),p(r,out,h),p(r,out,h-.017),p(l,out,h-.017),0x867f72);
      }
    }
  }
  if(merlons){
    sides(0,1,0,.23,0,.55,stone);patch(0,1,0,.23,.55,ash);
    for(let i=0;i<merlons;i++){
      const l=(i+.08)/merlons,r=(i+.92)/merlons;
      sides(l,r,0,.23,.55,1.35,ash);
      for(const [t,w] of [[0,.115],[.23,.115]])
        quad(p(l,t,1.35),p(r,t,1.35),p(r,w,1.43),p(l,w,1.43),stone);
      for(const u of [l,r])addTri(b,p(u,0,1.35),p(u,.23,1.35),p(u,.115,1.43),stone);
    }
  }
  coll.push({pts:[a[0],d[0],d[1],a[1]],h:Math.max(lo,hi)+(merlons?1.43:0)});
}
const west=[[-37.82,5.57],[-37.82,7.97]],bend=[[-4.1,4.4],[-4.1,6.92]];
const turn=[[2.1,4.45],[1.39,7]],east=[[5.04,6.65],[3.55,8.54]];
link(west,bend,walk[0][2],F,29,16);
link(bend,turn,F,F,6,0);
link(turn,east,F,F,3,2);
// Finish the parapet at the western shoulder, just short of the stair.
box(-4.12,-2.73,F,F+.55,4.4,4.97,stone);
box(-3.99,-2.84,F+.55,F+1.35,4.4,4.97,ash);
box(-4.01,-2.82,F+1.35,F+1.42,4.38,4.99,stone);
// Horseshoe plan. The rounded outer face points away from the city.
const outline=[[-2.75,4.45],[-2.75,1.68],[-3.53,-1.16]];
for(let i=0;i<=12;i++){
  const t=(i/12-.5)*PI;
  outline.push([3.53*sin(t),-1.22-2.55*cos(t)]);
}
outline.push([3.53,-1.16],[2.75,1.68],[2.75,4.45]);
const at=([u,v],h)=>[u,h,v];
function brick(q,uvs){
  if(!quad(...q,0xffffff,2))return;
  for(const [u,y] of uvs){
    brickUV.push(u/4.88,y/2.44);
    lights.push(u/9.4,.06+(y-F+1.72)*.144);
  }
}
let offset=0;
function face(a,d,height,slit=false){
  const len=hypot(a[0]-d[0],a[1]-d[1]);
  const p=(t,h,r=0)=>at(mix(mix(a,d,t),[0,0],r),h);
  for(let j=0;j<11;j++){
    const h=F-1.55-j*.58,n=Math.max(1,Math.ceil(len/1.15))+(j%2&&len>1?1:0);
    for(let k=0;k<n;k++){
      const l=k/n,r=(k+1)/n;
      quad(p(l,h),p(r,h),p(r,h-.58),p(l,h-.58),[ash,stone,0xaaa490][(j+k+Math.round(offset*3))%3]);
      if(len>.2){
        const t=l+Math.min(.1,.023/len);
        quad(p(l,h,-.002),p(t,h,-.002),p(t,h-.58,-.002),p(l,h-.58,-.002),cap);
      }
      quad(p(l,h,-.002),p(r,h,-.002),p(r,h-.019,-.002),p(l,h-.019,-.002),cap);
    }
  }
  const strip=(l,r,y,h,depth=0)=>{
    const coords=[[l,y],[r,y],[r,h],[l,h]];
    brick(coords.map(([u,t])=>p(u,t,depth)),coords.map(([u,t])=>[offset+len*u,t]));
  };
  strip(0,1,F-1.55,top);
  if(slit){
    strip(0,.34,top,height);strip(.66,1,top,height);
    strip(.34,.66,top,top+.37);strip(.34,.66,top+.7,height);
    for(const u of [.34,.66])quad(p(u,top+.37),p(u,top+.7),p(u,top+.7,.14),p(u,top+.37,.14),cap);
    for(const y of [top+.37,top+.7])quad(p(.34,y),p(.66,y),p(.66,y,.14),p(.34,y,.14),cap);
    for(const [l,r,y,h] of [[0,.34,top,height],[.66,1,top,height],[.34,.66,top,top+.37],[.34,.66,top+.7,height]])strip(l,r,y,h,.14);
  }else{
    strip(0,1,top,height);strip(0,1,top,height,.14);
  }
  for(const u of [0,1])quad(p(u,top),p(u,height),p(u,height,.14),p(u,top,.14),cap);
  for(const r of [0,.14])quad(p(0,height,r),p(1,height,r),p(1,height+.07,r),p(0,height+.07,r),cap);
  if(quad(p(0,height+.07),p(1,height+.07),p(1,height+.07,.14),p(0,height+.07,.14),0xffffff,1))
    uv.push(offset/2,0,(offset+len)/2,0,(offset+len)/2,.22,offset/2,.22);
  for(const y of [F-1.54,F+.11,top-.09])quad(p(0,y,-.008),p(1,y,-.008),p(1,y+.075,-.008),p(0,y+.075,-.008),cap);
  addTri(b,at(a,top),at(d,top),[0,top,0],stone);
  offset+=len;
}
for(let i=1;i<outline.length;i++){
  const arch=i>=4&&i<=15,low=arch&&i%3===0;
  face(outline[i-1],outline[i],top+(low?.53:1.13),arch&&i%3===1);
}
// Two cheeks enclose a recessed stair rising from the patrol path.
for(const s of [-1,1]){
  const p=(u,y)=>[s*u,y,4.45];
  // Bond the stair returns into the same courses as the back wall.
  for(const u of [.784,2.402]){
    const y=u<1?F:top;
    brick([[s*u,y,1.98],[s*u,y,4.45],p(u,top+1.13),[s*u,top+1.13,1.98]],
      [[0,y],[2.47,y],[2.47,top+1.13],[0,top+1.13]]);
  }
  brick([p(.79,F),p(2.75,F),p(2.75,top+1.13),p(.79,top+1.13)],
    [[0,F],[1.96,F],[1.96,top+1.13],[0,top+1.13]]);
  box(s*.79,s*2.739,F-.25,top,1.97,4.44,stone);
  for(const [l,r] of [[.79,1.17],[1.17,2.41],[2.41,2.75]]){
    const end=r===2.41?4.09:1.97;
    box(s*l,s*r,top,top+1.13,end,4.44,cap);
    box(s*l,s*r,top+1.13,top+1.19,end,4.46,stone);
  }
}
box(-.8,.8,top-.08,top,0,1.99,ash);
for(let i=0;i<12;i++){
  const v=1.98+(11-i)*.235,h=F+(i+1)*(top-F)/12;
  box(-.79,.79,i<2?F-.05:-1.5,h,v,v+.236,i%3?ash:stone);
  box(-.79,.79,h-.042,h,v+.236,v+.253,0xc8bfab);
}
coll.push({pts:outline,h:top+1.2});
function finish(doc){
  const {body,roof}=finishBrickTower(doc,brickUV,lights);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,v]=pos.getElement(i,[]),[r]=color.getElement(i,[]);
    const stair=Math.abs(u)<.8&&y>F&&v>1.97;
    const gain=stair?.42:u<-4?.44:y<F?.14+.26*Math.max(0,y/F):.28;
    wash.setElement(i,[Math.max(.008,r*gain),247/256]);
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
world.landmarkDemY[id]=82.15;
upsert(catalog.meta,{id,r:41,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,yOff:0});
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
  notes:'Original geometry and textures by scripts/gen-dongbuk-nodae.mjs. Plan based on OSM contributors (ODbL) and Hwaseong Seongyeok Uigwe. References https://en.wikipedia.org/wiki/Hwaseong_Fortress and Commons Uigwe-dongbuk-nodae.jpg. Estimated heights, arch, firing ports and lighting. Exterior collision only.'},null,2)+'\n');

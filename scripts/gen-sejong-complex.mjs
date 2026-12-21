// Government Complex Sejong, garden and bridge section.
// KR tile 50,236 building 1, OSM contributors (ODbL), in local metres.
// Photo references in the contribution record. Curves, gardens, heights,
// suspended passage and lighting are reconstructed, not surveyed.
import sharp from 'sharp';
import { exportLandmarkAtlas } from './lib/landmark-atlas.mjs';
import fs from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { PNG } from 'pngjs';
import { createHeritageBuilder, addStrut, addBox, addPolyFrustum, addZelkovaTree, mulberry32 } from './lib/heritage-park-kit.mjs';

const read = path => JSON.parse(fs.readFileSync('public/'+path));
const world=read('data/world-static.json'), meta=read('data/landmarks-meta.json');
const trees=read('data/landmark-tree-clear.json'), origin=read('chunks/manifest.json').origin;
const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];

function edges(plan,visit){
  const pts=ShapeUtils.isClockWise(plan.map(p=>new Vector2(...p)))?plan:[...plan].reverse();
  pts.forEach(([x,z],i)=>{
    const [u,v]=pts[(i+1)%pts.length], dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    visit((t,y,d=0)=>[x+dx*t-d*dz/len,y,z+dz*t+d*dx/len],len,i);
  });
}

const id='sejong-government-complex',name='정부세종청사 옥상정원',title='Government Complex Sejong Roof Garden';
const x=25034,z=118091,top=26;
const outline=[[51.7,-56.8],[-52.1,-141.8],[-65.7,-98.6],[-36.3,-73],[-19.8,-88.6],[4,-69.3],[14.1,-1],[44.3,12.6],[47.7,62.1],[-11.7,67.2],[-69.6,111.2],[-28.8,134.9],[61.7,76.4],[67.2,65.1]];
// Preserve the 18 m wide street and a shoulder on both sides.
const road=u=>7.73+.386*u;
function cut(side){
  const points=[],distance=([u,v])=>side*(v-road(u))-17;
  for(const [i,p] of outline.entries()){
    const q=outline[(i+1)%outline.length],a=distance(p),c=distance(q);
    if(a>=0)points.push(p);
    if((a>=0)!==(c>=0))points.push(p.map((v,k)=>+(v+(q[k]-v)*a/(a-c)).toFixed(2)));
  }
  return points;
}
const north=cut(-1),south=cut(1);
const coll=[north,south].map(pts=>({pts,h:top}));
const b=createHeritageBuilder({waterOpts:{rough:.26,metal:.09},emissive:[.95,.78,.51]});
const uv=[],stone=0xe1dfd7,metal=0x586469;
// Taegeuk and four trigrams in a 3:2 field. Positions follow the diagonals.
function flag(){
  let lines='';
  for(const [angle,bits] of [[-146.31,'000'],[33.69,'111'],[146.31,'010'],[-33.69,'101']]){
    for(let j=0;j<3;j++){
      const x=20+j*4;
      for(const [y,h] of bits[j]==='0'?[[-8,16]]:[[-8,7.3],[.7,7.3]])
        lines+='<rect transform="rotate('+angle+')" x="'+x+'" y="'+y+'" width="2.6" height="'+h+'"/>';
    }
  }
  return '<g transform="translate(456 32) scale(.91)"><rect x="-52" y="-34" width="104" height="68" fill="white"/>'+lines+
    '<g transform="rotate(33.69)"><circle r="16" fill="#0047a0"/><path fill="#cd2e3a" d="M-16 0a16 16 0 0 1 32 0a8 8 0 0 0-16 0a8 8 0 0 1-16 0"/></g></g>';
}
async function atlas(){
  const random=mulberry32(622);
  const rooms=Array.from({length:224},()=>random());
  const maps=[0,1].map(()=>new PNG({width:512,height:512}));
  for(let j=0;j<448;j++)for(let i=0;i<512;i++){
    const row=j%64,col=i%16;
    const v=rooms[Math.floor(j/64)*32+Math.floor(i/16)];
    const glass=row>12&&row<60&&col>0&&col!==8&&row!==45;
    const sky=.64+.36*j/448+.05*Math.sin(i*.047);
    const light=glass&&row<55&&v>.71?(v-.45)*(col<3?.3:1):.025;
    const day=glass?[59*sky,145*sky,182*sky]:[45,74,95];
    const night=v>.9?[255,210,148]:[201,231,248];
    maps[0].data.set([...day,255],(j*512+i)*4);
    maps[1].data.set([...night.map(a=>a*light),255],(j*512+i)*4);
  }
  // Printed fascia uses Noto Sans CJK KR, with an independent night swatch.
  for(const [k,map] of maps.entries()){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><rect width="512" height="64" fill="'+(k?'#5a5144':'#e1dfd7')+'"/><text x="192" y="50" text-anchor="middle" font-family="Noto Sans CJK KR" font-weight="bold" font-size="48" fill="'+(k?'#d8edff':'#163865')+'">정부세종청사</text>'+(k?'':flag())+'</svg>';
    const strip=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
    map.data.set(strip,512*448*4);
  }
  return maps.map(img=>PNG.sync.write(img));
}
function surface(plan,y,color){
  const points=plan.map(([a,c])=>[a,y,c]);
  for(const [i,j,k] of ShapeUtils.triangulateShape(plan.map(p=>new Vector2(...p)),[]))
    b.pushTri(0,points[i],points[k],points[j],color);
}
function strip(p,lo,hi,d,color,bucket=0){
  b.pushQuad(bucket,p(0,lo,d),p(1,lo,d),p(1,hi,d),p(0,hi,d),color);
}
let start=0;
function panes(p,len,lo,hi,floors){
  const end=start+Math.max(1,Math.round(len/2.7))/32;
  strip(p,lo,hi,0,0xffffff,1);
  uv.push(start,.001,end,.001,end,(64*floors-.5)/512,start,(64*floors-.5)/512);
  start=end;
}
function gardenEdge(p,len){
  strip(p,24.8,26,.06,stone);
  strip(p,24.72,24.83,.09,0xffdaac,2);
  // Leave the bridge entrances open through the perimeter rail.
  const a=p(0,26),c=p(1,26);
  if(Math.abs(a[2]-road(a[0])-(c[2]-road(c[0])))<.02&&Math.abs(c[0]-a[0])>13){
    const l=(47-a[0])/(c[0]-a[0]),r=(59-a[0])/(c[0]-a[0]);
    for(const [s,t] of [[0,Math.min(l,r)],[Math.max(l,r),1]])rail((f,y)=>p(s+(t-s)*f,y),len*(t-s));
  }else rail(p,len);
}
function rail(p,len){
  strip(p,26,26.75,0,0x749497);
  addStrut(b,p(0,26.8),p(1,26.8),.085,metal);
  for(let n=0;n<len/4;n++)addStrut(b,p(n*4/len,26),p(n*4/len,26.85),.055,metal);
}
for(const plan of [north,south]){
  const base=plan===north?-2:-8;
  surface(plan,26,0x71854c);
  edges(plan,(p,len,i)=>{
    strip(p,-13,base,0,0x646968);
    panes(p,len,base,24.8,7);
    strip(p,base+3.5,base+4,.09,stone);
    const bays=Math.max(1,Math.round(len/(plan===north?6:3.2)));
    for(let j=0;j<bays;j++){
      const u=(j+.5)/bays,w=(plan===north?.095:.19)/bays;
      b.pushQuad(0,p(u-w,base+4,.13),p(u+w,base+4,.13),p(u+w,24.8,.13),p(u-w,24.8,.13),i%3?stone:0xb9c1c2);
    }
    if(plan===south)for(let j=2;j<7;j++){
      const h=base+(24.8-base)*j/7;
      strip(p,h,h+.76,.14,stone);
    }
    gardenEdge(p,len);
  });
}
// Glazed elevated gallery, aligned with the two oblique end walls.
const bridge=[[47,road(47)-17],[47,road(47)+17],[59,road(59)+17],[59,road(59)-17]];
surface(bridge,26,0x819453);
surface(bridge,18.4,0x95938a);
edges(bridge,(p,len)=>{
  if(len<20)return;
  strip(p,18.4,20,0,stone);
  panes(p,len,20,23.6,1);
  strip(p,23.6,24.8,0,stone);
  strip(p,19.91,20.02,.1,0xffdbb0,2);
  gardenEdge(p,len);
  for(let i=1;i<9;i++){
    const t=i/9;
    addStrut(b,p(t,20,.1),p(t,23.7,.1),.14,stone);
    addStrut(b,p(t-.025,18.32,-2),p(t+.025,18.32,-2),.16,0xfddaa9,2);
  }
});
for(const u of [48,58])for(const sign of [-1,1]){
  const v=road(u)+sign*14.2;
  addPolyFrustum(b,{cx:u,cz:v,y0:-12,y1:18.5,r0:1.12,r1:.92,sides:12,hex:0xb4b1a8});
  addPolyFrustum(b,{cx:u,cz:v,y0:16.4,y1:18.5,r0:1,r1:1.75,sides:12,hex:stone});
  coll.push({pts:[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,c])=>[u+a,+(v+c).toFixed(2)]),h:18.4});
}

// Cantilever entrance canopy and recessed lights on the courtyard side.
const porch=[[-15,-61],[-10,-25],[14,-28],[9,-64]];
surface(porch,10.8,0xbebdb4);
surface(porch,9,0xaaa79f);
edges(porch,(p,len,i)=>{
  strip(p,9,10.8,0,stone);
  strip(p,9,9.16,.04,0xffe4b6,2);
  if(i===0){
    b.pushQuad(1,p(.373,9.23,.05),p(.627,9.23,.05),p(.627,10.74,.05),p(.373,10.74,.05),0xffffff);
    uv.push(0,.999,.75,.999,.75,.877,0,.877);
  }
});
for(let j=0;j<4;j++){
  const cx=-10+1.4*j,cz=-59+10.5*j;
  addPolyFrustum(b,{cx,cz,y0:-10,y1:9,r0:.59,r1:.54,sides:12,hex:stone});
  addPolyFrustum(b,{cx,cz,y0:8.64,y1:8.99,r0:.61,r1:.78,sides:12,hex:0xffeccb,bucket:2});
  coll.push({pts:[[-.6,-.6],[-.6,.6],[.6,.6],[.6,-.6]].map(([a,c])=>[+(cx+a).toFixed(2),cz+c]),h:9});
}
// Projecting vestibule with paired glazed doors and a lit transom.
const entry=[[3,-55],[6,-32],[12,-33],[10,-56]];
surface(entry,7.6,metal);
edges(entry,(p,len)=>{
  strip(p,-6,7.3,0,0x324650);
  strip(p,7.3,7.6,.01,0xaaa999);
  strip(p,6.72,7.07,.04,0xffdc97,2);
  if(len<20)return;
  for(let j=0;j<12;j++){
    const a=j/12,c=(j+1)/12;
    b.pushQuad(0,p(a,1,.1),p(c,1,.1),p(c,6.45,.1),p(a,6.45,.1),j%3===0?0x596c72:0x31627a);
    addStrut(b,p(a,1,.11),p(a,6.45,.11),.1,0xbec6c3);
    addStrut(b,p(a+.04,2.8,.18),p(a+.04,4.1,.18),.07,stone);
  }
});
coll.push({pts:entry,h:7.6});
for(let j=0;j<9;j++){
  const cx=-14.3+4.1*j/8,cz=-60+3.76*j;
  addPolyFrustum(b,{cx,cz,y0:10.8,y1:14.55,r0:.085,r1:.058,sides:6,hex:0xc5c8c9});
  addBox(b,cx+1,cx+2,8.88,9.01,cz-.22,cz+.22,0xffdfa9,2);
  // Wind bends each of the flags slightly differently.
  const point=(t,h)=>[cx+.48*Math.sin(t*4+j*.7)*t,14.46-h-.4*t*t,cz+2.19*t];
  for(let k=0;k<6;k++){
    const a=k/6,c=(k+1)/6;
    b.pushQuad(1,point(a,0),point(c,0),point(c,1.46),point(a,1.46),0xffffff);
    const left=(410+a*92)/512,right=(410+c*92)/512;
    uv.push(left,.878,right,.878,right,.997,left,.997);
  }
}
for(const [cx,cz] of [[24,-37],[-21,-113],[19,85]]){
  for(const i of [-3,3])for(const j of [-3,3])addStrut(b,[cx+i,26,cz+j],[cx+i,29.1,cz+j],.17,metal);
  for(const i of [-3,3])addBox(b,cx-3.5,cx+3.5,28.72,29,cz+i-.14,cz+i+.14,0x855943);
  for(let j=-4;j<=4;j++)addBox(b,cx+j*.8-.17,cx+j*.8+.17,29,29.23,cz-3.4,cz+3.4,0xb89062);
  addBox(b,cx-3,cx+3,28.57,28.71,cz-3.1,cz-2.9,0xffd392,2);
}
const route=[[-48,-115],[-26,-108],[17,-74],[31,-58],[36,-25],[53,6],[53,56],[43,69],[1,83],[-42,114]];
// Rounded corners with shared cross sections prevent holes in the path.
const path=[route[0]];
for(let i=1;i<route.length-1;i++){
  const p=route[i],a=route[i-1],c=route[i+1];
  for(let j=0;j<=6;j++){
    const t=j/6;
    path.push(p.map((v,k)=>v+.25*((a[k]-v)*(1-t)**2+(c[k]-v)*t*t)));
  }
}
path.push(route.at(-1));
const random=mulberry32(908);
const section=path.map(([a,c],i)=>{
  const [x,z]=path[Math.max(0,i-1)],[u,v]=path[Math.min(path.length-1,i+1)];
  const l=Math.hypot(u-x,v-z);
  return (d,y)=>[a-d*(v-z)/l,y,c+d*(u-x)/l];
});
let next=2,total=0,index=0;
for(let i=1;i<path.length;i++){
  const p=section[i-1],q=section[i];
  const span=(l,r,y,color)=>b.pushQuad(0,p(l,y),p(r,y),q(r,y),q(l,y),color);
  span(-2,2,26.05,0xc8b195);
  span(-2.35,-2,26.1,0xe0dccf);
  span(2,2.35,26.1,0xe0dccf);
  const len=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
  for(;next<total+len;next+=6,index++){
    const at=d=>p(d,26).map((v,k)=>v+(q(d,26)[k]-v)*(next-total)/len);
    const side=index%2?1:-1;
    const [cx,,cz]=at(2.6*side);
    addBox(b,cx-.13,cx+.13,26,26.7,cz-.13,cz+.13,metal);
    addBox(b,cx-.19,cx+.19,26.7,27,cz-.19,cz+.19,0xfce0ab,2);
    if(cz>0&&cz<73)continue;
    const [tx,,tz]=at(-4.3*side),height=1.8+random()*2;
    if(index%6===0){
      addZelkovaTree(b,{x:tx,y:26,z:tz,scale:.56,seed:12+index,detail:'low'});
      continue;
    }
    addPolyFrustum(b,{cx:tx,cz:tz,y0:26,y1:26.35,r0:1.51,r1:1.51,sides:8,hex:index%3?0x849944:0xba805f});
    addPolyFrustum(b,{cx:tx,cz:tz,y0:26,y1:27.2,r0:.14,r1:.09,sides:5,hex:0x675136});
    for(let k=0;k<2;k++)addPolyFrustum(b,{cx:tx,cz:tz,y0:26.62+k*.66,y1:26+height+k*.61,
      r0:1.25-k*.32,r1:.15,sides:7,hex:index%3?0x385f40:0x748035});
  }
  total+=len;
}
const glb='models/heroes/'+id+'.glb',file='public/'+glb;
const stats=await exportLandmarkAtlas(b,id,file,uv,await atlas());
console.log(id,stats.triangles,fs.statSync(file).size,JSON.stringify(coll).length);
const [lat,lon]=ll(x,z);
const upsert=(a,v)=>{const old=a.findIndex(e=>e.id===id); if(old<0)a.push(v);else a[old]=v;};
const radius=158;
upsert(world.heroLandmarks,{id,name,gu:'세종특별자치시',lat,lon,h:top,exclusionRadius:radius,
  exclusionPoly:outline.map(([u,v])=>ll(x+u,z+v)),kr:1,est:1});
world.landmarkDemY[id]=37.98;
upsert(meta.meta,{id,r:radius,far:false,near:2400,pre:400,ev:700,approxDims:true,approxFacade:true,
  emissiveNight:.84,glb,ry:0,coll,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
for(const {pts} of coll){
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  const mid=a=>(Math.min(...a)+Math.max(...a))/2;
  trees.circles.push([...ll(x+mid(xs),z+mid(zs)),Math.ceil(Math.min(Math.max(...xs)-mid(xs),Math.max(...zs)-mid(zs))),comment]);
}
const dict='public/i18n/en.json';
if(!read('i18n/en.json')[name]){
  const raw=fs.readFileSync(dict,'utf8').trimEnd().slice(0,-1).trimEnd();
  fs.writeFileSync(dict,raw+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
  origin:[lon,lat],notes:"Original procedural model by scripts/gen-sejong-complex.mjs. Plans from OpenStreetMap contributors (ODbL). Exterior references on Wikimedia Commons, Government_Complex_Sejong_20190611_Main_Entrance.jpg and Sejong_BRT_Station_Gov't_Complex_Sejong_South_02.jpg. Estimated heights, finishes and lighting. No logos or photo pixels."},null,2)+"\n");
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(meta,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

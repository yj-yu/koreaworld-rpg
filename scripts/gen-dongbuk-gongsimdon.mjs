// Suwon Hwaseong. Wikimedia Commons Uigwe-dongbuk-gongsimdon.jpg,
// Dongbuk Gongsimdon (North-East Observation Tower) 01-04.jpg and
// Internal spiral staircase of Dongbuk Gongsimdon - 2008-11-02.JPG.
// Estimated radii, angles, stairs and lights. KR tile 8,61 #175 (OSM).
import fs from 'node:fs';
import {finishBrickTower} from './lib/hwaseong-brick.mjs';
import {addBox,addQuad,addTri,addStrut,addEntasisPillar,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {writeTemple} from './lib/sansa-halls.mjs';

const id='suwon-dongbuk-gongsimdon',name='수원 화성 동북공심돈';
const title='Dongbuk Gongsimdon Watchtower, Suwon Hwaseong';
const x=4094,z=30758,angle=-.126;
const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[],brickUV=[],lights=[];
const {PI,sin,cos,abs}=Math,both=[-1,1],N=120,A=6.46,B=5.68,F=5.36;
const stone=0xb7a994,ash=0x958779,red=0x8e3120,green=0x246453,ink=0x231d1d;
const box=(x,y,z,w,h,d,c)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c);
const quad=(...a)=>addQuad(b,...a),bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const ring=(i,y,d=0)=>[(A+d)*sin(i*2*PI/N),y,(B+d)*cos(i*2*PI/N)];
// The two narrower masonry string courses project past the curved face.
const holes=[];
for(let i=0;i<N;i+=6){
  if(i>=18&&i<=102)holes.push([i,i+1,1.54,1.83]);
  if(i%14===0&&i<=98)holes.push([i-.5,i+.5,4.03,4.38]);
  if(i>=30&&i<=90)holes.push([i-.5,i+.5,5.92,6.18]);
}
holes.push([105.5,106.5,4.03,4.38],[5.5,7,1.54,1.83],[9,10.5,1.54,1.83],[0,2,.28,2.44],[118,120,.28,2.44]);
function band(i,j,y,t,d,c){
  quad(ring(i,y,d),ring(j,y,d),ring(j,t,d),ring(i,t,d),c);
}
function cap(i,j,y,d,e,c){
  quad(ring(i,y,d),ring(i,y,e),ring(j,y,e),ring(j,y,d),c);
}
for(let k=0;k<N*2;k++){
  const i=k/2,j=i+.5,mid=i+.25,front=Math.min(mid,N-mid)<14;
  const top=front?6.54:6.92;
  band(i,j,-1.5,.28,0,stone);
  cap(i,j,.28,0,-.49,stone);
  const gaps=holes.filter(([a,b])=>(mid>a&&mid<b)||(mid-N>a&&mid-N<b)).sort((a,b)=>a[2]-b[2]);
  let y=.28;
  for(const [l,r,t,h] of [...gaps,[0,0,top,top]]){
    if(t>y){
      const corners=[[i,y],[j,y],[j,t],[i,t]];
      quad(...corners.map(([a,v])=>ring(a,v)),0xffffff,2);
      for(const [a,v] of corners){
        brickUV.push(a*6/N,v/2.56);
        lights.push(2*a/N,v/7.35);
      }
      band(i,j,y,t,-.49,0x282322);
    }
    if(h>t){
      for(const v of [t,h])cap(i,j,v,0,-.49,0x392e27);
      for(const a of [i,j])if(a===l||a===r||a-N===l||a-N===r)
        quad(ring(a,t),ring(a,h),ring(a,h,-.49),ring(a,t,-.49),0x342b23);
    }
    y=h;
  }
  cap(i,j,top,.06,-.55,stone);
  for(const v of [2.94,5.23,top-.075]){
    band(i,j,v,v+.075,.057,ash);
    cap(i,j,v+.075,.057,0,stone);
    cap(i,j,v,.057,0,ash);
  }
  if(i===14||i===106)quad(ring(i,6.54),ring(i,6.92),ring(i,6.92,-.49),ring(i,6.54,-.49),stone);
}
// Spiral of stone treads. Leave a well in the upper floor at the landing.
for(let i=0;i<48;i++){
  const a=i*2*PI/48;
  const p=(u,r,y)=>[r*sin(a+u*2*PI/48),y,r*cos(a+u*2*PI/48)];
  for(const h of [.28,F]){
    const r=h===F&&i>=38?2.72:0;
    const edge=u=>ring((i+u)*N/48,h,-.43);
    if(r)quad(p(0,r,h),edge(0),edge(1),p(1,r,h),ash);
    else addTri(b,p(0,0,h),edge(0),edge(1),stone);
  }
  quad(p(0,.998,.28),p(1,.998,.28),p(1,.998,F),p(0,.998,F),0x584d40);
  const h=.28+(i+1)*(F-.28)/48;
  quad(p(0,1,h),p(0,2.65,h),p(1,2.65,h),p(1,1,h),stone);
  quad(p(0,1,h),p(0,2.65,h),p(0,2.65,h-.115),p(0,1,h-.115),ash);
  for(const r of [1,2.65])quad(p(0,r,h),p(1,r,h),p(1,r,h-.18),p(0,r,h-.18),ash);
}
// Granite entrance, concentric brick arch and two plank leaves.
for(let i=0;i<3;i++)box(0,-.65,B+.19+i*.29,1.55,.93-i*.105,.31,stone);
for(let i=0;i<14;i++){
  const x=(i-6.5)*.096;
  box(x,.28,B-.087,.094,1.43+Math.sqrt(.68**2-x*x),.105,i%2?0x772d23:0x8b3624);
  for(const h of [.47,.68,1.32])box(x,h,B-.03,.024,.024,.024,ink);
}
for(const s of both){
  for(let j=0;j<4;j++)box(s*.905,.28+j*.36,B-.071,.47,.353,.18,j%2?ash:stone);
  box(s*.025,.28,B-.024,.014,.47,.01,ink);
}
for(let i=0;i<24;i++){
  const p=(j,r,z)=>[r*cos(PI*j/24),1.71+r*sin(PI*j/24),z];
  for(const [r,t,c] of [[.66,.94,i%3?0x635749:0x786b5e],[.94,.97,stone],[.97,1.07,0x514b48],[1.07,1.09,stone]])
    quad(p(i,r,B+.028),p(i+1,r,B+.028),p(i+1,t,B+.028),p(i,t,B+.028),c);
  quad(p(i,.66,B+.028),p(i,.66,B-.06),p(i+1,.66,B-.06),p(i+1,.66,B+.028),ash);
}
// The photographed taegeuk is black and white.
for(let i=0;i<64;i++){
  const p=(j,r,dx,z)=>[dx+r*cos(j*PI/32),1.26+r*sin(j*PI/32),z];
  const arc=(r,dx,z,c)=>addTri(b,[dx,1.26,z],p(i,r,dx,z),p(i+1,r,dx,z),c);
  arc(.504,0,B-.018,ink);
  arc(.485,0,B-.013,i<32?0xf6efde:ink);
  arc(.2425,i<32?.2425:-.2425,B-.009,i<32?ink:0xf6efde);
}
// Open timber shelter with a short ridge and four curved hip slopes.
for(const s of both)for(const x of [-2,0,2]){
  box(x,F,s*1.53,.51,.21,.51,stone);
  addEntasisPillar(b,x,s*1.53,F+.21,7.99,.19,.21,.17,red,12);
}
box(0,8.1,0,4.66,.25,3.79,0x76432a);
for(const side of [true,false])for(const s of both){
  const map=(u,y,v)=>side?[s*v,y,u]:[u,y,s*v];
  const span=side?1.53:2,extent=side?2:1.53;
  for(const [y,r,c] of [[7.74,.15,green],[7.99,.055,red],[8.09,.085,0x39846a],[8.22,.054,0xd6a557]])
    bar(map(-span-.3,y,extent),map(span+.3,y,extent),r,c);
  for(let j=-3;j<=3;j++){
    const x=j*span/3;
    for(let k=0;k<3;k++){
      const y=7.82+.21*k,d=extent+.17*k;
      bar(map(x,y,d-.17),map(x,y,d+.23),.102,k===1?red:green);
      bar(map(x-.15,y+.11,d),map(x+.15,y+.11,d),.071,0x367964);
      bar(map(x,y,d+.23),map(x,y,d+.27),.054,0xe4aa57);
    }
  }
  const point=(u,t)=>map(u*(side?3.04*t:1.03+2.63*t),
    8.52+1.34*(1-t)**1.64+.52*abs(u)**4*t**3, t*(side?3.66:3.04)+(side?1.03*(1-t):0));
  const drop=(p,h)=>[p[0],p[1]-h,p[2]];
  for(let i=0;i<24;i++){
    const a=i/12-1,d=(i+1)/12-1;
    for(let j=0;j<8;j++){
      const t=j/8,v=(j+1)/8;
      const pts=[point(a,t),point(a,v),point(d,v),point(d,t)];
      const use=side&&!j?pts.slice(0,3):pts;
      if(use.length===3)addTri(b,...use,0xffffff,1);
      else quad(...use,0xffffff,1);
      for(const [x,,z] of use)uv.push(...(side?[z/1.98,x/1.98]:[x/1.98,z/1.98]));
      if(i===0||i===23){
        const u=i?1:-1;
        bar(point(u,t),point(u,v),.108,stone);
      }
    }
    const p=point(a,1),q=point(d,1);
    const inner=u=>map(u*span,8.21,extent);
    quad(p,q,drop(q,.18),drop(p,.18),0x434343);
    quad(drop(p,.18),drop(q,.18),inner(d),inner(a),0x864a2d);
    bar(inner(a),drop(p,.215),.076,green);
    bar(drop(p,.215),map(a*(side?3.04:3.66),p[1]-.215,(side?3.66:3.04)+.075),.067,stone);
    bar(point(a,.75),p,.056,0x41444b);
  }
}
for(let j=-10;j<10;j++){
  const p=i=>[i*.105,9.93+.14*(i/10)**4,0];
  bar(p(j),p(j+1),.124,stone);
}

function finish(doc){
  const {body,roof}=finishBrickTower(doc,brickUV,lights);
  const pos=body.getAttribute('POSITION'),washUV=body.getAttribute('TEXCOORD_0');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),[u,v]=washUV.getElement(i,[]);
    const inside=Math.hypot(x/A,z/B)<.96;
    const color=body.getAttribute('COLOR_0').getElement(i,[]);
    const gain=y>7?.56:inside&&y<F-.02?.075:Math.max(...color)<.055?.05:
      y>F?.32:abs(x)<1.2&&z>5.5?1.24:.47;
    washUV.setElement(i,[Math.max(.008,Math.min(.99,u*gain)),(v<.5?247:253)/256]);
  }
  roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.135,.15,.18]);
}
const stats=await writeTemple({id,b,uv,F,labels:[''],finishGeometry:finish,baseLight:(x,y,z)=>z>5?.88:.19});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:10,kr:1,est:1});
world.landmarkDemY[id]=84.55;
// Normalize rounded coordinates on this ring only. Keep signed zeros in older models.
const coordinate=v=>{
  const rounded=Number(v.toFixed(3));
  return rounded===0 ? 0 : rounded;
};
const pts=Array.from({length:32},(_,j)=>{
  const [x,,z]=ring(j*N/32,0);return [coordinate(x),coordinate(z)];
});
const coll=[{pts,h},[-.78,.78,B,B+1,.28]];
upsert(catalog.meta,{id,r:13,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,8,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Original geometry and textures by scripts/gen-dongbuk-gongsimdon.mjs. KR tile 8,61 (OSM contributors, ODbL). References https://en.wikipedia.org/wiki/Hwaseong_Fortress and Commons photos and Uigwe named in generator. Estimated footprint, roof, lights and spiral stairs. Exterior collision only.'},null,2)+'\n');

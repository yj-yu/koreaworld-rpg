// Suwon Hwaseong northeast pavilion. Plan from KR building tile (7,61)
// #435, OSM contributors, ODbL. Dimensions of the stair and bases after
// 수원 방화수류정, 2011 cultural property designation. Photo references
// 수원_화성_동북각루_방화수류정.jpg, 아름다운_방화수류정.jpg,
// Hwasgph2.jpg and Banghwasuryujeong_20081005_detail.JPG on Commons.
// The rocky platform, individual roof slopes and lighting are estimates.
import {PNG} from 'pngjs';
import fs from 'node:fs';
import {addBox,addQuad,addStrut,addEntasisPillar,addPolyFrustum,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {writeTemple,templeRoof} from './lib/sansa-halls.mjs';

const id='suwon-banghwasuryujeong',name='수원 화성 방화수류정';
const title='Banghwasuryujeong Pavilion, Suwon Hwaseong';
const x=3543,z=30946,angle=.45,offset=.93;
const B=4.97,F=B+2.60,H=F+2.31,E=H+.86;
const X=3.6,Z=2.4;
const both=[-1,1],ash=0xbeb197,cream=0xdbc9a4,red=0x843329,green=0x225c4b;
const gold=0xe3a94e,teal=0x398478,slate=0x414650,ink=0x332821,oak=0x714631;
const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[];
const box=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col);
const bar=(p,q,r,col)=>addStrut(b,p,q,r,col);
const quad=(...args)=>addQuad(b,...args);
const tile=(p,q,r,t,side)=>{
  if(quad(p,q,r,t,0xffffff,1))for(const [x,,z] of [p,q,r,t])uv.push(...(side?[z/2.24,x/2.24]:[x/2.24,z/2.24]));
};

// Wall 14 passes through the western arch. Its baked walk is at 68.86 m.
const tunnel=-2.32;
function terrace(cx,cz,w,d,h){
  box(cx,-1.4,cz,w-.08,h+1.32,d-.08,0x81796d);
  for(const side of [true,false])for(const sign of both){
    const span=side?d/2-.06:w/2,edge=(side?w:d)/2-.036;
    for(let row=0;row<11;row++){
      for(let i=0,a=-span;a<span-.01;i++){
        const t=Math.min(span,a+(!i&&row%2?.78:1.47)),l=t-a-.017;
        box(cx+(side?edge*sign:(a+t)/2),h-.68-row*.53,cz+(side?(a+t)/2:edge*sign),
          side?.074:l,.514,side?l:.074,[0xa19684,0x9c9182,0xa79e8d,0xb2a58a][(i+row*3)%4]);
        a=t;
      }
    }
  }
  box(cx,h-.18,cz,w+.12,.18,d+.12,ash);
}
terrace(0,0,7.94,5.29,B);
terrace(1.32,-3.48,3.4,2.21,B+.2);
terrace(4.81,-.42,1.75,3.3,B);
// Follow the bend of the wall up to the stone steps. Keep the shared
// surface a little below the wall's existing walk to avoid z fighting.
terrace(2.36,4.87,4.27,4.55,B-.065);
terrace(2.64,3.43,2.59,1.8,B+1.20);
for(let i=0;i<5;i++){
  box(2.67,B-.1,3.63-i*.24,.865,1.50+i*.28,.24,oak);
  box(2.67,F-(4-i)*.28-.07,3.63-i*.24,.925,.075,.26,0xad7954);
  box(2.67,B-.1,4.51+i*.33,1.63,.1+(5-i)*.205,.34,ash);
}
for(const s of both)bar([2.67+s*.45,F+.09,2.49],[2.67+s*.45,B+1.26,3.84],.082,red);

// A real opening, with individual radial arch stones and an intrados.
for(const s of both){
  const spring=B+1.24;
  const a=(i,r)=>[tunnel+Math.cos(Math.PI*i/18)*r,spring+Math.sin(Math.PI*i/18)*r,s*2.56];
  for(let i=0;i<18;i++){
    const p=a(i,1),q=a(i+1,1);
    quad(p,q,a(i+1,1.25),a(i,1.25),i%3?ash:cream);
    quad(a(i,1.25),a(i+1,1.25),[q[0]+(q[0]-tunnel)*.25,F,q[2]],[p[0]+(p[0]-tunnel)*.25,F,p[2]],0x766654);
    if(s>0)quad(p,q,[q[0],q[1],-2.56],[p[0],p[1],-2.56],0x78674e);
  }
}
for(const sign of both)box(tunnel+sign*1.164,B,0,.328,1.26,5.12,ash);
box(-3.61,B,0,.29,2.58,5.14,0x655b50);
box(.01,B,0,1.99,2.56,5.05,0x605445);
// Pale crosses between staggered brick courses on the west screen.
for(let j=0;j<6;j++)for(let i=0;i<11;i++){
  const v=(i-5)*.462+(j%2?.104:0),y=B+.087+j*.41;
  box(-3.77,y,v,.042,.342,.116,cream);
  box(-3.77,y+.114,v,.043,.114,.344,cream);
}
function column(u,v,north=false){
  const y=B+(north?.2:0),h=north?1.08:1.55;
  if(u>1.1||v< -Z){
    addPolyFrustum(b,{cx:u,cz:v,y0:y,y1:y+h,r0:.354,r1:.283,sides:4,hex:cream});
    addEntasisPillar(b,u,v,y+h,F-.085,.15,.15,.15,red,10);
  }
  box(u,F-.12,v,.299,H-F+.34,.299,red);
}
const pillars=[[-X,Z],[-1.2,Z],[1.2,Z],[X,Z],[-X,0],[X,0],[-X,-Z],[-1.2,-Z],[1.2,-Z],[X,-Z],
  [0,-4.23],[2.4,-4.23],[5.32,-1.74],[5.32,.66]];
for(const [u,v] of pillars)column(u,v,v< -Z);
function decking(u,v,w,d){
  box(u,F-.22,v,w,.17,d,oak);
  for(let j=0;j<10;j++)box(u,F-.047,v+(j-4.5)*d/10,w,.047,d/10-.012,j%2?0x996948:0xab7955);
  box(u,H+.21,v,w,.15,d,oak);
}
decking(0,0,7.6,5.12);
decking(1.2,-3.49,2.78,1.87);
decking(4.66,-.53,1.76,2.69);
const plan=[[-X,Z],[X,Z],[X,.66],[5.32,.66],[5.32,-1.74],[X,-1.74],[X,-Z],[2.4,-Z],[2.4,-4.23],[0,-4.23],[0,-Z],[-X,-Z]];
for(const [i,[u,v]] of plan.entries()){
  const [a,c]=plan[(i+1)%plan.length],len=Math.hypot(a-u,c-v),side=a===u;
  const point=(t,y,out=0)=>[u+(a-u)*t-(c-v)*out/len,y,v+(c-v)*t+(a-u)*out/len];
  const rail=(from,to,y,r,color)=>bar(point(from,y),point(to,y),r,color);
  const n=Math.ceil(len/.364);
  for(const [lo,hi] of i===0?[[0,.8],[.94,1]]:[[0,1]]){
    rail(lo,hi,F+.15,.082,red);
    rail(lo,hi,F+.72,.078,red);
    if(v===-4.23)rail(lo,hi,F+.43,.043,oak);
    for(let j=0;j<=n;j++){
      const t=j/n;if(t<lo||t>hi)continue;
      bar(point(t,F),point(t,F+.73),.058,red);
      if(v!==-4.23){
        const r=.103/len;
        quad(point(t-r,F+.54,.065),point(t,F+.42,.065),point(t+r,F+.54,.065),point(t,F+.67,.065),teal);
        bar(point(t-r,F+.63),point(t+r,F+.63),.043,green);
      }
    }
  }
  const block=(t,y,d,w,h,l,col)=>{
    const [x,,z]=point(t,y,d);box(x,y,z,side?l:w,h,side?w:l,col);
  };
  block(.5,H-.21,0,len+.2,.65,.3,green);
  for(const [j,col] of [red,teal,gold,green].entries())block(.5,H-.22+j*.18,.19+.09*j,len+.37,j===2?.04:.085,.157,col);
  const bays=Math.ceil(len/1.24);
  for(let j=0;j<bays;j++){
    const t=j/bays;
    for(let k=0;k<3;k++){
      block(t,H-.15+k*.25,.165+k*.22,.21,.22,.43,green);
      block(t,H+.013+k*.25,.165+k*.22,.38+k*.18,.067,.38,k===1?red:teal);
      block(t,H-.096+k*.25,.39+k*.22,.11,.076,.024,gold);
    }
  }
}
// Intersect the two projecting hip-and-gable wings with the main ridge.
function roof(cx,cz,axis,half,depth,e,peak){
  const starts=b.buckets.map(q=>q.pos.length);
  templeRoof({b,bar,tile,small:false,X:axis?depth-.98:half-.99,Z:axis?half-.99:depth-.98,
    H,E:e,green,oak,rafters:Math.round(half*7)},axis,half,depth,peak);
  for(const [i,q] of b.buckets.entries())for(let j=starts[i];j<q.pos.length;j+=3){
    q.pos[j]+=cx;q.pos[j+2]+=cz;
  }
}
roof(0,0,false,5.05,3.77,E,12.79);
roof(1.2,-2.32,true,3.32,2.42,E-.07,12.53);
roof(3.28,-.54,false,3.37,2.54,E-.13,12.36);
for(const [u,v,axis,w] of [[0,0,false,2.14],[1.2,-2.32,true,.41],[3.28,-.54,false,.46]]){
  for(const side of both){
    const a=u+(axis?0:side*w),c=v+(axis?side*w:0);
    const y=axis?12.52:u?12.35:12.78;
    bar([a,y,c],[a,y+.48,c],.124,cream);
  }
}
for(let i=0;i<3;i++){
  const r=.272-.056*i;
  addPolyFrustum(b,{cx:0,cz:0,y0:12.89+i*.24,y1:13.06+i*.24,r0:r*.57,r1:r,sides:12,hex:slate});
  addPolyFrustum(b,{cx:0,cz:0,y0:13.06+i*.24,y1:13.16+i*.24,r0:r,r1:r*.51,sides:12,hex:slate});
}
bar([0,13.55,0],[0,13.93,0],.036,ink);
box(0,H-.59,Z+.72,2.56,.66,.09,ink);
for(const y of [H-.57,H+.015])box(0,y,Z+.77,2.5,.037,.036,gold);
quad([-1.22,H-.53,Z+.774],[1.22,H-.53,Z+.774],[1.22,H+.01,Z+.774],[-1.22,H+.01,Z+.774],0xffffff,2);
function finish(doc){
  const [body,roof,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const wash=body.getAttribute('TEXCOORD_0'),pos=body.getAttribute('POSITION'),color=body.getAttribute('COLOR_0');
  // Third row for the green brackets so amber stone lighting does not
  // turn the entire under-eave brown.
  const tex=body.getMaterial().getEmissiveTexture(),src=PNG.sync.read(tex.getImage());
  const ramp=new PNG({width:128,height:4});
  ramp.data.set(src.data);
  for(let i=0;i<128;i++){
    const t=src.data[4*i];
    ramp.data.set([.27*t,t,.96*t,255],(256+i)*4);
  }
  ramp.data.copyWithin(384*4,256*4,384*4);
  tex.setImage(PNG.sync.write(ramp));
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),[r,g]=color.getElement(i,[]);
    const lamp=Math.exp(-Math.abs(Math.abs(x)-3.6)*.91);
    const power=y<B?.11+.21*lamp:y<F?.28+.35*lamp:y<H-.25?.72-.18*(y-F):.43;
    wash.setElement(i,[Math.min(.97,Math.max(.008,power*Math.max(r,g))),g>r*1.2?5/8:r>g*1.6?3/8:1/8]);
  }
  body.getMaterial().setEmissiveFactor([.73,.63,.46]);
  roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.105,.12,.153]);
  sign.getMaterial().setEmissiveFactor([.78,.68,.5]);
  for(const mesh of [body,roof,sign]){
    const position=mesh.getAttribute('POSITION');
    for(let i=0;i<position.getCount();i++){
      const p=position.getElement(i,[]);p[0]+=offset;position.setElement(i,p);
    }
  }
}
const stats=await writeTemple({id,b,uv,F,labels:['亭柳隨花訪'],finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:10,kr:1,est:1});
world.landmarkDemY[id]=63.89;
const coll=[[-3.04,4.9,-2.65,2.65,B],[.55,3.95,-4.59,-2.65,B+.2],[4.87,6.62,-2.07,1.23,B],
  [1.15,5.43,2.59,7.15,B-.065],[2.27,4.86,2.64,4.35,B+1.2],
  ...Array.from({length:5},(_,i)=>[2.78,4.42,4.34+i*.33,4.67+i*.33,B+(5-i)*.205]),
  [-3,-2.39,-2.56,2.56,F,angle,B],[-.39,1.95,-2.56,2.56,F,angle,B],
  [-2.39,-.39,-2.56,2.56,h,angle,B+2.23],[1.95,4.8,-2.56,2.56,h,angle,F-.22]];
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
  notes:'Original model by scripts/gen-banghwasuryujeong.mjs. OSM contributors (ODbL), KR building tile 7,61. Reference https://ko.wikipedia.org/wiki/수원_방화수류정 and Commons photos named in generator. Approximate platform and roof geometry, rebuilt lettering and lighting. No photo pixels.'},null,2)+'\n');

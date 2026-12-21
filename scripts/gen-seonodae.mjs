// West Crossbow Platform. KR 5,63 #58, Commons Seonodae_20081002.JPG.
// +Z faces the command post. The tread and wall sections are estimates.
import fs from 'node:fs';
import {PNG} from 'pngjs';
import {addBox,addQuad,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {finishBrickTower} from './lib/hwaseong-brick.mjs';
import {writeTemple} from './lib/sansa-halls.mjs';

const id='suwon-seonodae',name='수원 화성 서노대',title='Seonodae West Crossbow Platform, Suwon Hwaseong';
const x=2823.6,z=31701.1,angle=1.405;
const b=createHeritageBuilder({waterOpts:{rough:.91,metal:0}}),uv=[],brickUV=[],lights=[];
const {PI,sin,cos,tan}=Math,half=tan(PI/8),base=2.56,top=2.09,F=2.31;
const stone=0xbcb4a4,ash=0xa89f8d,dark=0x58544c;
const box=(...args)=>addBox(b,...args);
const quad=(...args)=>addQuad(b,...args);
function point(i,u,y,r){
  const a=i*PI/4;
  return [u*cos(a)+r*sin(a),y,r*cos(a)-u*sin(a)];
}
function brick(i,coords){
  if(!quad(...coords.map(c=>point(i,...c)),0xffffff,2))return;
  for(const [u,y,r] of coords){
    brickUV.push((u+i*1.78)/4.55,y/2.32);
    lights.push((i+.5+u/(2*r*half))/8,.04+y*.21);
  }
}
// Each of the eight faces has a stone plinth, battered brick courses,
// granite quoins, and a parapet with a splayed sight opening.
for(let i=0;i<8;i++){
  const p=(...a)=>point(i,...a);
  const slab=(l,r,y,h,inset,out,col)=>{
    const a=p(l,y,out),d=p(r,y,out),e=p(r,h,out),f=p(l,h,out);
    const g=p(l,y,inset),k=p(r,y,inset),m=p(r,h,inset),n=p(l,h,inset);
    quad(a,d,e,f,col);quad(e,f,n,m,col);quad(g,k,m,n,col);
    quad(a,f,n,g,col);quad(d,k,m,e,col);
  };
  for(let row=0;row<5;row++){
    const y=.31-row*.32,w=(base+.045)*half;
    for(let j=0;j<3;j++){
      const u=(j-1)*2*w/3;
      slab(u-w/3+.003,u+w/3-.003,y-.315,y,base-.13,base+.045,(i+row+j)%3?stone:ash);
    }
  }
  const radius=y=>base+(top-base)*(y-.31)/(F-.31);
  brick(i,[[-base*half,.29,base],[base*half,.29,base],[top*half,F,top],[-top*half,F,top]]);
  for(let j=0;j<8;j++){
    const y=.31+j*.25,h=y+.244;
    for(const s of [-1,1]){
      const q=(t,y,d)=>{const r=radius(y)+d;return p(s*(r*half-t),y,r);};
      const a=q(0,y,.023),d=q(.105,y,.023),e=q(.105,h,.023),f=q(0,h,.023);
      const col=(j+i)%3?stone:ash;
      quad(a,d,e,f,col);quad(d,e,q(.105,h,-.01),q(.105,y,-.01),col);
      quad(f,e,q(.105,h,-.01),q(0,h,-.01),col);
    }
  }
  const w=top*half,inner=top-.36,high=F+1.04;
  function parapet(s,opening,y,h){
    const l=opening;
    for(const t of [top,inner]){
      const u=s*Math.min(l,t*half),v=s*t*half;
      brick(i,[[u,y,t],[v,y,t],[v,h,t],[u,h,t]]);
    }
    const a=p(s*l,h,top),d=p(s*w,h,top),e=p(s*inner*half,h,inner),f=p(s*l,h,inner);
    if(!opening)return;
    quad(a,f,p(s*l,y,inner),p(s*l,y,top),dark);
    const cap=h+.055;
    const pts=[p(s*l,cap,top+.036),p(s*(top+.036)*half,cap,top+.036),
      p(s*(inner-.025)*half,cap,inner-.025),p(s*l,cap,inner-.025)];
    if(quad(...pts,0xffffff,1))for(const [x,,z] of pts)uv.push(x*1.4,z*1.4);
    for(let j=0;j<4;j++){
      if(j===1)continue;
      const u=pts[j],v=pts[(j+1)%4];
      quad(u,v,[v[0],h-.003,v[2]],[u[0],h-.003,u[2]],dark);
    }
  }
  for(const s of [-1,1]){
    if(i){
      parapet(s,0,F,F+.52);
      quad(p(0,F+.52,top),p(s*.146,F+.52,top),p(s*.146,F+.52,inner),p(0,F+.52,inner),dark);
    }
    parapet(s,i?.146:.61,i?F+.52:F,high);
  }
  // Paving is clipped to the octagon and meets the stair head.
  for(let j=0;j<4;j++){
    const r0=.02+j*(top-.02)/4,r1=.02+(j+1)*(top-.02)/4;
    for(let k=0;k<=j;k++){
      const a=half*(2*k/(j+1)-1),d=half*(2*(k+1)/(j+1)-1);
      quad(p(a*r0,F,r0),p(d*r0,F,r0),p(d*r1,F,r1),p(a*r1,F,r1),(k+i+j)%3?ash:stone);
    }
  }
}
box(-.025,.025,F-.05,F,-.025,.025,ash);
// Eleven separate granite treads, each with a shallow projecting nosing.
for(let j=0;j<11;j++){
  const h=F*(j+1)/11,d=top+(11-j)*.244;
  box(-.605,.605,-.36,h-.038,d-.249,d,j%3?stone:ash);
  box(-.609,.609,h-.039,h,d-.245,d+.012,0xcfc6b5);
  // A narrow shadow line under each projecting stone lip.
  box(-.603,.603,h-.05,h-.039,d-.02,d+.001,0x655e56);
}
function finish(doc){
  const {body,roof}=finishBrickTower(doc,brickUV,lights);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,v]=pos.getElement(i,[]),[r]=body.getAttribute('COLOR_0').getElement(i,[]);
    const gain=v>top&&Math.abs(u)<.63?(.17+.22*Math.max(0,1-Math.abs(y/.21-Math.round(y/.21))*5)):y<0?.06:y<F?.3:.215;
    wash.setElement(i,[Math.max(.012,gain*r),247/256]);
  }
  // Replace the hall kit's roof tile with coarse stone coping.
  const png=new PNG({width:256,height:256});
  let seed=422;
  for(let i=0;i<65536;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const t=100+(seed>>>26);
    png.data.set([t+4,t+2,t,255],i*4);
  }
  const mat=roof.getMaterial().setName('Granite coping');
  const tex=mat.getBaseColorTexture().setName('Granite').setImage(PNG.sync.write(png));
  mat.setEmissiveTexture(tex).setEmissiveFactor([.18,.135,.09]);
}
const stats=await writeTemple({id,b,uv,F,labels:[''],finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:5,kr:1,est:1});
world.landmarkDemY[id]=139.86;
const pts=Array.from({length:8},(_,i)=>{const [x,,z]=point(i,2.61*half,0,2.61);return [+x.toFixed(3),+z.toFixed(3)];});
const coll=[{pts,h},[-.61,.61,2.58,4.79,F]];
upsert(catalog.meta,{id,r:6,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,groundOffset:[4.7,.78,0],ry:angle,coll,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,5,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Original geometry and textures by scripts/gen-seonodae.mjs. Tile 5,63 #58 (OSM contributors, ODbL). References https://en.wikipedia.org/wiki/Hwaseong_Fortress and Commons Seonodae_20081002.JPG. Estimated heights, steps, parapet and lighting. Exterior collision only.'},null,2)+'\n');

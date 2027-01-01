// KT Gwanghwamun Building East in Cheongjin-dong. D Tower next door: d-tower.mjs.
// Plans, floors and heights follow OpenStreetMap. Window grids, colours,
// block heights and the roof plant are estimates from photographs.
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from './namsan-hotels.mjs';
import { kit } from './severance-towers.mjs';

const {min,max,floor,round,hypot}=Math;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const ink=c=>c.map(v=>min(255,max(0,round(v))));
const pair=(day,night)=>[ink(day),ink(night)];
function triangles(points,fn) {
  for(const t of ShapeUtils.triangulateShape(points.map(p=>new Vector2(...p)),[]))fn(...t.map(i=>points[i]));
}
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const each=(ring,strip,fn)=>ring.forEach((p,i)=>{const s=strip(p,ring[(i+1)%ring.length]);fn(s,s.length,i);});

export async function kteast(site) {
  const k=kit(site), {cell,uv,png,strip,roof,box,tiled,world,detail,face}=k, {x,z}=site;
  // Clear double skin: 12 m by one floor. Blinds and floor edges show through.
  for(let n=0;n<4;n++)cell('skin'+n,(n%2)*128,floor(n/2)*52,124,50,(u,v,i,j)=>{
    const bay=floor(i/13), mull=i%13===0, slab=j<4, blind=hash(bay+n*17,2)>.55?.2+.6*hash(bay,n+4):0;
    let day=mix([176,204,218],[128,160,180],v);
    if(v<blind)day=mix(day,[226,230,228],.6);
    if(slab)day=[222,228,230];
    const lit=hash(floor(bay/2)+n*7,60)>.42;
    return pair(mull?mix(day,[236,240,242],.75):day,mull||slab?[20,22,24]:lit?mix([238,232,212],[150,144,126],v):[12,16,22]);
  });
  cell('lobby',256,0,124,96,(u,v,i,j)=>{
    const post=i%16<1||j%32<1;
    return pair(post?[190,198,202]:mix([132,158,170],[84,106,116],v),post?[24,24,24]:mix([244,220,172],[176,140,92],v));
  });
  cell('roof',384,0,100,60,(u,v,i,j)=>{
    const slat=i%6<1||j%20<1;                       // solar panels and a pale terrace
    return pair(slat?[176,182,186]:mix([58,70,92],[70,84,108],hash(i>>3,j>>3)),[4,4,5]);
  });
  const {ground:g,foot,head,top,outline,core}=site, ring=outline.map(world), storey=(head-foot)/23;
  each(ring,strip,(s,l)=>{
    tiled(s,0,l,foot,head,0,(a,b)=>'skin'+floor(hash(round(a)+round(x),round(b*3))*4),12,storey);
    box(s,0,l,foot-.7,foot,-.6,.12,'light');
    s.cap(0,l,foot-.7,-.6,-2.4,uv('soffit'));
    box(s,0,l,head,head+1.1,-.2,.05,'line');
    // Slim glass fins run past the wall at every corner of the slabs.
    if(l>6)for(const e of [0,l-.18])box(s,e,e+.18,foot-.4,head+2.2,.05,.75,'line');
    detail(()=>{for(let a=3;a<l-1;a+=3)box(s,a-.05,a+.05,foot,head,.01,.32,'line');});
  });
  // Underside of the raised floors.
  const flat=(pts,y,name,down)=>{
    const up=[];triangles(pts,(a,b,c)=>up.push([a,b,c]));
    for(const t of up)face((down?t:[...t].reverse()).map(([u,v])=>[u,y,v]),uv(name).slice(0,3));
  };
  flat(ring,foot-.7,'soffit',true);
  roof(ring,head,uv('roof').slice(0,3));
  // Open ground floor: columns 11.5 m tall and a clear lobby.
  each(core.map(world),strip,(s,l)=>{tiled(s,0,l,g-4,foot-.7,0,'lobby',12,(foot-g+3.3));});
  for(const [u,v] of site.columns.map(world)) {
    const q=Array.from({length:8},(_,i)=>[u+.55*Math.cos(i*Math.PI/4),v+.55*Math.sin(i*Math.PI/4)]);
    each(q,strip,(s,l)=>s.surface(0,l,g-4,foot-.7,0,uv('light')));
  }
  // Floating roof plates over the two slabs, carried on posts over the terrace.
  for(const [x0,z0,x1,z1] of site.plates) {
    const plate=rect(x0,z0,x1,z1).map(world);
    each(plate,strip,(s,l)=>s.surface(0,l,top-.45,top,0,uv('light')));
    roof(plate,top,uv('roof').slice(0,3)); flat(plate,top-.45,'light',true);
    const pent=rect(x0+4,z0+5,x1-4,z1-5).map(world);
    each(pent,strip,(s,l)=>{tiled(s,0,l,head,top-1.6,0,()=>'skin1',12,storey);});
    roof(pent,top-1.6,uv('pale').slice(0,3));
    each(rect(x0+1.6,z0+1.6,x1-1.6,z1-1.6).map(world),strip,(s,l)=>{for(let a=0;a<l-3;a+=9)box(s,a,a+.24,head,top-.45,-.24,0,'line');});
  }
  const asset=await pack(k,png);
  return {asset,coll:[{pts:outline,low:foot-.7,h:head},{pts:core,low:g-3,h:foot}]};
}

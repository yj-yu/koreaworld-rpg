// D Tower and KT Gwanghwamun Building East in Cheongjin-dong.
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

export async function dtower(site) {
  const k=kit(site,[['copper',[150,96,70]]]), {cell,uv,png,strip,roof,box,tiled,world,detail}=k;
  // Metal skin with square windows: 12.6 m by one 4.2 m floor, two rows a floor.
  const skin=(name,X,Y,wall,shade,n)=>cell(name,X,Y,124,46,(u,v,i,j)=>{
    const c=floor(i/20),r=floor(j/21), a=i%20,b=j%21, open=a>4&&a<15&&b>4&&b<15;
    const seam=a===0||b===0, edge=a===5||b===5;
    const glass=mix([150,164,176],[90,104,118],hash(c+n*9,r+n)), lit=hash(floor(c/2)+n*5,n+31)>.5;
    const day=open?(edge?mix(wall,[20,18,16],.75):glass):mix(wall,shade,hash(c+n*3,r+7)).map(q=>q*(seam?.78:1));
    return pair(day,open&&!edge?(lit?[232,206,156]:[9,11,16]):[5,4,4]);
  });
  for(let n=0;n<2;n++){
    skin('dark'+n,0,n*48,[84,76,72],[96,87,81],n);
    skin('tan'+n,128,n*48,[190,152,120],[204,166,132],n+4);
    cell('glass'+n,256,n*48,124,46,(u,v,i,j)=>{
      const mull=i%10===0||j%23<2, day=mix([176,192,206],[122,142,160],v), dim=hash(floor(i/10)+n*13,floor(j/23));
      return pair(mull?[212,212,208]:mix(day,[206,214,218],dim*.4),mull?[10,11,13]:hash(floor(i/20)+n,40)>.5?mix([228,218,190],[136,124,98],v):[9,12,18]);
    });
  }
  cell('louvre',384,0,124,46,(u,v,i,j)=>pair(j%8<4?[196,188,178]:[104,98,92],[5,5,5]));
  // Street floors: copper bands and shop glass, 12 m by 5.3 m.
  for(let n=0;n<2;n++)cell('shop'+n,384,48+n*50,124,48,(u,v,i,j)=>{
    const band=j>35, post=i%31<3, copper=mix([134,78,54],[158,98,68],hash(floor(i/31)+n*4,3)).map(q=>q*(j===36||i%31===0?.7:1));
    const glass=mix([88,104,112],[46,56,62],v);
    return pair(band||post?copper:i%31===17?[70,72,74]:glass,band||post?[14,9,6]:mix([240,208,150],[150,112,70],v*.8+.2*hash(floor(i/14),n)));
  });
  cell('roof',0,100,80,48,(u,v,i,j)=>pair(mix([140,138,132],[156,154,148],hash(i>>2,j>>2)),[4,4,4]));
  const g=site.ground, base=g+16;
  const wrap=(ring,y,Y,name,h)=>each(ring,strip,(s,l)=>tiled(s,0,l,y,Y,0,name,12.6,h));
  // Podium. The street floor below 5 m belongs to the shops of the city tile.
  const five=site.five.map(world), three=site.three.map(world);
  for(const [ring,top] of [[five,base],[three,g+10.4]]) {
    wrap(ring,g+5,top,(a,b)=>'shop'+(hash(round(a),round(b))>.5?1:0),(top-g-5)/(top===base?2:1));
    each(ring,strip,(s,l)=>{box(s,0,l,top,top+1.05,-.3,.12,'copper');box(s,0,l,g+4.7,g+5.15,-.1,.35,'copper');});
    roof(ring,top+.02,uv('roof').slice(0,3));
  }
  // Two towers of three stacked blocks. A dark joint and a small shift part the blocks.
  for(const {plan:[x0,z0,x1,z1],order} of site.towers) {
    let y=base;
    order.forEach(([name,h,ox,oz],n)=>{
      const ring=rect(x0+ox,z0+oz,x1+ox,z1+oz).map(world), foot=y+(n?.7:2.6);
      wrap(rect(x0+.9,z0+.9,x1-.9,z1-.9).map(world),y-.05,foot,()=>'glass0',4.2);
      each(ring,strip,(s,l)=>{
        s.cap(0,l,foot,0,-2,uv('soffit'));
        const sky=name==='glass', top=y+h;
        tiled(s,0,l,foot,sky?top-6.4:top,0,(a,b)=>name+(hash(round(a)+n,round(b))>.5?1:0),12.6,4.2);
        if(sky)tiled(s,0,l,top-6.4,top,0,'louvre',12.6,3.2);
        box(s,0,l,top-.25,top+.02,-.4,.1,sky?'pale':name==='tan'?'copper':'dark');
        detail(()=>{for(const e of [0,l-.3])box(s,e,e+.3,foot,top-.25,-.02,.09,sky?'pale':name==='tan'?'copper':'dark');});
      });
      roof(ring,y+h,uv('roof').slice(0,3));
      y+=h;
    });
  }
  const asset=await pack(k,png);
  return {asset,coll:[
    {pts:site.five,low:g-3,h:base},{pts:site.three,low:g-3,h:g+10.4},
    ...site.towers.map(({plan})=>({pts:rect(...plan),low:base-1,h:g+105.5})),
  ]};
}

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

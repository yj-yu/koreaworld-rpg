// KR building -17,33 #5, OSM contributors (ODbL). Local Z follows the tracks.
// Commons File:Gwangmyeong_Station_Korail_20170909.JPG and File:광명역_주차타워측면.jpg
// for the arch and ends, File:광명역_B환승주차장_측면에서_바라본_야경_2025년_12월_야경.jpg
// for the white lamps and forked canopy frames. Exterior only, estimated elevations.
import fs from 'node:fs';
import { createHeritageBuilder, exportHeritageGlb, addBox, addQuad, addStrut, BUCKET } from './lib/heritage-park-kit.mjs';

const id='gwangmyeong-ktx', name='광명역 KTX 역사', title='Gwangmyeong KTX Station';
const x=-8227,z=16654,ry=-Math.atan2(121.4,280.9);
const b=createHeritageBuilder({emissive:[.85,.79,.63]});
const steel=0xc6cdd0, white=0xe0dfd7, grey=0x536574, concrete=0x969595;
const glass=BUCKET.WATER, lamp=BUCKET.GLOW;
const box=(...args)=>addBox(b,...args);
const beam=(p,q,r=.12,color=steel)=>addStrut(b,p,q,r,color,0);
const panel=(...args)=>addQuad(b,...args);
const arch=u=>34-14*(u/33)**2;
const wing=u=>20-.5*(u-33)+.046*(u-33)**2;
const roof=u=>Math.abs(u)<=33?arch(u):wing(Math.abs(u));
const span=[-49,-45,-41,-37,...Array.from({length:23},(_,i)=>3*i-33),37,41,45,49];
const coll=[[-41,41,-152,152,20],[-32,32,-152,152,27],[-21,21,-152,152,32],[-11,11,-152,152,34]];
box(-41,41,-14,13,-152,152,concrete);
// Barrel vault with clerestory strips and folded side canopies.
for(let j=1;j<span.length;j++){
  const a=span[j-1],c=span[j], ha=roof(a),hc=roof(c);
  const sky=Math.abs(a+c)<17;
  panel([a,ha,-154],[a,ha,154],[c,hc,154],[c,hc,-154],
    sky?0x82abba:j%2?0xc2c8cb:0xb1bbc0,sky?glass:0);
  panel([a,ha-.38,-154],[c,hc-.38,-154],[c,hc-.38,154],[a,ha-.38,154],white);
  beam([a,ha,-154],[a,ha,154],.11,white);
  for(const side of [-1,1]){
    const end=side*154;
    panel([a,ha,end],[c,hc,end],[c,hc-.38,end],[a,ha-.38,end],white);
    if(Math.abs(a+c)>66)continue;
    const p=[a,ha-.4,side*153],q=[c,hc-.4,side*153];
    const r=[a,ha-1.7,side*153],s=[c,hc-1.7,side*153];
    beam(p,q,.19,white); beam(r,s,.16,white);
    beam(j%2?p:r,j%2?s:q,.095,white);
    const v=side*152.12;
    const pane=[[a,12.5,v],[c,12.5,v],[c,hc-.4,v],[a,ha-.4,v]];
    panel(...(side>0?pane:pane.reverse()),j%3?0x54778b:0x688595,glass);
    beam([a,11,v+side*.26],[a,ha-1,v+side*.26],.105,white);
    const h=Math.min(ha,hc)-2;
    if(j%4!==0) box(a+.13,c-.13,14,15.55,v-.08,v+.08,0xffe9be,lamp);
    if(h>19) box(a+.2,c-.2,18,18.28,v-.08,v+.08,0xbdd1d6,lamp);
  }
}
for(const side of [-1,1]){
  // Transverse curtain wall, framed corners and the bridge level.
  const v=side*152.45;
  for(let y=12;y<33;y+=1.65){
    const w=Math.min(33,33*Math.sqrt((34-y)/14));
    beam([-w,y,v],[w,y,v],.095,steel);
  }
  for(const edge of [-1,1]){
    const lo=edge*33,hi=edge*41;
    box(lo,hi,12,18.4,v-.25,v+.25,0x426379,glass);
    beam([lo,-10,v],[lo,19.6,v],.27,white);
    beam([hi,18.4,v],[edge*48,21.9,side*153.5],.17,white);
    beam([hi,-10,v],[hi,18.4,v],.27,white);
  }
  box(-40,40,-13,10.48,v-.23,v+.23,0x3a5365,glass);
  for(let u=-40;u<=40;u+=4) beam([u,-13,v+side*.26],[u,10.5,v+side*.26],.105,white);
  box(-41,41,10.5,11.3,v-.3,v+.3,grey);
  box(-31,31,10.1,10.4,v-.38,v+.38,0xffefd4,lamp);
  // Heights at 30 m intervals across each kerb, relative to the station centre.
  const grade=side<0?[5.8,3.9,4,2.1,0,2.4,6.3,9.9,12.4,13.4,13.8]:[.7,.5,-.4,-1,2,5.7,9.3,10.3,12.5,14.6,13.9];
  const wall=side*41;
  const post=side*45;
  const outside=side*41.35;
  box(wall-.15,wall+.15,-8,18.4,-152,152,0x3c6275,glass);
  for(let i=0;i<=40;i++){
    const d=-150+i*7.5;
    const ground=grade[Math.floor(i/4)]-2;
    box(outside-.1,outside+.1,ground,18.5,d-.09,d+.09,steel);
    if(i%2===0){
      beam([post,-14,d],[post,16,d],.28,white);
      beam([post,14,d],[side*48,roof(48)-.4,d],.19,white);
      beam([post,14,d],[side*39,roof(39)-.4,d],.18,white);
      for(let w=33;w<49;w+=4) {
        beam([side*w,wing(w)-.68,d],[side*(w+4),wing(w+4)-.68,d],.16,steel);
      }
      box(post-.48,post+.48,19.65,19.84,d+1,d+2.8,0xfff9e2,lamp);
      coll.push([post-.34,post+.34,d-.33,d+.33,16]);
    }
    if(i===40)continue;
    const gate=[4,13,25,34].find(k=>i===k || i===k+1);
    const t=((gate??i)+(gate?1:.5))/4, k=Math.floor(t);
    const floor=grade[k]+(grade[k+1]-grade[k])*(t-k);
    const u=side*41.22;
    box(u-.045,u+.045,floor-5,floor+.24,d,d+7.5,concrete);
    box(u-.05,u+.05,floor+.4,floor+(gate?3.1:2.45),d+.25,d+7.25,
      gate?0xffecc3:i%3?0xc7d5d6:0x60829b,gate||i%3?lamp:glass);
    if(floor<9)box(u-.05,u+.05,13.65,15.1,d+.25,d+7.25,i%4?0xffdeaa:0x718997,i%4?lamp:glass);
    if(gate){
      for(let j=0;j<3;j++){
        const door=d+j*2.5;
        box(side*41.43,side*41.53,floor-.5,floor+3.15,door+.12,door+.21,white);
        box(side*41.4,side*41.55,floor+.22,floor+.45,door+.15,door+2.45,grey);
        box(side*41.45,side*41.64,floor+1,floor+1.65,door+.46,door+.52,grey);
      }
      box(side*41.1,side*41.8,floor-3,floor+.24,d,d+7.5,concrete);
      box(side*41.4,side*41.55,floor+2.63,floor+2.78,d,d+7.5,grey);
      box(wall,side*44.7,floor+3.25,floor+3.55,d,d+7.5,white);
      box(side*44.5,side*44.75,floor+3.15,floor+3.3,d,d+7.5,0xfff4d8,lamp);
    }
    for(let k=1;k<=2;k++)box(outside-.06,outside+.06,floor,18.35,d+2.5*k-.06,d+2.5*k+.06,grey);
  }
  for(const y of [7,12,16,18.2])box(outside-.12,outside+.12,y,y+.21,-152,152,steel);
}
const glb='models/heroes/'+id+'.glb';
const stats=await exportHeritageGlb(b,{prefix:id,outPath:'public/'+glb});
console.log(stats);
const read = f => JSON.parse(fs.readFileSync('public/' + f));
const world = read('data/world-static.json'), catalog = read('data/landmarks-meta.json');
const trees = read('data/landmark-tree-clear.json'), en = read('i18n/en.json');
const O = read('chunks/manifest.json').origin;
const ll = (x,z) => [+(O.lat-z/O.kz).toFixed(7), +(O.lon+x/O.kx).toFixed(7)];
const [lat,lon]=ll(x,z);
const outline=[[-46,-153],[46,-153],[46,153],[-46,153]];
const demY=8.43;
const exclusionPoly=outline.map(([u,v])=>ll(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)));
const upsert=(arr,item)=>{const i=arr.findIndex(a=>a.id===id); if(i<0)arr.push(item);else arr[i]=item;};
upsert(world.heroLandmarks,{id,name,gu:'경기 광명시',lat,lon,h:+stats.maxY.toFixed(2),exclusionRadius:110,exclusionPoly,kr:1,est:1});
world.landmarkDemY[id]=demY;
upsert(catalog.meta,{id,r:165,far:false,near:2200,pre:400,ev:700,approxDims:true,approxFacade:true,emissiveNight:.72,glb,ry,coll,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,115,comment]);
for(const [key,value] of [[name,title],['경기 광명시','Gwangmyeong, Gyeonggi']]) if (!en[key]) {
  const file='public/i18n/en.json';
  const raw=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,raw.trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(key)+': '+JSON.stringify(value)+'\n}\n');
}
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
  origin:[lon,lat],notes:'Original procedural railway station by scripts/gen-gwangmyeong-ktx.mjs. References listed in the generator. Placement from OpenStreetMap contributors (ODbL), estimated dimensions, exterior and lighting. No logos.'},null,2)+'\n');
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+ '\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

// Reference elevations: Commons files 경주 황복사지 삼층석탑.jpg,
// Thirteen Stone Pagoda of Jeonghyesa Site.jpg, Baekjangam Samcheungseoktap 0127.jpg,
// 수마노탑.jpg. Original geometry only. Dimensions, relief, orientation and lighting
// estimated. Coordinates from Korean Wikipedia site entries and Wikidata Q12589954.
// Shift Hwangboksa 10.5 m off the road and Sumanotap 5.3 m clear of a stock building.
import fs from 'node:fs';
import { finishStone } from './lib/stone-grain.mjs';
import { NodeIO } from '@gltf-transform/core';
import { addBox, addPolyFrustum, addQuad, addStrut, createHeritageBuilder, exportHeritageGlb } from './lib/heritage-park-kit.mjs';
import { stoneWash } from './lib/stone-wash.mjs';


const sites=[
  ['gyeongju-hwangboksa-pagoda','경주 황복사지 삼층석탑','Three-story Stone Pagoda at Hwangboksa Temple Site','경북 경주시',35.831975,129.242335,70.87,3.15],
  ['gyeongju-jeonghyesa-pagoda','경주 정혜사지 십삼층석탑','Thirteen-story Stone Pagoda at Jeonghyesa Temple Site','경북 경주시',36.01917,129.15778,95.07,2.4],
  ['namwon-baekjangam-pagoda','남원 실상사 백장암 삼층석탑','Three-story Stone Pagoda at Baekjangam Hermitage of Silsangsa Temple','전북 남원시',35.442937,127.620049,565.75,1.25],
  ['jeongseon-sumanotap','정선 정암사 수마노탑','Sumanotap Pagoda at Jeongamsa Temple','강원 정선군',37.15722,128.90228,1127.82,2.05],
];
const pale=0xc8c1ae, stone=0xa59e90, dark=0x776f61, slate=0x6f7474;
const io=new NodeIO();
for(const [index,[id,name,title,gu,lat,lon,dem,radius]] of sites.entries()){
  const b=createHeritageBuilder();
  let y=0;
  const box=(...a)=>addBox(b,...a);
  const layer=(r,h,color)=>{
    box(-r,r,y,y+h,-r,r,color,0,{bottom:true});
    y+=h;
  };
  const sides=fn=>{
    for(let i=0;i<4;i++) fn((u,h,d)=>[[u,h,d],[d,h,-u],[-u,h,-d],[-d,h,u]][i]);
  };
  function shaft(r,h,panels=1,color=stone){
    const start=y;
    layer(r,h,color);
    box(-r-.006,r+.006,y-h*.08,y,-r-.006,r+.006,0x857c6a);
    box(-r-.004,r+.004,start,start+.034,-r-.004,r+.004,dark);
    sides(p=>{
      for(let j=0;j<=panels;j++){
        const u=(j/panels*2-1)*r*.92;
        addStrut(b,p(u,start,r),p(u,y,r),r*.053,pale);
      }
    });
  }
  function eave(r,top,h,steps=4,finish=stone){
    for(let j=0;j<steps;j++) layer(r*(.61+.32*(j+1)/steps),h*.42/steps,j%2?stone:dark);
    layer(r,h*.16,finish);
    sides(p=>{
      for(let j=-4;j<4;j++){
        const edge=k=>p(k*r/4,y+.14*h*(k/4)**6,r);
        const lower=k=>p(k*r/4,y-.08*h,r);
        const crown=k=>p(k*top/4,y+h*.42,top);
        addQuad(b,lower(j),lower(j+1),edge(j+1),edge(j),finish);
        addQuad(b,edge(j),edge(j+1),crown(j+1),crown(j),finish);
      }
    });
    y+=h*.42;
    box(-top,top,y-.005,y,-top,top,finish);
  }
  function finial(h,r,count){
    const start=y;
    const ring=(lo,hi,a,c,hex)=>addPolyFrustum(b,{y0:start+h*lo,y1:start+h*hi,r0:r*a,r1:r*c,hex,sides:16,capBot:true});
    ring(0,1,.23,.025,0x574f3d);
    for(let j=0;j<count;j++){
      const t=j*.8/count,w=1-.6*j/count;
      ring(t,t+.27/count,w*.5,w,0x736f55);
      ring(t+.27/count,t+.65/count,w,w*.32,0x474d43);
    }
    y+=h;
  }
  box(-radius,radius,-2.4,0,-radius,radius,dark);
  if(index===0){
    layer(3.15,.28,stone); shaft(2.76,.56,4); layer(3,.21,pale);
    shaft(2.08,1.38,3); layer(2.28,.23,pale);
    for(const [r,h,w,cap] of [[1.22,1.59,1.99,.81],[.79,.56,1.6,.65],[.62,.46,1.32,.45]]){
      shaft(r,h,1,pale); eave(w,cap,.79,5);
    }
    layer(.44,.2,stone);
  } else if(index===1){
    layer(2.4,.1,0x938570); layer(1.65,.17,stone);
    // Open central cell, paired jambs and a disproportionate first roof.
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const pier=(x,z,w,d)=>box(x*sx-w,x*sx+w,y,1.94,z*sz-d,z*sz+d,stone);
      pier(.97,.97,.23,.23); pier(.59,.99,.15,.17); pier(.99,.59,.17,.15);
    }
    y=1.94; layer(1.26,.15,pale); eave(1.98,.77,.63,2);
    for(let j=0;j<12;j++){
      layer(.51-j*.025,.085,dark);
      eave(.91-j*.043,.49-j*.024,.17,2);
    }
    layer(.23,.12,stone);
  } else if(index===2){
    layer(1.25,.19,dark); layer(.98,.15,pale);
    for(let j=0;j<3;j++){
      const r=.68-j*.049,h=j===0?1.27:.51,start=y;
      layer(r,h,0x948b75);
      sides(p=>{
        // Simplified paired figure reliefs, with a carved rail upstairs.
        for(const u of j===2?[0]:[-.31,.31]){
          for(let k=0;k<12;k++){
            const outline=t=>p(u+.215*Math.cos(t*Math.PI/6),start+.48*h+.39*h*Math.sin(t*Math.PI/6),r+.003);
            b.pushTri(0,outline(k),outline(k+1),p(u,start+h*.56,r+.095),k%2?pale:stone);
          }
          addStrut(b,p(u,start+.77*h,r+.04),p(u,start+.92*h,r+.04),.09,pale);
        }
        if(j>0) for(const t of [.05,.13]) addStrut(b,p(-r,start+t,r+.02),p(r,start+t,r+.02),.023,pale);
        for(let k=-5;k<=5;k++) addStrut(b,p(k*.11,y-.06,r),p(k*.15,y+.12,r+.25),.036,dark);
      });
      eave(1.13-j*.09,r-.025,.45,2,0x8b8778);
    }
    layer(.36,.16,stone); finial(1.28,.31,5);
  } else {
    for(let j=0;j<6;j++) layer(radius-.1*j,.16,j%2?stone:pale);
    layer(1.28,.18,dark); layer(1.16,.17,slate);
    for(let j=0;j<7;j++){
      const r=.89-.093*j,rows=j===0?15:8-j;
      for(let k=0;k<rows;k++){
        const h=j===0?1.03/15:.086;
        layer(r,h,k%2?slate:0x787b77);
        sides(p=>{
          for(let l=-r+(k%2?.13:.25);l<r;l+=.28)
            addStrut(b,p(l,y-h,r),p(l,y,r),.005,0x484d4b);
          addStrut(b,p(-r,y,r),p(r,y,r),.005,0x555957);
        });
      }
      for(let k=0;k<5;k++) layer(r+.084*(k+1),.046,slate);
      for(let k=0;k<6;k++) layer(r+.43-.09*k,.045,k%2?slate:0x767771);
    }
    layer(.27,.15,stone); finial(9-y,.22,7);
  }
  const glb='models/heroes/'+id+'.glb',outPath='public/'+glb;
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const doc=await io.read(outPath);
  stoneWash(doc,y+.01,radius*1.45,index===3?[.59,.54,.44]:[.38,.337,.27]);
  finishStone(doc);
  await io.write(outPath,doc);
  console.log(id,stats.triangles,y,fs.statSync(outPath).size);
  const manifest={id,kind:'landmark',name:title+' ('+name+')',files:[glb],license:'CC-BY-SA-4.0',
    attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original procedural national treasure from scripts/gen-national-pagodas.mjs. See source for photo references. Approximate site, relief, dimensions and low night wash. No embedded reference image.'};
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify(manifest,null,2)+'\n');
  sites[index]={id,name,title,gu,lat,lon,dem,radius,glb,h:+y.toFixed(3)};
}
if(process.argv.includes('--register')){
  const data='public/data/';
  const read=file=>JSON.parse(fs.readFileSync(data+file+'.json'));
  const world=read('world-static'),catalog=read('landmarks-meta'),trees=read('landmark-tree-clear');
  const file='public/i18n/en.json';
  let en=fs.readFileSync(file,'utf8');
  const put=(list,item)=>{const i=list.findIndex(m=>m.id===item.id);if(i<0)list.push(item);else list[i]=item;};
  for(const {id,name,title,gu,lat,lon,dem,radius:r,glb,h} of sites){
    put(world.heroLandmarks,{id,name,gu,lat,lon,h,exclusionRadius:r+1,kr:1,est:1});
    world.landmarkDemY[id]=dem;
    put(catalog.meta,{id,r:r+1,far:false,near:570,pre:130,ev:250,approxFacade:true,approxDims:true,emissiveNight:.8,glb,ry:0,coll:[[-r,r,-r,r,h]],yOff:0});
    const comment='지방 랜드마크 '+name;
    trees.circles=trees.circles.filter(c=>c[3]!==comment);
    trees.circles.push([lat,lon,r+2,comment]);
    if(!JSON.parse(en)[name]) en=en.trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n';
  }
  fs.writeFileSync(file,en);
  for(const [f,value] of [['world-static',world],['landmark-tree-clear',trees]]) fs.writeFileSync(data+f+'.json',JSON.stringify(value,null,2)+'\n');
  fs.writeFileSync(data+'landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
}

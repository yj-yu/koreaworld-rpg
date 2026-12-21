// Haeundae LCT. KR tile 386,533 records 91 and 109 and tile 386,534 record 0.
// Decimetre outlines from OpenStreetMap contributors. See audit/regional-landmarks/lct.md.
import fs from 'node:fs';
import {ShapeUtils,Vector2} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';
import {createHeritageBuilder,exportHeritageGlb,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';

const read=path=>JSON.parse(fs.readFileSync('public/'+path+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const origin=read('chunks/manifest').origin;
const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];
const towers=[
  {letter:'a',x:193236,z:266862,levels:85,top:339.1,dem:7.17,
    plan:[[-19.9,-31.6],[-6.9,-39.9],[3.7,-23.8],[17.4,-16.4],[36.3,-16.8],[38.1,-2.4],[10.8,2.6],[-1.3,29.1],[-8.2,27.1],[-7.4,25.1],[-15.4,20.8],[-16.2,22.7],[-22.0,18.0],[-6.9,-8.7]]},
  {letter:'b',x:193321,z:266917,levels:83,top:333,dem:12.07,
    plan:[[-27.2,23.8],[-12.7,-1.8],[-24.9,-25.8],[-11.8,-34.2],[-2.7,-19.3],[12.3,-10.5],[29.9,-12.1],[33.0,3.4],[31.9,5.1],[6.7,7.4],[-6.5,35.0],[-26.5,25.8]]},
  {letter:'',x:193390,z:267011,levels:101,top:411.6,dem:12.26,
    plan:[[-23.9,-34.7],[-6.3,-42.3],[3.3,-31.5],[7.7,-14.8],[34.5,-23.4],[44.9,-7.3],[16.6,10.9],[8.3,39.8],[-5.6,40.8],[-7.2,32.7],[-16.8,33.5],[-26.3,24.8],[-13.5,-5.8],[-15.6,-20.9]]},
  {letter:'mall',x:193322,z:266941,top:43.62,dem:10.98,
    plan:[[-86, -46.7],[-107.7,-62.7],[-102.5,-122.8],[-80.5,-122.2],[-23.2,-71.2],[34,-21.1],[18.5,-11],[37.6,27.7],[66.9,25.4],[100.2,39.9],[122.7,64],[128.3,72.5],[2.7,90.3],[-45.3,86.2],[-73.2,46.7]]},
];

// Each apartment has several bays with different curtains. The lowest six
// texture rows represent the first floor above the entrance.
function panes(seed,letter){
  const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const rand=mulberry32(seed);
  for(let row=0;row<85;row++)for(let bay=0;bay<64;bay++){
    const tint=Math.floor(rand()*26),shade=Math.floor(rand()*4);
    const lit=rand()<.12,light=rand()<.82?[250,210,146]:[182,219,255];
    for(let u=0;u<8;u++)for(let v=0;v<6;v++){
      const edge=!u||!v,blind=v>5-shade;
      const k=((511-row*6-v)*512+bay*8+u)*4;
      const c=tint+(blind?15:0);
      day.data.set(edge?[132,156,167,255]:[55+c,89+c,110+c,255],k);
      night.data.set(lit&&!edge?[...light.map(x=>x*(blind?.21:u===4?.33:.75)),255]:[2,5,9,255],k);
    }
  }
  // Reserve four rows above the apartment grid for two lighting swatches.
  for(let i=0;i<2048;i++)night.data.set(i%512<256?
    (letter==='a'?[107,201,255,255]:[178,96,255,255]):[255,218,160,255],i*4);
  return [day,night].map(img=>PNG.sync.write(img,{colorType:2}));
}

async function residence({plan,levels,top,letter},id){
  const b=createHeritageBuilder({emissive:[.78,.82,1],waterOpts:{rough:.32,metal:.23}});
  const uv=[],peak=top-11,base=9,span=(peak-base)/(levels-3);
  const metal=0xb4c3ca,dark=0x293d50;
  // Three projecting wings rise above the recessed roof plant.
  const cap=plan.map(([x,z])=>top-Math.max(0,34-Math.hypot(x,z))*.32);
  let col=0;
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length],len=Math.hypot(u-x,v-z);
    const p=(t,h,d=0)=>[x+t*(u-x)+d*(v-z)/len,h,z+t*(v-z)-d*(u-x)/len];
    const band=(y,h,d,color,mat=0)=>addQuad(b,p(0,y,d),p(0,h,d),p(1,h,d),p(1,y,d),color,mat);
    band(-9,base,0,dark);
    band(1.2,5,.12,i%3?0x698697:0xd4ae76,i%3?0:BUCKET.GLOW);
    band(7.5,base,.17,metal);
    const bays=Math.max(1,Math.round(len/2.53)),left=col/64,right=(col+bays)/64;
    band(base,peak,0,0xffffff,BUCKET.WATER);
    const t=1-((levels-3)*6-.5)/512;
    uv.push(left,1-.5/512,left,t,right,t,right,1-.5/512);
    col+=bays;
    for(const floor of [18,39,60]){
      const h=base+span*floor;
      band(h,h+2.1,.17,dark);
      band(h+2.1,h+2.6,.24,metal);
    }
    const rim=(t,h=0,d=0)=>p(t,cap[i]*(1-t)+cap[(i+1)%cap.length]*t+h,d);
    addQuad(b,p(0,peak),rim(0),rim(1),p(1,peak),0x4a6276);
    addQuad(b,rim(0,-2.8,.24),rim(0,0,.24),rim(1,0,.24),rim(1,-2.8,.24),0x90bde6,BUCKET.GLOW);
    if(len>14){
      // Silver uprights separate the curtain wall from the dark glass returns.
      for(const f of [.07,.93])addStrut(b,p(f,base,.22),rim(f,-.1,.22),.22,metal);
      for(let j=0;j<bays;j++){
        const t=j/bays;
        addStrut(b,p(t,.1,.16),p(t,7.6,.16),.11,metal);
      }
    }
    if(i===(letter==='a'?12:0)){
      for(const t of [.29,.62]){
        const panel=(a,h,d,c,m)=>addQuad(b,p(t,a,d),p(t,h,d),p(t+.085,h,d),p(t+.085,a,d),c,m);
        panel(base,peak,.24,dark,0);
        for(let n=0;n<levels-3;n++){
          const y=base+n*span;
          if(n%21!==18)panel(y+.65,y+1.7,.3,0xd2b589,BUCKET.GLOW);
        }
      }
    }
    for(let j=0;j<bays;j++){
      const f=j/bays;
      addStrut(b,p(f,peak,.09),rim(f,0,.09),.095,metal);
    }
    addStrut(b,p(0,base,.14),rim(0,0,.14),.34,metal);
    b.pushTri(0,p(0,peak),[0,peak,0],p(1,peak),dark);
  }
  addBox(b,-4,5,peak,top-4,-6,2,dark);
  for(const x of [-3,4])for(const z of [-5,1])addBox(b,x-.19,x+.19,top-4,top-.72,z-.19,z+.19,metal);
  addBox(b,-4.7,5.7,top-.72,top-.3,-6.4,2.4,0x657984);
  const file='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:file});
  const io=new NodeIO(),doc=await io.read(file),root=doc.getRoot();
  const pane=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_water'));
  if(pane.getAttribute('POSITION').getCount()*2!==uv.length)throw Error('Incorrect facade UV count');
  pane.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(root.listBuffers()[0]));
  const [day,night]=panes(267011+levels,letter).map(img=>doc.createTexture().setMimeType('image/png').setImage(img));
  pane.getMaterial().setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]);
  const trim=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_glow'));
  const positions=trim.getAttribute('POSITION'),swatches=[];
  for(let i=0;i<positions.getCount();i++){
    const [,y]=positions.getElement(i,[]);
    swatches.push(y>=peak?.25:.75,2/512);
  }
  trim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(swatches)).setBuffer(root.listBuffers()[0]));
  trim.getMaterial().setEmissiveTexture(night);
  await io.write(file,doc);
  console.log(id,stats.triangles,fs.statSync(file).size);
}

// The shared block is a separate map feature (386,533 #122). Most of its
// seaward edge is low. Keep the higher service volumes inland.
async function podium({plan},id){
  const b=createHeritageBuilder({emissive:[.65,.48,.29]});
  const deck=18,coll=[{pts:plan,h:deck}],glass=0x416472,steel=0x84959a,base=0x515452;
  const ring=plan.map(([x,z])=>new Vector2(x,z));
  const roof=plan.map(([x,z])=>[x,deck,z]);
  for(const [a,c,d] of ShapeUtils.triangulateShape(ring,[]))b.pushTri(0,roof[a],roof[d],roof[c],0x92958c);
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length],length=Math.hypot(u-x,v-z);
    const n=Math.ceil(length/4.7);
    const p=(j,y,r=0)=>[x+(u-x)*j/n+(v-z)*r/length,y,z+(v-z)*j/n-(u-x)*r/length];
    const face=(j,k,a,h,r,color,mat=0)=>addQuad(b,p(j,a,r),p(j,h,r),p(k,h,r),p(k,a,r),color,mat);
    face(0,n,-12,deck,0,base);
    for(let j=0;j<n;j++){
      for(let f=0;f<3;f++){
        const y=f*6,lit=(i*31+j*13+f*5)%11<(f===0?6:2);
        face(j+.025,j+.975,y+.3,y+5.26,.09,lit?0x827866:glass,lit?BUCKET.GLOW:0);
        face(j+.482,j+.518,y+.3,y+5.26,.145,steel);
        face(j,j+1,y+5.29,y+5.9,.26,(i+j+f)%3?0x788b91:0x9aa3a0);
      }
      addStrut(b,p(j,-2,.18),p(j,deck,.18),.121,steel);
      addStrut(b,p(j,deck),p(j,deck+1.16),.059,base);
    }
    addStrut(b,p(0,deck+1.16),p(n,deck+1.16),.076,steel);
    // Shade the storefronts facing the promenade.
    if(i>=11){
      addQuad(b,p(0,6),p(n,6),p(n,6,2.4),p(0,6,2.4),0xaab6b9);
      addStrut(b,p(0,6,2.4),p(n,6,2.4),.16,steel);
    }
  }
  for(const [x,z,w,d,h] of [[-53,-31,16,19,43],[-38,-8,20,15,35],[14,31,16,13,29]]){
    coll.push([x-w,x+w,z-d,z+d,h]);
    addBox(b,x-w,x+w,deck,h,z-d,z+d,glass);
    for(let y=deck+1;y<h;y+=4.2)addBox(b,x-w-.3,x+w+.3,y,y+.44,z-d-.3,z+d+.3,steel);
    for(let j=-2;j<=2;j++)addBox(b,x+j*3-1,x+j*3+1,h,h+.62,z-3,z+3,base);
  }
  // Recessed terrace and paired basins along the seafront.
  for(const [x,z,w,d] of [[-28,58,23,9],[12,66,12,7]]){
    coll.push([x-w-2,x+w+2,z-d-2,z+d+2,deck+.59]);
    addBox(b,x-w-2,x+w+2,deck,deck+.53,z-d-2,z+d+2,0xc5b79b);
    addBox(b,x-w,x+w,deck+.53,deck+.59,z-d,z+d,0x359ba5);
    for(let j=-w;j<w;j+=4)addBox(b,x+j,x+j+1.45,deck,deck+.5,z-d-7,z-d-4,0xede6ce);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  console.log(id,stats.triangles,fs.statSync(outPath).size,stats.maxY);
  return coll;
}

function put(list,value){
  const i=list.findIndex(a=>a.id===value.id);
  list[i<0?list.length:i]=value;
}
const names=read('i18n/en');
for(const tower of towers){
  const {letter,x,z,dem,plan,top}=tower;
  const id=letter?'haeundae-lct-'+letter:'haeundae-lct';
  const mall=letter==='mall';
  const name=mall?'해운대 엘시티 상가와 옥상 테라스':'해운대 엘시티 '+(letter?'더샵 '+letter.toUpperCase()+'동':'랜드마크타워');
  const title=mall?'Haeundae LCT Mall and Roof Terrace':'Haeundae LCT '+(letter?'The Sharp Tower '+letter.toUpperCase():'Landmark Tower');
  const [lat,lon]=ll(x,z),glb='models/heroes/'+id+'.glb';
  if(mall){
    const coll=await podium(tower,id);
    put(catalog.meta,{id,r:169,far:false,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
      walkableRoof:true,emissiveNight:.82,glb,ry:0,coll,yOff:0});
  }else if(letter){
    await residence(tower,id);
    put(catalog.meta,{id,r:49,far:true,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
      emissiveNight:.84,glb,ry:0,coll:[{pts:plan,h:top}],yOff:0});
    catalog.farShapes[id]=[['f',0,-6,0,30,32,30,32,top-5,9,0,0x57728a],
      ['f',0,top-11,0,30,32,29,31,11,9,0,0x758da0]];
    catalog.skyline.walls[id]=[2,10];
  }
  if(!letter)catalog.skyline.walls[id]=[6,8,0,8,0,8,0,8,10];
  put(world.heroLandmarks,{id,name,gu:'부산 해운대구',lat,lon,h:top,exclusionRadius:mall?169:47,
    exclusionPoly:plan.map(([a,c])=>ll(x+a,z+c)),kr:1,est:1});
  world.landmarkDemY[id]=dem;
  const label='지방 랜드마크 '+name,i=trees.circles.findIndex(a=>a[3]===label);
  trees.circles[i<0?trees.circles.length:i]=[lat,lon,mall?54:35,label];
  if(!names[name]){
    const file='public/i18n/en.json';
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  const generator=letter?'gen-lct':'gen-busan-landmarks';
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original geometry by scripts/'+generator+'.mjs. Placement by scripts/gen-lct.mjs using OpenStreetMap contributors (ODbL). Heights and floors from https://ko.wikipedia.org/wiki/해운대_엘시티_더샵. Estimated facade, lighting and ornament.'},null,2)+'\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

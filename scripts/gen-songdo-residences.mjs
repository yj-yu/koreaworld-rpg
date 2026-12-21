// Songdo residences. Local x,z in metres from OpenStreetMap contributors (ODbL).
// See audit/regional-landmarks/songdo-residences.md for elevations and photographs.
import {centralPark,parkTower} from './lib/songdo-central-park.mjs';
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
  // -62,38 #6
  {art:true,dir:'north',x:-30564,z:19264,dem:3,
    plan:[[-18.8,-28.6],[-30.9,-11.9],[-13.4,0.8],[-18.2,32.8],[1.5,35.4],[5.5,7.5],[38.7,-2.7],[32.5,-22.6],[2.2,-13.3]]},
  // -62,38 #7
  {art:true,dir:'south',x:-30540,z:19341,dem:3,
    plan:[[-16.5,-30.7],[-31.0,-15.0],[-11.6,2.9],[-17.2,34.1],[-0.4,36.8],[6.1,5.5],[38.0,-2.0],[33.6,-19.0],[3.4,-11.8]]},
  // -59,38 #28
  {art:false,dir:'north',x:-29100,z:19378,dem:11.42,
    plan:[[-2.8,-32.1],[29.0,-4.2],[12.8,14.2],[16.6,17.6],[8.6,26.7],[-23.7,-1.7],[-17.0,-9.4],[-20.2,-12.3]]},
  // -59,38 #31
  {art:false,dir:'west',x:-29255,z:19463,dem:10.17,
    plan:[[7.2,6.5],[16.4,15.5],[5.0,27.8],[-34.9,-8.8],[-11.7,-34.0],[18.7,-5.9]]},
  // -59,39 #1
  {art:false,dir:'south',x:-29087,z:19556,dem:9.84,
    plan:[[11.1,-10.6],[17.9,-18.3],[26.9,-10.5],[-1.5,21.7],[-7.9,16.1],[-12.0,20.7],[-31.8,3.3],[-6.2,-25.8]]},
  // -58,38 #88
  {art:false,dir:'east',x:-28923,z:19468,dem:11.12,
    plan:[[27.2,-3.8],[1.8,25.9],[-27.2,3.1],[-3.5,-24.3]]},
];

// Eight texels per apartment bay and seven per storey. Keep the top strip
// outside the wall UVs for blue cornices, red obstruction lamps and retail.
function panes(seed,art,park){
  const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const rand=mulberry32(seed);
  for(let row=0;row<61;row++)for(let bay=0;bay<64;bay++){
    const high=art&&row>=48,cream=art&&!high;
    const tint=Math.floor(rand()*28),shade=Math.floor(rand()*4);
    const lit=rand()<(art?.27:park?.17:.098),light=rand()<.72?[255,218,153]:[208,242,255];
    const frame=cream?[205,187,164]:high?[68,78,90]:park?[89,118,132]:[147,163,172];
    for(let u=0;u<8;u++)for(let v=0;v<7;v++){
      const edge=!u||!v||(art&&(v===1||u===7)),blind=v>6-shade;
      const k=((511-row*7-v)*512+bay*8+u)*4;
      const c=tint+(blind?24:0)-(u===4?22:0);
      day.data.set([...(edge?frame:[44+c,77+c,97+c]),255],k);
      night.data.set([...(lit&&!edge?light.map(x=>x*(blind?.17:u===4?.23:.95)):cream?[35,22,12]:[2,5,9]),255],k);
    }
  }
  for(let i=0;i<512*72;i++)night.data.set(i%512<160?[62,137,255,255]:
    i%512<320?[255,20,7,255]:[255,218,160,255],i*4);
  return [day,night].map(img=>PNG.sync.write(img,{colorType:2}));
}

async function residence({plan,art,x:seed},id,top){
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.38,metal:.17}});
  const uv=[],peak=art?197:221,base=art?13:9,rows=art?57:61,span=(peak-base)/rows;
  const stone=0xd7cebe,metal=0x9cabb3,dark=0x293d50;
  let col=0;
  // Reverse the clockwise Artwin survey for outward wall normals. Its wing
  // ends are edges 0, 3 and 6 in the original footprint.
  for(let i=0;i<plan.length;i++){
    const j=(i+1)%plan.length;
    const [x,z]=plan[art?j:i],[u,v]=plan[art?i:j],len=Math.hypot(u-x,v-z);
    const p=(t,h,d=0)=>[x+t*(u-x)+d*(v-z)/len,h,z+t*(v-z)-d*(u-x)/len];
    const panel=(a,c,y,h,d,color,mat=0)=>addQuad(b,p(a,y,d),p(a,h,d),p(c,h,d),p(c,y,d),color,mat);
    const band=(...args)=>panel(0,1,...args);
    const end=art?i%3===0:Math.abs((u-x)*.75+(v-z)*.66)<len*.45;
    const bays=Math.max(1,Math.round(len/(art?3.95:3.35))),left=col/64,right=(col+bays)/64;
    col+=bays;
    band(-9,base,0,dark);
    band(.4,base-1,.06,0x486173);
    if(end&&len>12){
      panel(.15,.85,.5,4.8,.13,0xd4ae76,BUCKET.GLOW);
      for(const f of [.15,.4,.6,.85])addStrut(b,p(f,0,.38),p(f,5,.38),.26,stone);
      for(const h of [2.9,4.5])panel(.15,.85,h,h+.18,.26,dark);
      addQuad(b,p(.08,5),p(.92,5),p(.92,5,3),p(.08,5,3),metal);
      panel(.08,.92,4.7,5.15,3,art?stone:dark);
      for(const f of [.11,.89])addStrut(b,p(f,-2,2.7),p(f,5,2.7),.19,metal);
    }else{
      for(let k=0;k<bays;k+=3)panel(k/bays,(k+.88)/bays,1,3.8,.13,0xd4ae76,BUCKET.GLOW);
    }
    band(base-1,base,.17,metal);
    for(let k=0;k<bays;k++)addStrut(b,p(k/bays,0,.23),p(k/bays,base,.23),.16,metal);
    band(base,peak,0,0xffffff,BUCKET.WATER);
    const t=1-(rows*7-.5)/512;
    uv.push(left,1-.5/512,left,t,right,t,right,1-.5/512);
    for(const f of (art?[12,32,48]:[28,56])){
      const h=base+f*span;
      band(h,h+1.9,.13,dark);
      band(h+1.9,h+2.45,.18,art?stone:metal);
    }
    for(let k=0;k<bays;k++){
      const f=k/bays;
      if(!art&&end){
        panel(f,f+1.05/len,base,peak,.22,stone);
        for(let r=0;r<rows;r+=3)panel(f,f+1/bays,base+r*span,base+r*span+.78,.24,stone);
      }else if(!k||k%2===0)addStrut(b,p(f,base,.22),p(f,peak,.22),.21,art?stone:metal);
    }
    if(art){
      // Dark vertical reveals divide the cream panels below the penthouses.
      const split=end?.35:.68;
      panel(split,split+.086,base,peak,.26,dark);
      for(const f of [split,split+.086])addStrut(b,p(f,base,.3),p(f,peak,.3),.14,metal);
      for(let n=0;n<48;n+=2){
        const h=base+n*span;
        panel(split+.012,split+.074,h+.35,h+2.5,.32,n%6?0x56748a:0x97aec0);
      }
      const rise=k=>peak+(k%3===2?1:7);
      const roof=(k,d)=>p(k,rise(k?i:j)+d);
      addQuad(b,p(0,peak),roof(0,0),roof(1,0),p(1,peak),dark);
      if(!end){
        const a=i%3===1?1:0,c=a?.48:.52;
        addQuad(b,p(a,peak+.4,.11),p(a,peak+5.9,.11),p(c,peak+1.9,.11),p(c,peak+.4,.11),0x85adf4,BUCKET.GLOW);
      }
      if(end){
        addQuad(b,p(0,peak,.1),p(0,peak+5.9,.1),p(1,peak+.5,.1),p(1,peak,.1),0x85adf4,BUCKET.GLOW);
        addStrut(b,p(0,peak+6,.2),p(1,peak+.6,.2),.22,metal);
        for(const y of [100,151,204]){
          const [a,,c]=p(0,y,.4);
          addBox(b,a-.45,a+.45,y,y+.73,c-.45,c+.45,0xef3822,BUCKET.GLOW);
        }
      }
    }else band(peak-1,peak,.17,metal);
  }
  if(col>64)throw Error('Window atlas overflow '+col);
  for(const tri of ShapeUtils.triangulateShape(plan.map(q=>new Vector2(...q)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[plan[i][0],peak,plan[i][1]]),dark);
  }
  if(art){
    addBox(b,-7,7,peak,top,-7,7,dark);
    for(let i=1;i<7;i++)addBox(b,-7.15,7.15,peak+i*1.5,peak+i*1.5+.24,-7.15,7.15,metal);
  }else{
    // Pale open portals over the plant, on the NW-SE axis.
    const cx=plan.reduce((v,p)=>v+p[0],0)/plan.length;
    const cz=plan.reduce((v,p)=>v+p[1],0)/plan.length;
    const pt=(a,h,c)=>[cx+.75*a-.66*c,h,cz+.66*a+.75*c];
    for(const s of [-1,1]){
      const face=(a,c,y,h)=>addQuad(b,pt(s*14,y,a),pt(s*14,h,a),pt(s*14,h,c),pt(s*14,y,c),stone);
      face(-11*s,11*s,peak,top);
      addQuad(b,pt(s*12,peak,11*s),pt(s*12,top,11*s),pt(s*12,top,-11*s),pt(s*12,peak,-11*s),stone);
      for(let k=-10;k<=10;k+=2)addStrut(b,pt(s*14,peak,k),pt(s*14,top,k),.075,metal);
      for(const c of [-9,9]){
        addStrut(b,pt(9*s,peak,c),pt(9*s,top-1,c),.31,stone);
        for(let f=1;f<12;f++)addStrut(b,pt(9*s,peak+f,c),pt(12*s,peak+f,c),.15,metal);
      }
      for(const c of [-11,11]){
        addQuad(b,pt(s*14,peak,c),pt(s*14,top,c),pt(s*12,top,c),pt(s*12,peak,c),stone);
        addQuad(b,pt(0,top-2,c),pt(0,top,c),pt(s*14,top,c),pt(s*14,top-2,c),stone);
      }
    }
    addQuad(b,pt(-14,top,-11),pt(-14,top,11),pt(14,top,11),pt(14,top,-11),stone);
    addBox(b,cx-7,cx+7,peak,peak+8,cz-7,cz+7,dark);
    for(let f=1;f<=8;f++)addBox(b,cx-7.2,cx+7.2,peak+f-.32,peak+f,cz-7.2,cz+7.2,metal);
    for(const a of [-4,4])for(const c of [-4,4])addBox(b,cx+a-2,cx+a+2,peak+8,peak+9,cz+c-2,cz+c+2,metal);
  }
  await writeTower(id,b,uv,seed,art,peak);
}

async function writeTower(id,b,uv,seed,art=false,peak=0){
  const file='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:file});
  const io=new NodeIO(),doc=await io.read(file),root=doc.getRoot();
  const pane=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_water'));
  if(pane.getAttribute('POSITION').getCount()*2!==uv.length)throw Error('Incorrect facade UV count');
  pane.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(root.listBuffers()[0]));
  const [day,night]=panes(seed,art,id.startsWith('songdo-central-')).map(img=>doc.createTexture().setMimeType('image/png').setImage(img));
  pane.getMaterial().setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]);
  const trim=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_glow'));
  const positions=trim.getAttribute('POSITION'),swatches=[];
  for(let i=0;i<positions.getCount();i++){
    const [,y]=positions.getElement(i,[]);
    swatches.push(art&&y>=peak&&y<203?.15:art&&[100,151,204].includes(Math.floor(y))?.47:.8,32/512);
  }
  trim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(swatches)).setBuffer(root.listBuffers()[0]));
  trim.getMaterial().setEmissiveTexture(night);
  await io.write(file,doc);
  console.log(id,stats.triangles,fs.statSync(file).size);
}
function put(list,value){
  const i=list.findIndex(a=>a.id===value.id);
  list[i<0?list.length:i]=value;
}
const names=read('i18n/en');
for(const tower of [...towers,...centralPark]){
  const {art,dir,x,z,dem,plan,phase}=tower,top=tower.top??(art?208:237);
  const side={west:'서측',middle:'중앙',east:'동측'}[dir];
  const id=phase?'songdo-central-'+phase+'-'+dir:'songdo-'+(art?'artwin-':'first-world-')+dir;
  const name=phase?'송도 더샵 센트럴파크 '+phase+'차 '+side+' 타워':'송도 '+(art?'아트윈 푸르지오':'더샵 퍼스트월드')+' '+({north:'북',south:'남',east:'동',west:'서'})[dir]+'측 타워';
  const title=phase?'Songdo The Sharp Central Park '+phase+' '+dir[0].toUpperCase()+dir.slice(1)+' Tower':'Songdo '+(art?'Artwin Prugio':'The Sharp First World')+' '+dir[0].toUpperCase()+dir.slice(1)+' Tower';
  const [lat,lon]=ll(x,z),glb='models/heroes/'+id+'.glb';
  if(phase){
    const {b,uv}=parkTower(tower);
    await writeTower(id,b,uv,x);
  }else await residence(tower,id,top);
  put(catalog.meta,{id,r:49,far:true,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
    emissiveNight:.94,glb,ry:0,coll:[{pts:plan,h:top}],yOff:0});
  const cap=phase?(phase===1?2:10):art?11:16,r=art?32:26;
  catalog.farShapes[id]=[['f',0,-6,0,r,r,r,r,top-cap+6,art?9:4,0,art?0xa09385:0x57728a],
    ['f',0,top-cap,0,19,19,19,19,cap,4,0,art?0x485869:0xd7cebe]];
  catalog.skyline.walls[id]=[2,10];
  put(world.heroLandmarks,{id,name,gu:'인천 연수구',lat,lon,h:top,exclusionRadius:49,
    exclusionPoly:plan.map(([a,c])=>ll(x+a,z+c)),kr:1,est:1});
  world.landmarkDemY[id]=dem;
  const label='지방 랜드마크 '+name,i=trees.circles.findIndex(a=>a[3]===label);
  trees.circles[i<0?trees.circles.length:i]=[lat,lon,27,label];
  if(!names[name]){
    const file='public/i18n/en.json';
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original geometry by scripts/gen-songdo-residences.mjs. Placement by scripts/gen-songdo-residences.mjs using OpenStreetMap contributors (ODbL). Heights and floors from https://ko.wikipedia.org/wiki/송도_'+(phase?'더샵_센트럴파크':art?'아트윈_푸르지오':'더샵_퍼스트월드')+'. Estimated facade, lighting and ornament.'},null,2)+'\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

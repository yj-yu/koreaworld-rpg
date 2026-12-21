// Marine City, Busan. Building plans from the project's KR tiles (OSM contributors,
// ODbL), rounded to decimetres. Heights and floor counts from the Korean entries
// 해운대 아이파크 and 해운대 두산위브더제니스. Crown cuts, facade and lighting
// estimated from Commons Marine_City_and_Gwangan_Bridge_at_Early_Morning.jpg
// Marine_City_Night_2022_03.jpg for the blue crown edges,
// and Gwangan_Bridge,_Busan,_lighted_up_in_purple_for_BTS,_June_2019.jpg.
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { PNG } from 'pngjs';
import { createHeritageBuilder, exportHeritageGlb, addQuad, addStrut, addBox, mulberry32, BUCKET } from './lib/heritage-park-kit.mjs';

const towers = [
  // 381,534 #7. The hotel stands between the first two residential sails.
  { num:4, x:190929, z:267384, top:150, levels:34, last:137, dem:3.03,
    plan:[[26.1,-26.2],[16.2,-10.1],[26,-4.4],[7.5,24.6],[1.5,28.6],[-1.1,23.7],[-6.4,16.6],[-12.1,10.4],[-27.7,2.8],[-23.2,-3.4],[-13.9,-14.4],[-2.5,-21.3],[12.7,-25.4]] },
  // 381,534 #6
  { num:1, x:190996, z:267328, top:273, levels:66, last:223, dem:2.42,
    plan:[[-33.2,-9.4],[-18.7,-16.8],[-0.5,-22.1],[12.0,-23.5],[34.4,-21.6],[26.6,-10.1],[23.8,-0.6],[23.5,11.5],[6.9,5.4],[4.0,9.8],[-2.1,36.1],[-16.0,28.4],[-27.9,15.9],[-20.6,2.1],[-18.7,-4.1]] },
  // 381,534 #8
  { num:2, x:190951, z:267440, top:293, levels:72, last:242, dem:3.49,
    plan:[[-39.7,15.1],[-20.5,-11.1],[-9.4,-20.4],[12.0,-31.4],[6.9,-16.5],[27.7,-11.2],[29.7,4.5],[26.6,22.1],[-1.8,10.1],[-8.0,27.5],[-24.5,16.5]] },
  // 381,535 #0
  { num:3, x:190981, z:267531, top:205, levels:46, last:156, dem:2.09,
    plan:[[13.0,42.3],[-3.4,30.8],[-16.5,16.8],[-31.5,-11.6],[-17.1,-6.2],[-11.8,-27.6],[-6.1,-28.8],[10.2,-28.8],[20.5,-26.2],[8.5,3.4],[25.3,9.7],[14.6,26.3]] },
  // 382,534 #25
  { num:102, x:191194, z:267312, top:282, levels:75, last:262, dem:3.65,
    plan:[[-19.5,-26.7],[-7.6,-34.5],[8.1,-15.8],[29.0,-21.6],[34.9,-6.6],[17.6,4.8],[22.8,26.7],[9.3,34.7],[-3.5,16.5],[-24.0,22.8],[-31.4,6.8],[-15.8,-2.8],[-13.9,-9.4]] },
  // 382,534 #28
  { num:101, x:191303, z:267351, top:301, levels:80, last:276, dem:3.2,
    plan:[[-22.1,-26.6],[-9.2,-34.9],[5.1,-16.4],[19.0,-22.5],[27.6,-21.3],[32.4,-6.9],[16.8,2.7],[14.8,8.4],[21.2,26.1],[7.5,34.4],[-5.4,16.2],[-24.5,22.4],[-28.7,20.5],[-33.3,6.4],[-17.0,-4.2]] },
  // 382,534 #33
  { num:103, x:191236, z:267439, top:265, levels:70, last:251, dem:-0.75,
    plan:[[-10.2,-34.9],[5.7,-16.2],[27.2,-21.6],[32.2,-7.2],[15.2,10.6],[21.2,26.2],[9.2,34.2],[-6.5,15.8],[-27.4,22.0],[-32.6,9.6],[-16.0,-10.3],[-22.2,-26.5]] },
];

const read = path => JSON.parse(fs.readFileSync('public/'+path));
const world=read('data/world-static.json'), meta=read('data/landmarks-meta.json');
const trees=read('data/landmark-tree-clear.json'), origin=read('chunks/manifest.json').origin;
const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];
const io=new NodeIO();

// Two 512 px maps per tower. Apartments share the same tint across adjacent
// bays, but blinds, light temperature and occupancy vary by room and floor.
function windows(random,sail,hotel) {
  const day=new PNG({width:512,height:512}), night=new PNG({width:512,height:512});
  const write=(image,i,r,g,b)=>{image.data.set([r,g,b,255],i*4);};
  for(let floor=0;floor<85;floor++) {
    let warm,lit;
    for(let col=0;col<64;col++) {
      if(col%3===0){warm=random()>.21;lit=random()<.25;}
      // Two upper public levels have a continuous warm glow between mullions.
      if(hotel&&(floor===29||floor===30)){warm=true;lit=true;}
      const blind=Math.floor(random()*4), k=Math.floor(random()*28);
      const light=hotel&&lit&&floor>=29 ? .48+random()*.32 : lit && random()>.24 ? .33+random()*.6 : .012;
      for(let u=0;u<8;u++)for(let v=0;v<6;v++){
        const i=(511-(floor*6+v))*512+col*8+u;
        const bar=u===0 || v===0, curtain=v>5-blind;
        const base=hotel ? [61+k,100+k,118+k] : sail ? [37+k,75+k,103+k] : [54+k,78+k,99+k];
        const frame=hotel?[145,167,177]:sail ? [111,148,161] : [132,150,159];
        const factor=(curtain?.58:1)*(u===4?.67:1);
        write(day,i,...(bar?frame:base.map(c=>c+(curtain?21:0))));
        write(night,i,...(bar?[4,9,14]:(warm?[255,218,156]:[190,224,255]).map(c=>c*factor*light)));
      }
    }
  }
  // Four spare rows above the tallest residential stack carry two constant
  // swatches for the roof strips and lobby. These faces stay in one draw.
  for(let i=0;i<24*512;i++) {
    if(i%512<256) write(night,i,41,149,255);
    else write(night,i,255,193,111);
  }
  return [day,night].map(image=>PNG.sync.write(image,{colorType:2}));
}

for(const {num,x,z,top,last,levels,dem,plan} of towers){
  const sail=num<100,hotel=num===4;
  if(process.argv.includes('--hotel')&&!hotel)continue;
  const id=hotel?'busan-park-hyatt':'busan-'+(sail?'ipark-':'zenith-')+num;
  const name=hotel?'파크 하얏트 부산':'해운대 '+(sail?'아이파크 ':'두산위브더제니스 ')+num+'동';
  const title=hotel?'Park Hyatt Busan':'Haeundae '+(sail?'I Park Tower ':'Doosan We’ve the Zenith ')+num;
  const b=createHeritageBuilder({emissive:[.85,.88,1],waterOpts:{rough:.33,metal:.2}});
  const metal=sail?0xaec9d5:0x9daeb9, dark=0x344d61;
  const uv=[];
  const random=mulberry32(35156+num);
  // Cut back the corners to soften the curved wings without losing the reentrant bays.
  const blend=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);
  const shape=plan.flatMap((p,i)=>{
    const q=plan[(i+1)%plan.length];
    return [blend(p,q,.14),blend(p,q,.86)];
  });
  const corner=(i,h,s=1)=>[shape[i][0]*s,h,shape[i][1]*s];
  const edge=(p,q,r,c)=>addStrut(b,p,q,r,c);
  const heights=shape.map(([u,v])=>hotel ? -u-.38*v : sail ? (num===3?-v:num===2?-u:u)+v*.27 : Math.cos(Math.atan2(v,u)*4+.8));
  const lo=Math.min(...heights),range=Math.max(...heights)-lo;
  const crown=heights.map(h=>last+(top-last)*(sail
    ? .17+.83*((h-lo)/range)**.74
    : .76+.24*((h-lo)/range)));
  // The hotel has a low equipment roof behind a curved glass blade.
  // Its tip rises from the water-facing arc, leaving the other bays level.
  if(hotel)for(let i=0;i<shape.length;i++){
    const [u,v]=shape[i];
    crown[i]=last+3+10*Math.max(0,(-u-.26*v-9)/18)**2;
  }
  if(hotel)crown[crown.indexOf(Math.max(...crown))]=top;
  const widths=shape.map(([u,v],i)=>{
    const [a,c]=shape[(i+1)%shape.length];
    return Math.max(1,Math.round(Math.hypot(u-a,v-c)/2.2));
  });
  let col=0;
  const floors=levels-2;
  for(let i=0;i<shape.length;i++){
    const j=(i+1)%shape.length;
    const strip=(a,c,d,e,color,bucket=0)=>addQuad(b,a,c,d,e,color,bucket);
    const band=(h,t,s,color,bucket=0)=>strip(corner(i,h,s),corner(i,t,s),corner(j,t,s),corner(j,h,s),color,bucket);
    band(-7,1,1.045,0x586774);
    band(1,8,1.035,dark);
    if(hotel){
      const a=corner(i,0,1.043),d=corner(j,0,1.043);
      for(let k=0;k<widths[i];k++){
        const p=blend(a,d,k/widths[i]),q=blend(a,d,(k+1)/widths[i]);
        const point=(f,h)=>{const [x,,z]=blend(p,q,f);return [x,h,z];};
        strip(point(.065,.45),point(.065,5.9),point(.935,5.9),point(.935,.45),
          i>=9&&i<=14?0x887e76:0x52798b,i>=9&&i<=14?BUCKET.GLOW:0);
        edge(point(0,.1),point(0,7.42),.095,0x5c564a);
      }
      band(4.45,4.63,1.046,0x665b4e);
      band(6.06,6.32,1.046,metal);
    }else band(2,4.9,1.04,i%4===0?0xf9dfb3:0x5c8298,i%4===0?BUCKET.GLOW:0);
    band(7.3,8.4,1.046,metal);
    const left=col/64, right=(col+widths[i])/64;
    const sheet=(h,t,s0,s1,from,to)=>{
      strip(corner(i,h,s0),corner(i,t,s1),corner(j,t,s1),corner(j,h,s0),0xffffff,BUCKET.WATER);
      uv.push(left,1-from*6/512,left,1-to*6/512,right,1-to*6/512,right,1-from*6/512);
    };
    sheet(8,last,1,1,0,floors);
    col+=widths[i];
    for(const k of [1,2,3]){
      const y=8+Math.round(floors*k/4)*(last-8)/floors;
      band(y-.23,y+.42,1.009,dark);
      band(y+.42,y+.62,1.01,metal);
    }
    const peak=corner(i,crown[i]),next=corner(j,crown[j]);
    strip(corner(i,last),peak,next,corner(j,last),i%2?0x53758b:0x708d9d);
    for(let f=1;f<(hotel?3:6);f++){
      const t=f/(hotel?3:6);
      edge(blend(corner(i,last),peak,t),blend(corner(j,last),next,t),.11,dark);
    }
    edge(peak,next,.32,metal);
    if(!sail){
      // Cool broken rim and amber equipment levels, as seen from the marina.
      const lip=(p,dy)=>[p[0]*1.014,p[1]+dy,p[2]*1.014];
      strip(lip(peak,-1.4),lip(peak,-.28),lip(next,-.28),lip(next,-1.4),0x3fafff,BUCKET.GLOW);
      if(i%4!==0)for(const y of [last+2,last+5.2,last+8.4]) band(y,y+.72,1.008,0xf6b866,BUCKET.GLOW);
    } else if(hotel){
      if(i>=15&&i<24){
        const lip=([x,y,z])=>[1.013*x,y-.41,1.013*z];
        strip(lip(peak),peak,next,lip(next),0x759fbc,BUCKET.GLOW);
      }
      band(last-14,last-13.5,1.01,metal);
    } else if(i%4===0){
      strip(blend(corner(i,last,1.007),corner(i,crown[i],1.007),.12),
        blend(corner(i,last,1.007),corner(i,crown[i],1.007),.15),
        blend(corner(j,last,1.007),corner(j,crown[j],1.007),.15),
        blend(corner(j,last,1.007),corner(j,crown[j],1.007),.12),0x809fb7,BUCKET.GLOW);
    }
    edge(corner(i,1,1.015),corner(i,crown[i],1.015),i%2?.23:.43,metal);
    for(let k=1;k<widths[i];k++){
      const t=k/widths[i];
      edge(blend(corner(i,last),corner(j,last),t),blend(peak,next,t),.105,metal);
    }
    b.pushTri(0,peak,[0,last+2,0],next,0x425462);
  }
  const coll=[{pts:shape,h:top}];
  if(hotel){
    // Recessed service deck and screened equipment behind the high rim.
    for(const x of [-9,8]){
      addBox(b,x-2,x+2,last+2,last+4.8,-7,6,0x374650);
      for(let i=-6;i<=6;i++)addBox(b,x-1.85,x+1.85,last+4.8,last+4.94,i-.22,i+.22,metal);
    }
    // The entrance canopy follows the slanted south facade.
    const at=(u,v,h)=>[-1.1-u*.63-v*.78,h,23.7-u*.78+v*.63];
    for(const h of [4.95,5.32])
      addQuad(b,at(0,0,h),at(0,5,h),at(11,5,h),at(11,0,h),0x564d44);
    for(const v of [0,5])edge(at(0,v,5.12),at(11,v,5.12),.21,metal);
    for(const u of [0,11]){
      edge(at(u,0,5.12),at(u,5,5.12),.21,metal);
      const [x,,z]=at(u,4.5,0);
      coll.push([x-.2,x+.2,z-.2,z+.2,5]);
      edge(at(u,4.5,-1.8),at(u,4.5,5),.19,0x685843);
    }
  }
  addBox(b,-6,6,last+1,last+4,-5,5,dark);
  addBox(b,-1,1,last+4,last+4.7,-1,1,0xff5a38,BUCKET.GLOW);
  const glb='models/heroes/'+id+'.glb',file='public/'+glb;
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:file});
  const doc=await io.read(file),root=doc.getRoot();
  const pane=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_water'));
  if(pane.getAttribute('POSITION').getCount()*2!==uv.length)throw Error(id+' facade UV mismatch');
  pane.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(root.listBuffers()[0]));
  const [day,night]=windows(random,sail,hotel).map(image=>doc.createTexture().setMimeType('image/png').setImage(image));
  pane.getMaterial().setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1,1,1]).setExtras({receiveShadow:true});
  const trim=root.listMeshes().flatMap(m=>m.listPrimitives()).find(p=>p.getMaterial().getName().endsWith('_glow'));
  const colors=trim.getAttribute('COLOR_0');
  const swatches=[];
  for(let i=0;i<colors.getCount();i++){
    const [red,,blue]=colors.getElement(i,[]);
    swatches.push(blue>red?.25:.75,12/512);
  }
  trim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(swatches)).setBuffer(root.listBuffers()[0]));
  trim.getMaterial().setEmissiveTexture(night);
  await io.write(file,doc);
  console.log(id,stats.triangles,fs.statSync(file).size);
  const [lat,lon]=ll(x,z);
  const upsert=(a,v)=>{const old=a.findIndex(e=>e.id===id); if(old<0)a.push(v);else a[old]=v;};
  upsert(world.heroLandmarks,{id,name,gu:'부산 해운대구',lat,lon,h:top,exclusionRadius:26,
    exclusionPoly:plan.map(([u,v])=>ll(x+u,z+v)),kr:1,est:1});
  world.landmarkDemY[id]=dem;
  upsert(meta.meta,{id,r:48,far:true,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
    emissiveNight:.84,glb,ry:0,coll,yOff:0});
  meta.farShapes[id]=[
    ['f',0,-4,0,hotel?24:29,hotel?26:29,hotel?24:29,hotel?26:29,last+4,12,0,sail?0x597a94:0x657e92],
    ['f',0,last,0,hotel?24:29,hotel?26:29,hotel?20:sail?4:23,hotel?22:sail?8:23,top-last,12,0,0x839aac]
  ];
  meta.skyline.walls[id]=[2,10];
  const comment='지방 랜드마크 '+name;
  const circle=trees.circles.findIndex(c=>c[3]===comment);
  trees.circles[circle<0?trees.circles.length:circle]=[lat,lon,32,comment];
  const dict='public/i18n/en.json';
  if(!read('i18n/en.json')[name]){
    const raw=fs.readFileSync(dict,'utf8').trimEnd().slice(0,-1).trimEnd();
    fs.writeFileSync(dict,raw+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original procedural facade and lighting by scripts/gen-marine-city.mjs. Building outline from OpenStreetMap contributors (ODbL). Heights and levels from https://ko.wikipedia.org/wiki/'+(hotel?'파크_하얏트_부산':sail?'해운대_아이파크':'해운대_두산위브더제니스')+'. Estimated silhouette, materials and room lighting. No logos or photo pixels.'},null,2)+'\n');
}
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
  fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(meta,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

// OSM way 254986473 (OpenStreetMap contributors, ODbL) in station-halls.json.
// West facade, red canopy and round columns: Commons Q20919_Daejeon_Station_A01.jpg,
// Daejeon_Station_2017.JPG. East glazing: 대전역_동광장.jpg. Estimated exterior.
import fs from 'node:fs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { createHeritageBuilder, exportHeritageGlb, addQuad, addBox, addStrut, addPolyFrustum, BUCKET } from './lib/heritage-park-kit.mjs';

const read = file => JSON.parse(fs.readFileSync('public/'+file));
const row=read('props-ext/station-halls.json').s.find(r=>r[12]===254986473);
const [,x,z,footprint]=row;
const ry=Math.PI/8, cos=Math.cos(ry), sin=Math.sin(ry);
const b=createHeritageBuilder({emissive:[.81,.72,.53],waterOpts:{rough:.21,metal:.32}});
const box=(...p)=>addBox(b,...p);
const face=(...p)=>addQuad(b,...p);
const beam=(p,q,r=.09,color=steel)=>addStrut(b,p,q,r,color,0);
const glass=BUCKET.WATER, lit=BUCKET.GLOW, white=0xe2e1d9, steel=0xacb7bd, slate=0x394d5c;
const coll=[];
function solid(l,r,a,d,h){
  box(l,r,-5,h,a,d,0x918e86);
  coll.push([l,r,a,d,h]);
}
// rw_2_8 has 14 tracks here. The outside rails reach local X -44.7
// and +74.2 m. Leave both those rails and the eastern platform open.
// The real road is below the station (OSM 26543335, 924392600). The
// game road tile draws it at grade near Z 42 m, so span that strip too.
const soffit=10.8;
solid(-75,-48,-55,24,13.3);
solid(-51,-48,56,85,13.3);
solid(78,89,-54,24,13.3);
solid(78,82,56,84,13.3);
box(-51,-48,8.18,13.3,24,56,steel);
box(78,82,8.18,13.3,24,56,steel);
box(-75,89,soffit,13.7,-55,24,steel);
box(-51,82,soffit,13.7,24,85,steel);
for(const cx of [-28,-6,21.5,40]) for(const cz of [-47,-16,15,59,77]){
  box(cx-.75,cx+.75,-5,soffit+.02,cz-.72,cz+.72,steel);
  box(cx-2,cx+2,soffit-1.2,soffit-.01,cz-1.6,cz+1.6,white);
  coll.push([cx-.75,cx+.75,cz-.72,cz+.72,soffit]);
}
for(let j=0;j<6;j++){
  const a=-55+j*13.2;
  box(-76,90,13.7,14.45,a,a+13.1,j%2?0xb3b9bb:0xc4c9c8);
}
for(let j=0;j<5;j++){
  const a=24.2+j*12.2;
  box(-52,83,13.7,14.45,a,a+12.1,j%2?0xb3b9bb:0xc4c9c8);
}
for(let i=0;i<8;i++){
  const a=-33+i*10.4;
  box(a,a+6.8,14.46,14.91,-48,79,slate);
  for(let k=0;k<8;k++){
    const c=-47.9+k*15.8;
    box(a+.17,a+6.63,14.9,15.16,c,c+15.5,0x658b99,glass);
  }
}
// Two different entrances. Local -X faces Jungang-ro and the flower clock.
function facade(side,wall,start,end,count,spanRoad=false){
  const east=side>0;
  const pitch=(end-start)/count;
  const foot=spanRoad?start+7*pitch:start;
  // The east and west approaches rise up to 3.9 m above the hall origin.
  const floors=[.82,6.22,9.82,13.42];
  const slab=(u,v,y,h,a,d,color,material=0)=>{
    const l=wall+side*u,r=wall+side*v;
    box(Math.min(l,r),Math.max(l,r),y,h,a,d,color,material);
  };
  slab(0,1.1,-4,.82,foot,end,steel);
  slab(0,1.3,13.4,14.52,start,end,white);
  for(let i=0;i<count;i++){
    const lo=start+pitch*i, hi=lo+pitch;
    for(let f=0;f<3;f++){
      if(lo<foot && f<2)continue;
      const y=floors[f],top=floors[f+1];
      const entry=f===0 && (i%6===3||i%6===2);
      const light=entry || (i*7+f*3)%11<3;
      slab(.1,.62,y,top,lo,hi,light?0x668795:0x28475b,glass);
      for(let j=0;j<3;j++){
        const a=lo+j*pitch/3;
        slab(.62,.76,y,top,a,a+.072,steel);
        if(light) slab(.63,.675,top-.72,top-.55,a+.12,a+pitch/3-.12,0xffecac,lit);
        if(entry) slab(.66,.7,y+1.07,y+1.17,a+.08,a+pitch/3-.04,white);
      }
      slab(.66,.8,top-.26,top,lo,hi,slate);
    }
    if(lo>=foot)slab(.56,.98,0,13.41,lo,lo+.18,white);
  }
  slab(.9,1.21,6.07,6.62,foot,end,steel);
  slab(.95,1.42,8.18,9.28,start,end,east?steel:0x922e36);
  slab(1.42,1.45,8.92,9.02,start,end,east?0xcde7ff:0xff8179,lit);
  slab(.8,5,6.6,6.96,foot,end,white);
  for(let j=1;j<count;j+=2){
    const cz=start+j*pitch,cx=wall+4.45*side;
    if(cz<foot)continue;
    addPolyFrustum(b,{cx,cz,y0:-4,y1:6.6,r0:.38,r1:.38,sides:10,hex:steel});
    coll.push([cx-.38,cx+.38,cz-.38,cz+.38,6.6]);
    slab(1.7,4.85,6.52,6.6,cz+.42,cz+.64,0xffefcd,lit);
  }
}
facade(-1,-75,-55,24,16);
facade(-1,-51,24,85,12,true);
facade(1,89,-54,24,16);
facade(1,82,24,84,12,true);
// Match the three estimated passenger exits in ktx-stations.json.
// Their mouths are about four metres in front of this return wall.
for(const x of [-66.2,-62.6,-59]){
  box(x-1.59,x+1.59,2.8,6.42,24.02,24.15,0x365e77,glass);
  box(x-.045,x+.045,2.8,6.42,24.15,24.22,steel);
}
box(-68.2,-57,6.42,6.58,24.02,24.44,0xffefcd,lit);
// Shallow curved roof on the west forecourt. Paired red Y supports.
const crown = z => 9.4-.014*(z+11)**2;
for(let j=0;j<16;j++){
  const a=-24+1.625*j,c=a+1.625;
  face([-95,crown(a),a],[-95,crown(c),c],[-76,crown(c),c],[-76,crown(a),a],j%2?0xa4c6c2:0x849ca3,glass);
  for(const u of [-95,-88,-81])beam([u,crown(a),a],[u,crown(c),c],.14,white);
  beam([-95,crown(a),a],[-76,crown(a),a],.086,white);
  face([-95,crown(a)-.48,a],[-95,crown(c)-.48,c],[-95,crown(c),c],[-95,crown(a),a],white);
}
for(const cx of [-88,-81])for(const cz of [-19,-3]){
  addPolyFrustum(b,{cx,cz,y0:-4,y1:4,r0:.44,r1:.94,sides:14,hex:0x9f272c});
  coll.push([cx-.92,cx+.92,cz-.92,cz+.92,4]);
  for(const sign of [-1,1])beam([cx,3.85,cz],[cx,crown(cz+sign*4),cz+sign*4],.24,0xa83036);
  box(cx-.14,cx+.14,6.8,6.99,cz-.8,cz+.8,0xfff3da,lit);
}

// The eastern concourse faces +X. Lettering on the west faces -X.
for(const [wall,cz] of [[-76.6,-11],[90.6,-12]]){
  const d=Math.sign(wall), a=cz+11*d, c=cz-11*d;
  face([wall,10.2,a],[wall,10.2,c],[wall,13.36,c],[wall,13.36,a],0xffffff,lit);
}
const id='daejeon-station-ktx', name='대전역 KTX 역사', glb='models/heroes/'+id+'.glb';
const stats=await exportHeritageGlb(b,{prefix:id,outPath:'public/'+glb});
const {NodeIO}=await import('@gltf-transform/core');
const {KHRMeshQuantization}=await import('@gltf-transform/extensions');
const {weldPrimitive}=await import('@gltf-transform/functions');
const {default:sharp}=await import('sharp');
const io=new NodeIO().registerExtensions([KHRMeshQuantization]);
const doc=await io.read('public/'+glb);
doc.createExtension(KHRMeshQuantization).setRequired(true);
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">'+
  '<rect width="512" height="128" fill="#ffecd5"/><rect width="512" height="80" fill="#103657"/>'+
  '<text x="256" y="62" text-anchor="middle" fill="#ffffff" font-family="Noto Sans CJK KR" font-weight="bold" font-size="57">대전역 Daejeon</text></svg>';
const sign=doc.createTexture('Daejeon').setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png');
for(const node of doc.getRoot().listNodes()){
  const prim=node.getMesh().listPrimitives()[0],pos=prim.getAttribute('POSITION');
  if(node.getName().endsWith('_glow')){
    const uv=new Float32Array(pos.getCount()*2);
    for(let i=0;i<pos.getCount();i++){
      const [u,y,v]=pos.getElement(i,[]);
      const panel=Math.abs(u+76.6)<.01 || Math.abs(u-90.6)<.01;
      uv.set(panel?[(u<0?v< -11:v> -12)?.002:.998,y<11?.618:.003]:[.5,.83],i*2);
    }
    prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(uv));
    prim.getMaterial().setBaseColorTexture(sign).setEmissiveTexture(sign);
  }
  // Four millimetre resolution across both wings, including their canopies.
  if(pos.getArray().some(v=>Math.abs(v)>131)) throw Error('station bounds');
  pos.setArray(Int16Array.from(pos.getArray(),v=>Math.round(v*250)));
  const normal=prim.getAttribute('NORMAL'), tint=prim.getAttribute('COLOR_0');
  normal.setArray(Int8Array.from(normal.getArray(),v=>Math.round(v*127))).setNormalized(true);
  tint.setArray(Uint8Array.from(tint.getArray(),v=>Math.round(v*255))).setNormalized(true);
  weldPrimitive(prim,{overwrite:true});
  node.setScale([.004,.004,.004]);
}
await io.write('public/'+glb,doc);
console.log(stats.triangles,markHeritageGlb(id,'public/'+glb),coll.length);
const world=read('data/world-static.json'), catalog=read('data/landmarks-meta.json'),trees=read('data/landmark-tree-clear.json');
const O=read('chunks/manifest.json').origin;
const ll=(u,v)=>[+(O.lat-v/O.kz).toFixed(7),+(O.lon+u/O.kx).toFixed(7)];
const [lat,lon]=ll(x,z);
const upsert=(arr,item)=>{const i=arr.findIndex(a=>a.id===item.id); if(i<0)arr.push(item);else arr[i]=item;};
const exclusionPoly=Array.from({length:footprint.length/2},(_,i)=>ll(footprint[2*i],footprint[2*i+1]));
upsert(world.heroLandmarks,{id,name,gu:'대전 동구',lat,lon,h:stats.maxY,exclusionRadius:85,exclusionPoly,kr:1,est:1});
world.landmarkDemY[id]=55;
upsert(catalog.meta,{id,r:139,far:false,near:2200,pre:350,ev:640,approxDims:true,approxFacade:true,
  emissiveNight:.74,glb,ry,coll,yOff:0});
// OSM ways 470130745 (KORAIL), 504718696 (podium) and 470130746
// (Korea National Railway). Tower spacing and the shared base are estimates.
// Keep the north tower south of the road and east of the station canopy.
const towers='daejeon-korail-towers', tx=40439.98,tz=137026.69;
const [tlat,tlon]=ll(tx,tz);
const outline=[[-26,-89],[19,-89],[19,89],[-26,89]].map(([u,v])=>ll(tx+u*cos+v*sin,tz-u*sin+v*cos));
Object.assign(world.heroLandmarks.find(e=>e.id===towers),{lat:tlat,lon:tlon,exclusionPoly:outline});
world.landmarkDemY[towers]=56.72;
Object.assign(catalog.meta.find(e=>e.id===towers),{ry,r:94,yOff:0,emissiveNight:.83,
  coll:[[-23.3,15,-87,-47,150],[-23.3,15,47,87,150],[-17,15,-47,47,12]]});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,76,comment]);
const dict='public/i18n/en.json', title='Daejeon KTX Station';
if (!read('i18n/en.json')[name]){
  const raw=fs.readFileSync(dict,'utf8').trimEnd().slice(0,-1).trimEnd();
  fs.writeFileSync(dict,raw+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
  origin:[lon,lat],notes:'Original procedural railway station by scripts/gen-daejeon-ktx.mjs. Station outline from OpenStreetMap contributors (ODbL), way 254986473. Commons reference photos listed in generator, no image pixels used. Exterior heights, openings, supports, lighting and canopy estimated.'},null,2)+'\n');
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
  fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));

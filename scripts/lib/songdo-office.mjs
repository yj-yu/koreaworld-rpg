// Common GLB packing and registration for tower blocks.
// Upper trim samples the left swatch, lobby trim the right swatch.
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';
import {CHUNK_SIZE,QUANT,chunkCoord,chunkOrigin} from '../../src/chunk-format.js';
import {heroLandmarkExclusion,overlapsHeroLandmark} from '../../src/districts.js';
import {createKoreaTiles} from './korea-tiles.mjs';
import {parseExact} from './json-merge.mjs';
import {putTreeCircles} from './landmark-tree-clear.mjs';
import {exportHeritageGlb} from './heritage-park-kit.mjs';

export async function writeOffice(site){
  const {id,deck,b,uv,day,night,glassShadow=false}=site;
  const glb='models/heroes/'+id+'.glb',file='public/'+glb;
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:file});
  const io=new NodeIO(),doc=await io.read(file),root=doc.getRoot();
  // The perforated screens use large runs of the same RGB triplet.
  // Unfiltered scanlines let deflate retain those runs across rows.
  const encoding=site.repeatedPixels?{colorType:2,filterType:0,deflateStrategy:0}:{colorType:2};
  const [glass,lights]=[day,night].map(img=>doc.createTexture().setMimeType('image/png').setImage(PNG.sync.write(img,encoding)));
  for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
    const mat=prim.getMaterial(),pos=prim.getAttribute('POSITION');
    let coords=[];
    if(mat.getName().endsWith('_water')){
      coords=uv;
      mat.setBaseColorTexture(glass).setEmissiveTexture(lights).setEmissiveFactor([1,1,1]);
      if(glassShadow)mat.setExtras({receiveShadow:true});
    }else if(mat.getName().endsWith('_glow')){
      for(let i=0;i<pos.getCount();i++)coords.push(pos.getElement(i,[])[1]>deck?.25:.75,.08);
      mat.setEmissiveTexture(lights);
    }else continue;
    if(coords.length!==pos.getCount()*2)throw Error('Incorrect facade UV count');
    prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(new Float32Array(coords)).setBuffer(root.listBuffers()[0]));
  }
  // Install the UVs first. Only corners with identical attributes can
  // share a vertex, even on two panes that meet at the same position.
  if(site.shareVertices){
    const {weld}=await import('@gltf-transform/functions');
    await doc.transform(weld());
  }
  // Colour is linear in glTF. Normalised bytes use the core format,
  // keeping positions, normals, indices and window coordinates exact.
  if(site.packColors)for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
    const tint=prim.getAttribute('COLOR_0');
    const bytes=Uint8Array.from(tint.getArray(),v=>{
      if(!(v>=0&&v<=1))throw Error('Colour outside the normalised range');
      return Math.round(v*255);
    });
    tint.setArray(bytes).setNormalized(true);
  }
  await io.write(file,doc);
  console.log(id,stats.triangles,fs.statSync(file).size,stats.maxY);
  registerTower(site);
}

// Preserve the mapped buildings only as inputs to the parking layout.
// Round to the chunk codec's grid before the worker reads them as floats.
function yardFootprints(site){
  const tiles=createKoreaTiles('.',{buildingQuant:QUANT}),o=tiles.O,polys=[];
  const area=heroLandmarkExclusion(site,lo=>(lo-o.lon)*o.kx,la=>(o.lat-la)*o.kz);
  const {x,z,r}=area,tile=t=>Math.floor(t/CHUNK_SIZE);
  // A building can be encoded on a different tile from the centre
  // of its bounding box. Use the source tile for neighbourhood counts.
  for(let tx=tile(x-r);tx<=tile(x+r);tx++)for(let tz=tile(z-r);tz<=tile(z+r);tz++){
    tiles.loadBlds(tx,tz,(P,h)=>{
      let u=0,v=0,x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
      for(let i=0;i<P.length;i+=2){
        const a=P[i],b=P[i+1];
        u+=a;v+=b;
        x0=Math.min(x0,a);x1=Math.max(x1,a);
        z0=Math.min(z0,b);z1=Math.max(z1,b);
      }
      if(overlapsHeroLandmark(area,u*2/P.length,v*2/P.length,P,x0,z0,x1,z1)){
        // The chunk encoder rounds offsets, not absolute coordinates.
        // A rotated corner can fall on opposite sides of a half tick.
        const origin=chunkOrigin(tx,tz);
        const pts=P.map((t,i)=>{
          const base=origin[i%2];
          return base+chunkCoord(t,base)/QUANT;
        });
        polys.push({tx,tz,h,pts});
      }
    });
  }
  return polys;
}

// An elevated passage can extend beyond the plot without extending the
// terrain correction or removing neighbours below it.
export function registerTower({id,name,title,assetName,x,z,top,plan,coll,far,walls,radius,meshRadius=radius,notes,
  gu='인천 연수구',seoul=false,dem=3,treeRadius=27,treeOffset=[0,0],ry=0,plat,groundOffset,excludeYards,viewColl,viewWalls,
  preserveYardRows,preserveRelief,groundsByOutline,excludeUnderstory}){
  const glb='models/heroes/'+id+'.glb';
  // Keep other sites' numeric literals (including -0 and trailing .0) intact.
  const read=(path,parser=JSON.parse)=>parser(fs.readFileSync('public/'+path+'.json','utf8'));
  const world=read('data/world-static',parseExact),catalog=read('data/landmarks-meta',parseExact);
  const trees=read('data/landmark-tree-clear',parseExact);
  const origin=read('chunks/manifest').origin;
  const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];
  function put(list,value){
    const i=list.findIndex(a=>a.id===value.id);
    list[i<0?list.length:i]=value;
  }
  const names=read('i18n/en');
  const [lat,lon]=ll(x,z);
  put(catalog.meta,{id,r:meshRadius,far:true,near:2450,pre:300,ev:650,approxDims:true,approxFacade:true,
    emissiveNight:1,glb,ry,coll,groundOffset,viewColl,viewWalls,...(plat?.length?{plat,walkSlope:true}:{}),yOff:0});
  catalog.farShapes[id]=far;
  catalog.skyline.walls[id]=walls;
  const site={id,name,gu,lat,lon,h:top,exclusionRadius:radius,
    exclusionPoly:plan.map(([a,c])=>ll(x+a,z+c)),...(seoul?{}:{kr:1}),est:1,...(excludeYards?{excludeYards:true}:{})};
  if(preserveRelief)site.preserveRelief=true;
  if(groundsByOutline)site.groundsByOutline=true;
  if(excludeUnderstory)site.excludeUnderstory=true;
  if(preserveYardRows)site.yardFootprints=yardFootprints(site);
  put(world.heroLandmarks,site);
  world.landmarkDemY[id]=dem;
  const label=seoul?name+' 광장':'지방 랜드마크 '+name;
  // A paved forecourt can be well away from the building centre. Use
  // world offsets here, as for the entrance terrain sample.
  const treeCentre=ll(x+treeOffset[0],z+treeOffset[1]);
  putTreeCircles(trees.circles,[[...treeCentre,treeRadius,label]]);
  if(!names[name]){
    const path='public/i18n/en.json';
    fs.writeFileSync(path,fs.readFileSync(path,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  // The map carries the public place name. A contribution can instead
  // describe the unbranded model by its location and use.
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:assetName??title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes},null,2)+'\n');
  for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,key==='world-static'?0:2)+'\n');
  fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog));
}

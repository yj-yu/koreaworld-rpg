// Runs inside a fresh worker. The web worker chooses the wall, height
// and doorway. Its normal near pass keeps trim, wider streets and exclusions.
import { manifest,openMap } from './terrain.mjs';
import { readFileSync } from './build-inputs.mjs';
import { localWorker } from './local-worker.mjs';
import { boardCells,boardAreas,signedStreets } from './board-sites.mjs';
import { sampleTerrainTile,decodeSurfaceTile,pointInPoly,initTerrainOverview } from '../../../src/streamer.js';
import { shopRows } from '../../../src/worker-init-data.js';
import { add,paintAt,real } from '../../../public/props-ext/street-boards.js';
import { SEOUL_ORIGIN as O,SEOUL_HERO_LANDMARKS,heroLandmarkExclusion,
  inHeroLandmarkExclusion } from '../../../src/districts.js';
import { planChunkSigns,setSignBoards,setSignBrands,setRealSigns } from '../../../src/signs.js';

const root=new URL('../../../public/',import.meta.url);
const text=name=>JSON.parse(readFileSync(new URL(name,root)));

export async function planBoards(tiles) {
  const cells=boardCells(manifest,tiles);
  if (!cells.length) return {rows:[]};
  const {brands,look}=text('data/sign-brands.json');
  const map=await openMap();
  try {
    initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(new URL(manifest.terrain.overview,root))).buffer);
    let init;
    const dispatch=await localWorker(manifest,data=>{init=data;});
    setSignBrands(brands,look);
    for (const area of boardAreas(cells)) add(area,text('data/street-boards/'+area+'.json'));
    setSignBoards(paintAt);
    for (const area of signedStreets(cells.map(([,c])=>c)))
      real.add(area,text('data/street-signs/'+area+'.json'));
    setRealSigns(real);
    const heroes=SEOUL_HERO_LANDMARKS.map(l=>heroLandmarkExclusion(l,
      lon=>(lon-O.lon)*O.kx,lat=>(O.lat-lat)*O.kz));
    const {models}=look,cache=new Map(),rows=[];
    for (const [key,c] of cells) {
      const {tx,tz}=c;
      const {shop,coll,shopTrim}=await dispatch({type:'build',id:rows.length+1,
        lod:'near',...await map.cell(tx,tz,'near')},'built');
      const source=text('chunks/'+c.sFile);
      if (!Array.isArray(source) || c.s!=null && c.s!==source.length ||
          source.some(r=>!Array.isArray(r) || !r.slice(0,4).every(Number.isFinite) ||
            typeof r[4]!=='string' || !r[4].trim())) throw Error('Check shop file '+key);
      const shops=shopRows(init.commSigns?.get(key),source);
      // Match the candidate set in the streamer's sCtx. The original sign
      // planner does the precise face and room tests for every shop.
      const x=tx*500,z=tz*500;
      const near=heroes.filter(l=>l && l.x>x-200 && l.x<x+700 && l.z>z-200 && l.z<z+700);
      for (let i=0;i<models.length;i+=3)
        if (Math.abs(models[i]-x-250)<400 && Math.abs(models[i+1]-z-250)<400)
          near.push({x:models[i],z:models[i+1],r:models[i+2]});
      const outsideModel=(x,z)=>!near.some(l=>inHeroLandmarkExclusion(l,x,z));
      const plain=b=>outsideModel((b.x0+b.x1)/2,(b.z0+b.z1)/2);
      for (let a=(tx>>1)-1;a<=(tx>>1)+1;a++) for (let b=(tz>>1)-1;b<=(tz>>1)+1;b++) {
        const name=a+','+b;
        if (!cache.has(name)) cache.set(name,decodeSurfaceTile(await map.ground(a,b)));
      }
      const heightAt=(u,v)=>sampleTerrainTile(cache.get(Math.floor(u/1000)+','+Math.floor(v/1000)),u,v);
      const items=planChunkSigns(shops,{shop,blds:coll,pip:pointInPoly,signFaces:init.signFaces.get(key),
        signMountCm:manifest.signMountCm?.[key],maxSigns:1200,shopTrim,fronts:init.tables[20],
        plain,outsideModel,bldgColors:init.bldgColors,tileKey:key,heightAt,trackRooms:true,rooms(){}});
      rows.push({key,tx,tz,items});
    }
    return {rows,faces:look.faces};
  } finally { map.restore(); }
}

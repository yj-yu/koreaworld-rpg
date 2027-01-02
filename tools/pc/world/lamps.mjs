// Offline placement for the PC street renderer. Dimensions and exclusion
// tests come from the game. Pole spacing and photometry are estimates.
import { readFileSync } from './build-inputs.mjs';
import { createHash } from 'node:crypto';
import { Document,NodeIO } from '@gltf-transform/core';
import { BoxGeometry,CylinderGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ChunkCollider,decodeSurfaceTile,sampleTerrainTile } from '../../../src/streamer.js';
import { colorPart,createPropBlocker,LED_Y,placeStreetlights,lampParts } from '../../../src/props/streetlights.js';
import { shelterPaint } from './shelter-paint.mjs';
import { shelterId,shelterModel } from './shelter.mjs';
import { placePoles } from '../../../src/street-poles.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

export const onsongId='fixtures/onsong';
export const lampId='fixtures/street-led',teeId='fixtures/campus-led';
const data=JSON.parse(readFileSync(new URL('../../../public/data/traffic-meta.json',import.meta.url)));
const fixture=(row,detail)=>{
  const [cyl,a,b,c,d,x,y,z,index]=row;
  const n=detail && d>6 ? 32 : d;
  const shape=cyl ? new CylinderGeometry(a,b,c,n) : new BoxGeometry(a,b,c);
  return colorPart(shape,x,y,z,data.polePal[index]);
};

// The light projects back from the utility pole over the pavement. Match
// the original service-lane pools, 1.6 metres inward from the pole foot.
const alleyId='fixtures/alley-led',arm=1.6,alleyHeight=6.25;
function alley(detail) {
  const metal=[],leds=[];
  const cast=[.49,.49,.46], dark=[.11,.12,.13], zinc=[.31,.34,.38];
  const add=(g,x,y,z,c=zinc)=>metal.push(colorPart(g,x,y,z,c));
  const tube=(a,b,h,y,col)=>add(new CylinderGeometry(a,b,h,detail?24:8),0,y,0,col);
  const box=(a,b,c,x,y,z,col)=>add(new BoxGeometry(a,b,c),x,y,z,col);
  tube(.13,.19,10.5,4.75,cast);
  box(1.8,.1,.1,0,9.3,0);
  box(1.2,.08,.08,0,8.5,0);
  box(arm,.078,.078,-arm/2,alleyHeight+.102,0,zinc);
  box(.52,.112,.245,-arm,alleyHeight+.064,0,dark);
  leds.push(colorPart(new BoxGeometry(.448,.032,.205),-arm,alleyHeight+.012,0,[1,.87,.68]));
  // Junction box, clamped brace, insulators and striped impact guard.
  for (let i=0;i<5;i++)
    tube(.192,.192,.13,.54+.13*i,i%2?[.85,.51,.04]:[.046,.052,.06]);
  box(.19,.32,.09,0,2.45,.204,dark);
  if (detail) {
    for (const h of [6.034,6.35]) tube(.163,.163,.056,h,zinc);
    add(new BoxGeometry(.75,.046,.048).rotateZ(-.41),-.485,6.2,0);
    for (const x of [-.75,-.37,.37,.75]) {
      add(new CylinderGeometry(.032,.032,.172,12),x,9.413,0,dark);
      for (let i=0;i<3;i++)
        add(new CylinderGeometry(.046,.063,.022,12),x,9.4+i*.033,0,[.57,.66,.6]);
    }
    box(.125,.035,.011,0,2.53,.252,[.035,.046,.048]);
    box(.164,.27,.015,0,2.45,.251,zinc);
    for (let i=-4;i<=4;i++) box(.019,.026,.22,-arm+i*.055,alleyHeight+.13,0);
  }
  return {metal,leds};
}

export async function lampModel(detail,id,art) {
  if (id===onsongId) return (await import('./onsong-model.mjs')).postModel(detail);
  if (id?.startsWith('fixtures/shop-')) {
    const {shopModel}=await import('./shop-models.mjs');
    return shopModel(detail,id);
  }
  if (id===shelterId) return shelterModel(detail,data,art);
  if (![lampId,alleyId,teeId].includes(id)) throw Error('Unknown street fixture');
  const doc=new Document(), buffer=doc.createBuffer(), scene=doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  const parts=lampParts(data,id===teeId);
  const {metal,leds}=id===alleyId?alley(detail):{
    metal:parts.filter(p=>p[8]!==2).map(p=>fixture(p,detail)),
    leds:parts.filter(p=>p[8]===2).map(p=>fixture(p,detail))};
  if (!leds.length || !metal.length) throw Error('Streetlight parts unavailable');
  if (detail && id!==alleyId) {
    // Sealed lens, heat fins, cap bands and a bolted collar at the arm.
    // The LED stays at the original height and the service hatch faces the path.
    const add=(g,x,y,z,c=1)=>metal.push(colorPart(g,x,y,z,data.polePal[c]));
    for(const [,,,,,x,y,z] of parts.filter(p=>p[8]===2)) {
      for(let i=-5;i<=5;i++) add(new BoxGeometry(.017,.022,.268),x+i*.056,y+.134,z,3);
      for(const sign of [-1,1]) {
        add(new BoxGeometry(.62,.028,.021),x,y,z+.131*sign,0);
        add(new BoxGeometry(.021,.028,.243),x+.299*sign,y,z,0);
      }
    }
    for(const y of [9.76,9.87,9.96]) add(new CylinderGeometry(.089,.089,.03,24),0,y,0);
    add(new CylinderGeometry(.105,.082,.082,24),0,10.023,0,0);
    for (const z of [-.08,.08]) add(new CylinderGeometry(.012,.012,.019,6).rotateX(Math.PI/2),.14,10,z);
    add(new BoxGeometry(.33,.066,.146),.18,9.95,0,0);
  }
  function mesh(name,geos,light=false) {
    const merged=mergeGeometries(geos,false);
    const attr=(type,list)=>doc.createAccessor().setType(type).setArray(list).setBuffer(buffer);
    const m=doc.createMaterial(name).setRoughnessFactor(light ? .24 : .46).setMetallicFactor(light?0:.58);
    if (light) m.setEmissiveFactor([1,.86,.69]);
    const p=doc.createPrimitive().setMaterial(m).setIndices(attr('SCALAR',merged.index.array));
    for (const [key,src] of [['POSITION','position'],['NORMAL','normal'],['COLOR_0','color']])
      p.setAttribute(key,attr('VEC3',merged.attributes[src].array));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
    for (const g of [...geos,merged]) g.dispose();
  }
  mesh('pole',metal);
  mesh('led',leds,true);
  return Buffer.from(await new NodeIO().writeBinary(doc));
}

const fixtures=[lampId,alleyId,teeId,shelterId];
export async function lampGroups(parts,overrides) {
  const groups=[];
  for(const id of fixtures) {
    const art=id===shelterId?await shelterPaint(data):undefined;
    groups.push(await fixtureGroup(id,parts,overrides,art));
  }
  return groups;
}

export async function fixtureGroups(parts,overrides) {
  // Keep the storefront builder out of regional road worker imports.
  const {shopIds}=await import('./shop-models.mjs');
  const groups=await lampGroups(parts,overrides);
  const {dropProfile}=await import('./onsong-model.mjs');
  groups.push({...await fixtureGroup(onsongId,parts,overrides),onsongWire:dropProfile()});
  for (const [slot,id] of shopIds.entries()) {
    const group=await fixtureGroup(id,parts,overrides);
    groups.push({...group,shopSlot:slot});
  }
  return groups;
}

// Like a vehicle or landmark, keep the generated reference after any
// installed hand-made tier. The live renderer can lose a package mid-trip.
export async function fixtureGroup(id,parts,overrides,art) {
  const shop=id?.startsWith('fixtures/shop-') ? (await import('./shop-models.mjs')).shopIds.indexOf(id)+1 : 0;
  if (!fixtures.includes(id) && !shop && id!==onsongId) throw Error('Unknown fixture');
  const variants=[],reference=await lampModel(false,id,art);
  const make=async(tier,bytes)=>{
    const variant=await parts(id,tier,{sha256:createHash('sha256').update(bytes).digest('hex'),
      credit:id===onsongId ? 'KO-OP, public/app-ext/north-onsong-post.js and north-onsong-paint.js' :
        shop ? 'KO-OP, public/props/shop-fronts.js and shop-alley-shapes.js' :
        'KO-OP, traffic-meta, src/props, tools/pc/world',license:'AGPL-3.0'},'prop',bytes);
    // Hand-made tiers below keep their materials and instance channels.
    if (shop) for (const part of variant.parts??[]) part.shopFinish=shop;
    return variant;
  };
  let detail=false;
  if (overrides) {
    const {native,models,dir}=overrides;
    const rules=native[id]??{};
    if (Object.keys(rules).some(k=>!['ultra','detail'].includes(k))) throw Error('Unknown fixture tier '+id);
    const {actorFile,checkFixture}=await import('./art.mjs');
    for (const tier of ['ultra','detail']) {
      if (rules[tier]) {
        const {authoredVariant}=await import('../unreal.mjs');
        variants.push(await authoredVariant(rules[tier],tier,reference,id));
      }
      const file=actorFile(dir,id,tier);
      if (!file) continue;
      const entry=await checkFixture(models[id]?.[tier],reference,file,id);
      variants.push(await parts(id,tier,entry,'prop',file));
      if (tier==='detail') detail=true;
    }
  }
  if (!detail) variants.push(await make('detail',await lampModel(true,id,art)));
  variants.push(await make('base',reference));
  return {id,category:'prop',variants};
}

export function roadLighting(manifest,region,tx,tz,source) {
  const ground=decodeSurfaceTile(source),coll=new ChunkCollider(),roads=[],pages=[],shops=new Map();
  const roadsByChunk=new Map();
  if (ground.tx!==tx || ground.tz!==tz) throw Error('Wrong light placement tile');
  const ox=tx*size,oz=tz*size;
  const inside=(x,z)=>x>=ox && x<ox+size && z>=oz && z<oz+size;
  const streamer={hasTerrainAt:inside,korea:region.korea};
  const blocked=createPropBlocker({manifest,streamer,coll});
  // Reserve the surveyed row at pole feet only. The same arm can
  // still illuminate pavement across the other side of the boundary.
  const isBlocked=(x,z,margin,lit,foot)=>
    foot && streamer.korea?.north?.lampRow?.(x,z) || blocked(x,z,margin,lit,foot);
  const {n,x0,z0,cell,cover}=ground;
  const heightAt=(x,z)=>sampleTerrainTile(ground,x,z);
  const coverAt=(x,z)=>inside(x,z)?cover[Math.round((z-z0)/cell)*n+Math.round((x-x0)/cell)]:3;
  const point=(x,y,z)=>[(oz-z)*100,(x-ox)*100,y*100];
  function include(key,reply) {
    coll.setChunk(key,reply.coll,reply.bounds);
    coll.setRoad(key,reply.road,reply.roadSegs);
    roads.push(...(reply.roadSegs || []));
    if (reply.roadSegs?.length) roadsByChunk.set(key,reply.roadSegs);
    pages.push({shop:reply.shop?.pos,road:reply.road});
    if (reply.shop) shops.set(key,reply.shop);
  }
  function finish() {
    const list=placeStreetlights({roads,cx:ox+size/2,cz:oz+size/2,R:size*Math.SQRT1_2+10,
      maxCount:Infinity,heightAt,coverAt,isBlocked,requireSidewalk:true,pavedAt:(x,z)=>coll.kindAt(x,z)===2});
    const instances=[],lights=[];
    for (const p of list) {
      if (!inside(p.x,p.z)) continue;
      const walk=coll.sidewalkAt(p.x,p.z,2);
      const y=Math.abs(walk-p.y)<.6 ? walk : p.y;
      const foot=point(p.x,y,p.z),head=point(p.hx,y+LED_Y,p.hz);
      if (![...foot,...head,p.yaw].every(Number.isFinite)) throw Error('Invalid lamp');
      instances.push({asset:lampId,location:foot,scale:[1,1,1],yaw:-p.yaw*180/Math.PI});
      lights.push([...head,0]);
    }
    const poles=placePoles({roads,heightAt,maxCount:Infinity,
      isBlocked:(x,z)=>!inside(x,z) || coverAt(x,z)===3 || blocked(x,z)});
    const adjacent=(x,z)=>instances.some(row=>Math.hypot(
      row.location[1]-(x-ox)*100,row.location[0]-(oz-z)*100)<340);
    for(const p of poles) {
      if(adjacent(p.x,p.z)) continue;
      const x=p.x-arm*Math.cos(p.yaw),z=p.z+arm*Math.sin(p.yaw);
      if (!inside(x,z) || coverAt(x,z)===3 || blocked(x,z)) continue;
      instances.push({asset:alleyId,location:point(p.x,p.y,p.z),scale:[1,1,1],yaw:-p.yaw*180/Math.PI});
      lights.push([...point(x,p.y+alleyHeight,z),1]);
    }
    return {instances,lights};
  }
  async function furnish(lamps,trees,signs) {
    const {streetFurniture}=await import('./street-furniture.mjs');
    return streetFurniture({tx,tz,coll,roads,pages,manifest,region,blocked,inside,coverAt,heightAt,lamps,trees,signs});
  }
  return {include,finish,furnish,coll,roads,roadsByChunk,shops};
}

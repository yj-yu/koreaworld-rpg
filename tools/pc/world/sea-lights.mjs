// The original landmark ids, source heights and grouped flash periods.
// As in the browser, unlit historic towers and unmodelled pier lights
// have no beam. A light never creates another tower or collision shape.
import {LIGHTS,SEEN,beams} from '../../../public/nature/sea-lights.js';
import {TERRAIN_TILE_SIZE as size} from '../../../src/chunk-format.js';
import {decodeSurfaceTile,sampleTri} from '../../../src/streamer.js';
import {existsSync,readFileSync} from './build-inputs.mjs';

// Many original sites include the keeper's house or a headland. Their
// geometric centre is not the centre of the lantern. Select its upper
// emissive band, or the painted glazing in models with merged materials.
// Values below are vertex colours from those base GLBs, not new paint.
const panes=new Set(['Blue green lantern glazing','Lantern panes','Olive shaded glazing']);
const tint=new Map([
  ['seogwipo-marado-lighthouse',[61,99,99]],['jeju-chujado-lighthouse',[19,41,51]],
  ['sinan-hongdo-lighthouse',[6,13,21]],['yeosu-baekyado-lighthouse',[48,74,82]],
  ['yeosu-sorido-lighthouse',[128,173,189]],['pohang-homigot-lighthouse',[49,74,77]],
  ['taean-ongdo-lighthouse',[222,188,108]],
]);
const lenses=new Map();
let reader;
async function lens(id,height) {
  if(lenses.has(id)) return lenses.get(id);
  const path=new URL('../../../public/models/heroes/'+id+'.glb',import.meta.url);
  if(!existsSync(path)) return;
  if(!reader) {
    const {NodeIO}=await import('@gltf-transform/core');
    const {KHRMeshQuantization}=await import('@gltf-transform/extensions');
    reader=new NodeIO().registerExtensions([KHRMeshQuantization]);
  }
  const doc=await reader.readBinary(readFileSync(path));
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  const rgb=tint.get(id),weathered=id==='sinan-gageodo-lighthouse';
  let count=0;
  for(const node of doc.getRoot().listNodes()) {
    const M=node.getWorldMatrix();
    for(const p of node.getMesh()?.listPrimitives()??[]) {
      const mat=p.getMaterial(),pos=p.getAttribute('POSITION'),col=p.getAttribute('COLOR_0');
      if(!rgb && !weathered && !panes.has(mat?.getName()) && !mat?.getEmissiveFactor().some(v=>v>0)) continue;
      const v=[],paint=[];
      for(let i=0;i<pos.getCount();i++) {
        pos.getElement(i,v);
        const project=j=>M[j]*v[0]+M[j+4]*v[1]+M[j+8]*v[2]+M[j+12];
        const y=project(1);
        if(y<height-6) continue;
        if(rgb) {
          if(!col) continue;
          col.getElement(i,paint);
          if(rgb.some((c,k)=>Math.round(paint[k]*255)!==c)) continue;
        }
        if(id==='sinan-hongdo-lighthouse' && y<6.7) continue; // same paint on the access door
        const x=project(0),z=project(2);
        // The weathered Gageodo glass is a varying tint. Its original
        // round profile in gen_hero_sinan_gageodo_lighthouse.py is stable.
        if(weathered && (y<5.29 || y>6.55 || Math.abs(Math.hypot(x,z)-.87)>.015)) continue;
        for(const [j,d] of [x,y,z].entries()) {
          lo[j]=Math.min(lo[j],d);hi[j]=Math.max(hi[j],d);
        }
        count++;
      }
    }
  }
  if(count<8 || hi[1]-lo[1]<.1 || hi[1]-lo[1]>4 || hi[0]-lo[0]>6 || hi[2]-lo[2]>6) return;
  const centre=lo.map((a,i)=>(a+hi[i])/2);
  if(!centre.every(Number.isFinite) || Math.hypot(centre[0],centre[2])>=25) return;
  lenses.set(id,centre);
  return centre;
}

async function mount(site,height) {
  if(!site || site.asset!=='models/heroes/'+site.id) return;
  const bulb=await lens(site.id,height);
  if(!bulb) return;
  const [x,y,z]=bulb,[n,e,u]=site.location,[sn,se,su]=site.scale;
  const a=site.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [n-100*(c*z*sn+s*x*se),e+100*(c*x*se-s*z*sn),u+100*y*su];
}

// Store metre-accurate positions as local UE centimetres. Use a neighbour
// only when that DEM already belongs to this inspection. The distant
// fallback is the source's own datum, superseded by a resolved owner.
export async function tileSeaLights(tx,tz,grids,origin,landmarks=[]) {
  const ox=tx*size,oz=tz*size,rows=[];
  for(const [index,l] of LIGHTS.entries()) {
    const [id,lat,lon,h,,,,ground]=l;
    const x=(lon-origin.lon)*origin.kx,z=(origin.lat-lat)*origin.kz;
    const dx=Math.max(0,ox-x,x-ox-size),dz=Math.max(0,oz-z,z-oz-size);
    if(dx*dx+dz*dz>=SEEN*SEEN) continue;
    const value=grids.get(Math.floor(x/size)+','+Math.floor(z/size));
    const g=value instanceof ArrayBuffer?decodeSurfaceTile(value):value;
    const y=g?sampleTri(g.heights,g.n,g.n,g.x0,g.z0,g.cell,x,z,g.cover):NaN;
    const resolved=Number.isFinite(y);
    const lamp=Math.max(ground,resolved?y:0)+h-1.6;
    const group=beams(l);
    const mounted=resolved?await mount(landmarks.find(s=>s.id===id),h):undefined;
    rows.push({id,index,location:[(oz-z)*100,(x-ox)*100,lamp*100],mounted,
      resolved,turn:group[0].turn,behind:group.map(p=>p.behind)});
  }
  return rows.length?rows:undefined;
}

// One indexed floor per outdoor pool. The web builder already has the
// surveyed outline, mitred return, triangulation, colours and deck grade.
// Switch its finish, never stack a second reflecting polygon on top.
import { Color } from 'three';
import { poolGeometry,poolWater } from '../../../public/hanriver/han-water.js';
import { jointAxes,jointHalfWidth,jointStep } from '../../../public/hanriver/pool-season.js';
import { poolCatalogue } from './pool-catalogue.mjs';
import { hanDocument,riverEntry } from './han-stage.mjs';

function surface(pool,tx,tz) {
  const runs=[];
  poolGeometry({Color},[pool],{add:row=>runs.push(row)},()=>false);
  const {p,n,c,i}=runs[0].G;
  const count=pool.p.length;
  // Three separate four-corner faces per rim segment follow the floor.
  if (p.length!==n.length || n.length!==c.length || (p.length/3-count)%12 ||
      i.length!==3*(count-2)+(p.length/3-count)*1.5) throw Error('Unknown pool surface '+pool.id);
  const axes=jointAxes(pool.p);
  const uv=[],tags=[],xyz=[];
  for (let j=0;j<p.length;j+=3) {
    const x=p[j],y=p[j+1],z=p[j+2],k=j/3-count;
    xyz.push(x-(tx+.5)*1000,y,z-(tz+.5)*1000);
    if (k<0) {
      // At grazing angles a coplanar stripe can shimmer. Match the
      // original joint axes within the floor triangles and filter in UE.
      for (const a of axes) uv.push(z*a.c-x*a.s-a.lo);
      tags.push(jointStep,jointHalfWidth);
    } else {
      const corner=k%4,base=j-corner*3,face=Math.floor(k%12/4);
      const length=Math.hypot(p[base+9]-p[base],p[base+11]-p[base+2]);
      const span=Math.hypot(p[base+3]-p[base],p[base+4]-p[base+1],p[base+5]-p[base+2]);
      uv.push(corner>=2?length:0,corner===1||corner===2?span:0);
      tags.push(-1-face,length);
    }
  }
  return {name:'hangang-pool',xyz:Float32Array.from(xyz),normals:Float32Array.from(n),
    colors:Float32Array.from(c),indices:Uint32Array.from(i),uv:Float32Array.from(uv),tags:Float32Array.from(tags),
    tint:[1,1,1],finish:[.67,0]};
}

export async function stagePools(tiles,cache,parts,plan=poolCatalogue()) {
  const groups=[];
  const dye=new Color(poolWater.color).toArray();
  const glow=new Color(poolWater.emissive).multiplyScalar(poolWater.emissiveIntensity).toArray();
  for (const [index,pool] of plan.pools.entries()) {
    const [x,z]=pool.p[0],tx=Math.floor(x/1000),tz=Math.floor(z/1000);
    if (tiles && !tiles.has(tx+'_'+tz)) continue;
    const id='exhibits/hangang-pool-'+pool.id+'/'+index;
    const row=surface(pool,tx,tz);
    const source=riverEntry(id,[row]);
    source.credit='Overture Maps Foundation, OpenStreetMap contributors, KO-OP. See public/data/hangang-pools.json';
    source.license='ODbL. Review LICENSE-DATA.md';
    const art=cache.get(id,'base',source)??await parts(id,'base',source,'prop',null,hanDocument([row]));
    if (art.parts.length!==1 || art.parts[0].sourceNode!==row.name) throw Error('Unmatched pool '+pool.id);
    groups.push({id,category:'prop',display:[tx,tz,-50000,50000,0],variants:[art],
      pool:[plan.revision,index,...dye,poolWater.roughness,...glow,poolWater.metalness]});
  }
  return groups;
}

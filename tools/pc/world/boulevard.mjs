// Estimated street planting in the isolated near-tile worker. Positions,
// height, angle and spacing come from the original sidewalk prop layout.
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { CANOPY_R, GRATE_HALF, placeSidewalkProps } from '../../../src/props/sidewalk-props-placement.js';

// Conservative horizontal radii per unit of scale across the base and
// grown trees. Keep the original narrow crown on the taller avenue tree.
const ginkgo='models/tree-ginkgo';
const radius={[ginkgo]:.38,'models/tree-pine':.51,'models/tree-zelkova':.56};
// The PC catalogue has three species. A Seoul plane or cherry cell keeps
// the source height but shares the deciduous proxy until its art is present.
const species=[ginkgo,'models/tree-zelkova','models/tree-pine','models/tree-zelkova','models/tree-zelkova'];
const grateScale=GRATE_HALF/.72; // seoul-tree-grate.glb is 1.44 m square
const margin=GRATE_HALF+.03;

function paving(coll,p) {
  const y=coll.sidewalkAt(p.x,p.z);
  if (!Number.isFinite(y) || Math.abs(y-p.y)>.4 || coll.inTrafficLane(p.x,p.z,y,true)) return;
  if (coll.onTrack(p.x,p.z,Math.SQRT2*margin)) return;
  const dx=Math.cos(p.yaw)*margin,dz=-Math.sin(p.yaw)*margin;
  let lo=y,hi=y;
  const corners=[];
  for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0]]) {
    const x=p.x+dx*u-dz*v,z=p.z+dz*u+dx*v;
    const h=coll.sidewalkAt(x,z);
    if (!Number.isFinite(h) || coll.inTrafficLane(x,z,h,true)) return;
    // The road shader reserves the band at 2.35 m for tactile paving.
    const edge=coll.walkEdge(x,z);
    if (edge==null || edge<.32 || edge>2.35-.15) return;
    lo=Math.min(lo,h);
    hi=Math.max(hi,h);
    if (hi-lo>.04) return;
    if (u && v) corners.push([x,z,h]);
  }
  // The opposite side and collector streets can be estimates in the
  // source. Require a continuous pavement even between the nine probes.
  for (let i=0;i<4;i++) {
    if (!coll.crossingPaved(corners[i],corners[(i+1)%4],true)) return;
    if (i<2 && !coll.crossingPaved(corners[i],corners[i+2],true)) return;
  }
  return {y,hi};
}

function candidates({tx,tz,coll,roads,blocked,inside,coverAt,heightAt,trees=[],avoid=[]},clear=[]) {
  if (!roads.some(r=>!r.bridge && (r.c===3 || (r.c===1 || r.c===2) && r.sidewalkRuns?.length))) return [];
  const ox=tx*size,oz=tz*size;
  const keep=avoid.slice(),selected=[];
  for (const {asset,location:[n,e],scale} of trees) {
    const r=(radius[asset]??.56)*Math.max(scale[0],scale[1]);
    const x=ox+e/100,z=oz-n/100,d=r+CANOPY_R+.2;
    if (x>=ox-d && x<ox+size+d && z>=oz-d && z<oz+size+d) keep.push({x,z,r});
  }
  const cx=ox+size/2,cz=oz+size/2,R=size*Math.SQRT1_2+10;
  const treeClear=clear.filter(([x,z,r])=>Math.abs(x-cx)<=R+r && Math.abs(z-cz)<=R+r);
  const planted=placeSidewalkProps({roads,cx,cz,R,treeClear,
    isBlocked:(x,z)=>!inside(x,z) || blocked(x,z),heightAt,coverAt,avoid:keep});
  for (const p of planted.trees) {
    if (!inside(p.x,p.z) || blocked(p.x,p.z,CANOPY_R)) continue;
    const surface=paving(coll,p);
    if (surface) selected.push({...p,surface});
  }
  return selected;
}

function layout({tx,tz},list) {
  const result={trees:[],grates:[]},ox=tx*size,oz=tz*size;
  for (const p of list) {
    const {surface}=p,asset=species[p.k??0],width=CANOPY_R/radius[asset];
    const yaw=-p.yaw*180/Math.PI;
    const at=y=>[(oz-p.z)*100,(p.x-ox)*100,y*100];
    result.trees.push({asset,location:at(surface.y),scale:[width,width,p.h],yaw});
    if (p.soil) continue;
    // The existing iron has a buried skirt and a +42 mm rim. Keep the
    // original 23 mm reveal above the highest point of the small slope.
    result.grates.push({asset:'models/seoul-tree-grate',location:at(surface.hi-.019),
      scale:[grateScale,grateScale,1],yaw});
  }
  return result;
}

export function boulevard(options) {
  return layout(options,candidates(options));
}

export async function regionalBoulevard(options) {
  const {treeClear}=await import('./groundcover.mjs');
  const list=candidates(options,treeClear);
  if (!list.length) return layout(options,list);
  const {regionalTrees}=await import('./regional-trees.mjs');
  return layout(options,await regionalTrees(list,options));
}

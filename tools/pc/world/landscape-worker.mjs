import { existsSync,mkdirSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { parentPort,workerData } from 'node:worker_threads';
import { setImmediate as turn } from 'node:timers/promises';
import { publish } from './protocol.mjs';
import { manifest,validTile } from './terrain.mjs';
import { tileCanopy } from './canopy.mjs';
import { landscapePlan } from './scenery.mjs';
import { openLandscape } from './landscape.mjs';
import { distantScenery,vistaEdge } from './landscape-outer.mjs';

const {folder,range}=workerData;
const folders=[null,join(folder,'Vista'),join(folder,'District')];
for(const path of folders.slice(1)) mkdirSync(path,{recursive:true});
const ready=[null,new Map(),new Map()];
const source=await openLandscape();
const horizon=distantScenery(folder,range.vista,source.ground,ready[1]);
let pending,active=false,reported=false;
const idOf=(x,z)=>x+'_'+z;
function prune([x,z]) {
  for(const level of [1,2]) {
    const keep=(level===1?range.vista:range.district)+1;
    for(const [id,[a,b]] of ready[level]) {
      if(Math.abs(a-x)<=keep && Math.abs(b-z)<=keep) continue;
      for(const ext of ['.kwr','.json','.ktf']) rmSync(join(folders[level],id+ext),{force:true});
      ready[level].delete(id);
    }
  }
}
async function paint() {
  active=true;
  while(pending) {
    const centre=pending;
    pending=null;
    prune(centre);
    let outer;
    const startHorizon=()=>{
      if (!horizon || outer) return;
      const moved=()=>pending && (centre[0]!==pending[0] || centre[1]!==pending[1]);
      outer=horizon(centre,moved).catch(error=>{
        if (!reported) parentPort.postMessage({warning:'Horizon '+error.message});
        reported=true;
      });
    };
    for(const {x,z,level} of landscapePlan(centre,range,validTile)) {
      if(pending) break;
      if (level===2) startHorizon();
      const id=idOf(x,z),file=join(folders[level],id);
      if(ready[level].has(id)) continue;
      if(level===2 && existsSync(join(folder,'Regions',id+'.kwr'))) continue;
      try {
        const result=await source.render(x,z,level);
        if(result) {
          // The mesh is the commit point. Landmark placements and tree
          // counts must be complete when the renderer discovers it.
          let canopy;
          if(result.trees) {
            let sum=0;
            for(let i=24;i<result.trees.length;i+=20) sum+=result.trees.readFloatLE(i);
            canopy=tileCanopy(centre[5],manifest.origin,z,sum/result.trees.readUInt32LE(12)/100);
          }
          if(result.instances.length || result.treeCounts) publish(file+'.json',JSON.stringify({
            layout:{axes:['north','east','up'],units:'cm',instances:result.instances,treeCounts:result.treeCounts,canopy}
          }));
          else rmSync(file+'.json',{force:true});
          if (level===2) {
            if (result.treeIssue && !reported) {
              parentPort.postMessage({warning:id+' '+result.treeIssue});
              reported=true;
            }
            if (result.trees) publish(file+'.ktf',result.trees);
            else rmSync(file+'.ktf',{force:true});
          }
          publish(file+'.kwr',result.bytes);
        }
        ready[level].set(id,[x,z,level===1 && horizon && result ? vistaEdge(result.bytes) : undefined]);
      } catch(e) {
        // Do not retry an unavailable tile on every camera turn.
        if (e.code==='ENOSPC' || e.code==='EACCES') throw e;
        ready[level].set(id,[x,z]);
        if(!reported) parentPort.postMessage({warning:id+' '+e.message});
        reported=true;
      }
      // Consume a queued jump before starting another expensive district.
      await turn();
    }
    if (!pending) startHorizon();
    const backdrop=await outer;
    if (!pending) parentPort.postMessage({centre,ready:ready.slice(1).map(m=>m.size),backdrop});
  }
  active=false;
}
parentPort.on('message',centre=>{
  pending=centre;
  if(!active) paint().catch(error=>{source.close();throw error;});
});

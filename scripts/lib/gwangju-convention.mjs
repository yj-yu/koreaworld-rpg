import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerFiles } from '../watermark-assets.mjs';
import { exportLeveled } from './leveled-kit.mjs';
import { gwangjuMaterial } from './gwangju-convention-material.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

const script = fileURLToPath(new URL('../blender/gen_hero_civic_gwangju_convention.py',import.meta.url));
const round = x => +x.toFixed(3);
const outline = shape => ({...shape,pts:shape.pts.map(p=>p.map(round))});

// Blender receives the actual roof tips and bridge outline from the original
// hall. The surfaces, steps and camera walls come back in that same frame.
export async function writeConvention(L,id,plan) {
  const folder = mkdtempSync(join(tmpdir(),'gwangju-'));
  const input = join(folder,'plan.json'), output = join(folder,'arcade.json');
  const finish = gwangjuMaterial(L);
  try {
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',script,'--',input,output],{stdio:'inherit'});
    const model = JSON.parse(readFileSync(output,'utf8'));
    for (const [n,[corners,idx]] of model.meshes.entries()) {
      const triangles = (n ? L.d : L.b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),corners.map(v=>v.slice(3,6)),
        corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
      if (triangles*3!==idx.length) throw Error('Gwangju arcade lost triangles');
    }

    // Keep the canonical watermark path even for isolated HERO_OUT previews.
    const preview = process.env.HERO_OUT;
    mkdirSync(join(folder,'models/heroes'),{recursive:true});
    const stats = await exportLeveled(L,id,{finish,root:folder});
    const file = join('models/heroes',id+'.glb');
    writeFileSync(join(preview || 'public/models/heroes',id+'.glb'),readFileSync(join(folder,file)));
    if (!preview) {
      registerArcade(id,{
        solids:model.solids.map(outline),
        plat:model.plat.map(p=>({...outline(p),slope:p.slope.map(v=>+v.toFixed(8))})),
      });
      registerFiles([join('public',file)]);
    }
    console.log(stats);
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

// One 10 m grid window anchored under the existing hall (-12140,268480).
// These are design levels relative to either in-game terrain, not DEM data.
// The plaza is on a single level as far as the first riser and the underpass.
export function gwangjuPad() {
  const spans = [[4,-1,5],[5,-6,5],[6,-6,5],[7,-6,5],[8,-6,3],
    [9,-5,1],[10,-5,1],[11,-4,1],[12,-3,2],[13,-1,1]];
  return [-13,268,50*105+88,spans.flatMap(([z,a,b]) =>
    Array.from({length:b-a+1},(_,i)=>[z*105+a+i,0]))];
}

function replace(file, before, after) {
  const text = readFileSync(file,'utf8');
  if (text.split(before).length!==2) throw Error('Unexpected registration format '+file);
  if (before!==after) writeFileSync(file,text.replace(before,()=>after));
}

function grade() {
  const path = 'public/data/korea-atlas.json';
  const {pads} = JSON.parse(readFileSync(path)).cfg;
  const pad = gwangjuPad();
  const [tx,tz,q,cells] = pad, touched = new Set(cells.map(([k])=>k+q));
  const next = [...pads];
  for (const [i,[x,z,m,offsets]] of pads.entries()) {
    if (tx!==x || tz!==z) continue;
    if (q===m && offsets.length===cells.length && offsets.every(([k])=>touched.has(k+q))) {
      next[i]=pad;
    } else if (q===m || touched.has(m) || offsets.some(([k])=>m+k===q || touched.has(m+k))) {
      throw Error('Overlapping Gwangju grades');
    }
  }
  if (!next.includes(pad)) next.push(pad);
  replace(path,JSON.stringify(pads),JSON.stringify(next));
}

function registerArcade(id,{solids,plat}) {
  const prev=HONAM_OVERRIDES[id];
  // Keep the unmodified halls. The fifth item is the original link block,
  // whose last side has now been recessed as part of the new entrance.
  const old=prev.meta.coll;
  if (old[4].pts?.[0][0]!==-55 || old[8].h!==13) throw Error('Unknown hall plan');
  const coll=[...old.slice(0,4),solids[2],...old.slice(5,9),...solids.filter((_,i)=>i!==2)];
  const meta={...prev.meta,coll,plat,walkSlope:true,viewColl:coll.map((_,i)=>i)};
  // Small circles *inside* the existing 143 m tree clearance. Yard placement
  // otherwise only reads the central 60 m, leaving cars across both doors.
  const clearings = [
    [35.1459609,126.840107,42], [35.1458077,126.8406397,41], [35.1463845,126.8396424,32],
    [35.145997,126.8409683,39],
  ];
  const patch={...prev,meta,clearings};
  const indent = obj => JSON.stringify(obj,null,1).replaceAll('\n','\n ')
    .replace(/\[\s*(-?[\d.]+(?:,\s+-?[\d.]+)*)\s*\]/g,(_,v)=>'['+v.replace(/\s+/g,' ')+']');
  const updated=buildHonamPatch([],{[id]:patch});
  const original=buildHonamPatch([],{});
  replace('scripts/patches/honam-overrides.json',indent(prev),indent(patch));
  for (const path of ['public/data/landmarks-meta.json','public/data/landmark-tree-clear.json'])
    replace(path,original[path],updated[path]);
  grade();
}

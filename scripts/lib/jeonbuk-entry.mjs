import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerFiles } from '../watermark-assets.mjs';
import { exportLeveled } from './leveled-kit.mjs';
import { jeonbukFinish } from './jeonbuk-finishes.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

const script = fileURLToPath(new URL('../blender/gen_hero_civic_jeonbuk_office.py',import.meta.url));
const round = x => +x.toFixed(3);
const outline = shape => ({...shape,pts:shape.pts.map(p=>p.map(round))});
const rectangle = shape => {
  const {pts:[[a,c],[b,z],[x,d],[u,v]],h,low}=outline(shape);
  if (shape.pts.length!==4 || a!==u || c!==z || d!==v || b!==x)
    throw Error('Non-rectangular Jeonbuk support');
  return low==null ? [a,b,c,d,h] : [a,b,c,d,h,null,low];
};

// Keep the provincial office and council wing in one coordinate frame. Both
// levels use the same UVs and the same indexed collision geometry.
export async function writeJeonbuk(L,id,plan) {
  const folder = mkdtempSync(join(tmpdir(),'jeonbuk-'));
  const input = join(folder,'plan.json'), output = join(folder,'entry.json');
  const finish = jeonbukFinish(L);
  try {
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',script,'--',input,output],{stdio:'inherit'});
    const model = JSON.parse(readFileSync(output,'utf8'));
    for (const [n,[corners,idx]] of model.meshes.entries()) {
      const triangles = (n ? L.d : L.b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),corners.map(v=>v.slice(3,6)),
        corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
      if (triangles*3!==idx.length) throw Error('Jeonbuk approaches lost triangles');
    }

    // Keep the canonical watermark path even for isolated HERO_OUT previews.
    const preview = process.env.HERO_OUT;
    mkdirSync(join(folder,'models/heroes'),{recursive:true});
    const stats = await exportLeveled(L,id,{finish,root:folder});
    const file = join('models/heroes',id+'.glb');
    writeFileSync(join(preview || 'public/models/heroes',id+'.glb'),readFileSync(join(folder,file)));
    if (!preview) {
      place(id,model);
      registerFiles([join('public',file)]);
    }
    console.log(stats);
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

// The two plazas share the height of (11540,193730) under the hall.
// Include the three adjacent corners of the pivot triangle. Only raise or
// lower the 10 m nodes under the stairs and the two adjacent forecourts.
export function jeonbukPad() {
  const cells = [[-105,0],[-104,0],[1,0]];
  for (let j=2;j<=5;j++) for (let i=-5;i<=(j===2 ? 6 : 12);i++) {
    cells.push([j*105+i,0]);
  }
  return [11,193,75*105+56,cells];
}

function replace(file, before, after) {
  const text = readFileSync(file,'utf8');
  if (text.split(before).length!==2) throw Error('Unexpected registration format '+file);
  if (before!==after) writeFileSync(file,text.replace(before,()=>after));
}

function grade() {
  const path = 'public/data/korea-atlas.json';
  const {pads} = JSON.parse(readFileSync(path)).cfg;
  const pad = jeonbukPad();
  const [tx,tz,q,cells] = pad, touched = new Set(cells.map(([k])=>k+q));
  const next = [...pads];
  for (const [i,[x,z,m,offsets,,wet=[],sand=[],,paint=[]]] of pads.entries()) {
    if (tx!==x || tz!==z) continue;
    if (q===m && pads[i].length===4 && JSON.stringify(pads[i])===JSON.stringify(pad)) {
      next[i]=pad;
    } else if (q===m || touched.has(m) || [...offsets,...wet,...sand,...paint].some(([k])=>m+k===q || touched.has(m+k))) {
      throw Error('Overlapping Jeonbuk grades');
    }
  }
  if (!next.includes(pad)) next.push(pad);
  replace(path,JSON.stringify(pads),JSON.stringify(next));
}

function place(id,{solids,plat}) {
  const prev=HONAM_OVERRIDES[id];
  const old=prev.meta.coll;
  if (prev.meta.ry!==0 || old[6][0]!==-59 || !old[7].pts || old[17][0]!==71)
    throw Error('Unknown Jeonbuk footprint');
  // Keep the wings, remove the old foyer, overhead slab and four posts.
  // Both approaches and all their projections come from the same model.
  const foyer=solids.findIndex(s=>s.pts.length===17);
  if (foyer===-1) throw Error('Missing round entrance');
  const coll=[...old.slice(0,7),outline(solids[foyer]),...old.slice(8,18),
    ...solids.filter((_,i)=>i!==foyer).map(rectangle)];
  // Align the collision faces with the proud window rails, and keep the
  // viewing arm clear at oblique angles even on the upper rows.
  coll[6]=[-59,52,-22.3,26.16,21.2];
  coll[17]=[71,115,27.3,34.86,10.5];
  const meta={...prev.meta,coll,plat:plat.map(outline),walkSlope:true,viewColl:coll.map((_,i)=>i)};
  // All three circles are inside the existing tree clearance. The yard
  // generator only uses the innermost 60 m of the main circle.
  const clearings=[
    [35.8204,127.1097633,46], [35.8201476,127.10982,39], [35.8201116,127.1092873,28],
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

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerFiles } from '../watermark-assets.mjs';
import { exportLeveled } from './leveled-kit.mjs';
import { wandoFinish } from './wando-finishes.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

const script = fileURLToPath(new URL('../blender/gen_hero_ferry_wando_coastal.py',import.meta.url));
const round = x => +x.toFixed(3);
const outline = shape => ({...shape,pts:shape.pts.map(p=>p.map(round))});

// Keep the folded wings and the entryway in one coordinate frame. Both
// levels use the same UVs and the same indexed collision geometry.
export async function writeWando(L,id,plan) {
  const folder = mkdtempSync(join(tmpdir(),'wando-'));
  const input = join(folder,'plan.json'), output = join(folder,'port.json');
  const finish = wandoFinish(L);
  try {
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',script,'--',input,output],{stdio:'inherit'});
    const model = JSON.parse(readFileSync(output,'utf8'));
    for (const [n,[corners,idx]] of model.meshes.entries()) {
      const triangles = (n ? L.d : L.b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),corners.map(v=>v.slice(3,6)),
        corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
      if (triangles*3!==idx.length) throw Error('Wando approaches lost triangles');
    }

    // Keep the canonical watermark path even for isolated HERO_OUT previews.
    const preview = process.env.HERO_OUT;
    mkdirSync(join(folder,'models/heroes'),{recursive:true});
    const stats = await exportLeveled(L,id,{finish,root:folder});
    const file = join('models/heroes',id+'.glb');
    writeFileSync(join(preview || 'public/models/heroes',id+'.glb'),readFileSync(join(folder,file)));
    if (!preview) {
      place(id,plan,model);
      registerFiles([join('public',file)]);
    }
    console.log(stats);
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

// One land-only set of relative grades on the 10 m grid. Refer everything
// to (-19110,360570) under the hall so the fallback terrain follows too.
// In the two player grids the nearest water cell is 30 m away and the
// nearest road edge is over 37 m away. Do not modify shore or ground cover.
export function wandoPad() {
  const spans = [[-5,2,5],[-4,-1,5],[-3,-1,5],[-2,-1,4],[-1,1,4],[0,0,4],
    [1,1,3],[2,-3,3],[3,-4,2],[4,-4,1],[5,-4,-2]];
  return [-20,360,59*105+91,spans.flatMap(([row,a,b]) =>
    Array.from({length:b-a+1},(_,i)=>[row*105+a+i,0]))];
}

function replace(file, before, after) {
  const text = readFileSync(file,'utf8');
  if (text.split(before).length!==2) throw Error('Unexpected registration format '+file);
  if (before!==after) writeFileSync(file,text.replace(before,()=>after));
}

function grade() {
  const path = 'public/data/korea-atlas.json';
  const {pads} = JSON.parse(readFileSync(path)).cfg;
  const pad = wandoPad();
  const [tx,tz,q,cells] = pad, touched = new Set(cells.map(([k])=>k+q));
  const next = [...pads];
  for (const [i,[x,z,m,offsets,,wet=[],sand=[],,paint=[]]] of pads.entries()) {
    if (tx!==x || tz!==z) continue;
    if (q===m && pads[i].length===4 && JSON.stringify(pads[i])===JSON.stringify(pad)) {
      next[i]=pad;
    } else if (q===m || touched.has(m) || [...offsets,...wet,...sand,...paint].some(([k])=>m+k===q || touched.has(m+k))) {
      throw Error('Overlapping Wando grades');
    }
  }
  if (!next.includes(pad)) next.push(pad);
  replace(path,JSON.stringify(pads),JSON.stringify(next));
}

function place(id,plan,{solids,plat}) {
  const prior = HONAM_OVERRIDES[id], {ry,coll:old} = prior.meta;
  if (ry!==.3395 || old[6].pts?.[0][0]!==-52) throw Error('Unknown Wando frame');
  const shape = (points,h)=>outline({pts:points,h});
  const wing = (keys,h)=>shape([...keys].map(k=>plan.wall[k]),h);
  const coll = [
    shape(plan.drum.filter((_,i)=>!(i%2)),10.9),
    wing('JIHMK',13.6), wing('HgFENM',14.6), wing('NEDC',14.6), wing('NCBaAO',15),
    old[5], old[6], ...solids.map(outline),
  ];

  // platformAt queries world offsets. The wall and post footprints above
  // are rotated by the manager, whereas the paving must be rotated here.
  const c=Math.cos(ry), s=Math.sin(ry);
  const turn = ([x,z])=>[c*x+s*z,c*z-s*x];
  const flat = outline({pts:plat[0].pts.map(turn),d:plat[0].d});
  const pts = plat[1].pts.map(turn);
  const [[x,z],,,[u,v]]=pts;
  const slope = (plat[1].end-flat.d)/((u-x)**2+(v-z)**2);
  const lip = outline({pts,slope:[flat.d,slope*(v-z),-z,slope*(u-x),-x].map(v=>+v.toFixed(8))});
  // The old 58 m interaction radius missed the eastern tip of the quay
  // canopy. The existing building exclusion is 65 m. Retain tree coverage.
  const r=prior.hero.exclusionRadius;
  if (r!==65 || flat.pts.some(p=>Math.hypot(...p)>r)) throw Error('Wando bounds');
  const meta={...prior.meta,r,coll,plat:[flat,lip],walkSlope:true,viewColl:coll.map((_,i)=>i)};
  const patch={...prior,meta,treeClear:61};
  const indent = obj => JSON.stringify(obj,null,1).replaceAll('\n','\n ')
    .replace(/\[\s*(-?[\d.]+(?:,\s+-?[\d.]+)*)\s*\]/g,(_,v)=>'['+v.replace(/\s+/g,' ')+']');
  const path='public/data/landmarks-meta.json';
  const proposed=buildHonamPatch([],{[id]:patch});
  const original=buildHonamPatch([],{});
  replace('scripts/patches/honam-overrides.json',indent(prior),indent(patch));
  replace(path,original[path],proposed[path]);
  grade();
}

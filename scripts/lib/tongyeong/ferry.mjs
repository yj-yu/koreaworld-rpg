// Tongyeong Port. Keep the mapped 62 m hall, baked rotation, end blocks,
// cores and green roofs. Author its exterior folds and walk-through at full
// scale in Blender. Sources and assumptions in audit/regional-landmarks/ferry-tongyeong-coastal.md.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLeveled, addBox, placedL, fin, parapet, walls, GLASS } from '../r7-a0/kit.mjs';
import { markHeritageGlb } from '../heritage-watermark.mjs';
import { signText } from '../hangul-mesh.mjs';
import { terminalFinish } from './ferry-materials.mjs';
import { plan, id, registerSite } from './ferry-site.mjs';

export const RY = plan.ry;
const WHITE = 0xd6d8d6, GREY = 0x878e91, GREEN = 0x5c937b, PANE = 0x496777;

function endBlocks({ b, d }) {
  for (const s of [-1,1]) {
    // Original corner-on footprint and plant rooms. The two nearest faces
    // carry the verified Korean place name, without the operator's logos.
    const c = s * 40, r = 14.2, ring = [[c-r,0],[c,-r],[c+r,0],[c,r]];
    const top = 9.1;
    parapet(b,ring,top,1,WHITE,GREEN);
    const k = c - s * 6.2, core = [[k-4.6,0],[k,-4.6],[k+4.6,0],[k,4.6]].map(([x,z])=>[x,z*1.15]);
    walls(core, (e) => {
      e.quad(b,0,e.len,top-.1,top+4.2,0,WHITE);
      e.quad(b,1.4,e.len-1.4,top+1.6,top+3,.03,PANE,GLASS);
      for (const v of [1.4,e.len/2,e.len-1.4])
        fin(d,e,v-.05,v+.05,top+1.6,top+3,.03,.12,GREY);
    });
    parapet(b,core,top+4.2,.5,WHITE,GREEN);
    for (const [x,z] of [[c+s*5,-3],[c+s*5,3]]) {
      addBox(b,x-1.1,x+1.1,top,top+1.5,z-1,z+1,0xa9aeac);
      for (let m=1;m<4;m++)
        addBox(d,x-1.13,x+1.13,top+m*.3,top+m*.3+.05,z-1.03,z+1.03,0x838987,0,{top:false});
    }
    const g=Math.SQRT1_2;
    signText(d,(u,y,v)=>[c+s*7.1-u*g+s*g*v,y,-7.1-s*u*g-g*v],
      plan.name,0,8.61,.94,{d:.22,gap:.38,w:.124,hex:0x193d80});
  }
}

function lettering(d) {
  // Looking from the town, screen right points along negative local x.
  for (const [side,v] of [[-1,-16.7],[1,14.9]])
    signText(d,(u,y,o)=>[side*u,y,v+side*o],plan.name,0,8.47,1.15,
      {d:.23,gap:.74,w:.125,hex:0x163675});
}

export function ferryTerminal() {
  const levels = createLeveled({ seed:19, flat:'all' });
  const hall = placedL(levels,{ry:RY});
  endBlocks(hall);
  lettering(hall.d);
  const tmp = mkdtempSync(join(tmpdir(),'tongyeong-'));
  try {
    const script = fileURLToPath(new URL('../../blender/gen_hero_ferry_tongyeong_coastal.py',import.meta.url));
    const layout=join(tmp,'layout.json'), geometry=join(tmp,'courts.json');
    writeFileSync(layout,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',layout,geometry],{stdio:'inherit'});
    for (const [tier,[rows,indices]] of JSON.parse(readFileSync(geometry,'utf8')).entries()) {
      const count=(tier?hall.d:hall.b).pushIndexedMesh(0,
        rows.map(p=>p.slice(0,3)),rows.map(p=>p.slice(3,6)),
        rows.map(p=>[(248+p[6])/255,p[7]/255,p[8]/255]),indices);
      if (count*3!==indices.length) throw Error('Dropped Tongyeong faces');
    }
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
  levels.everyDevice=true;
  const preview=process.env.HERO_OUT;
  const root=preview||'public', file=(preview?'':'models/heroes/')+id+'.glb';
  levels.output={root,file,finish:terminalFinish(levels)};
  levels.register=stats=>{
    stats.bytes=markHeritageGlb(id,join(root,file));
    if (!preview) registerSite(stats.max[1]);
  };
  return levels;
}

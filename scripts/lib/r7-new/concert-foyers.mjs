// Build-time only. The original folded roof and hall walls stay in concert-hall.mjs.
// The approach, two foyers and bridge soffit share the same two draw ranges.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakeEntryLight, glass } from '../entry-light.mjs';
import { markHeritageGlb } from '../heritage-watermark.mjs';
import { plan } from './concert-approach.mjs';

const id = 'tongyeong-concert-hall';
function joinFoyers(levels,roofs) {
  const scratch=mkdtempSync(join(tmpdir(), 'timf-'));
  try {
    const source=join(scratch,'plan.json'), out=join(scratch,'foyers.json');
    writeFileSync(source,JSON.stringify({...plan,roofs}));
    const script=fileURLToPath(new URL('../../blender/gen_hero_tongyeong_concert_hall.py',import.meta.url));
    execFileSync(process.env.BLENDER || 'blender', [
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',script,'--',source,out,
    ], {stdio:'inherit'});
    for (const [level,bucket,color,normal,vertices] of JSON.parse(readFileSync(out,'utf8'))) {
      const b=level ? levels.d : levels.b;
      if (vertices.length===3) b.pushTri(bucket,...vertices,color,normal);
      else b.pushQuad(bucket,...vertices,color,normal);
    }
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}

const { abs, exp, cos, max }=Math;
const bell=(s,r)=>exp(-s*s/(r*r));
function lit(x,y,z,r,g,b) {
  const pane=glass(r,g,b);
  let warm=0, cool=0;
  for (const [i,[a,f]] of [plan.west,plan.upper,plan.studio].entries()) {
    const u=f[0]-a[0], v=f[1]-a[1], L=Math.hypot(u,v);
    const t=((x-a[0])*u+(z-a[1])*v)/L;
    const depth=((z-a[1])*u-(x-a[0])*v)/L;
    if(t<-1 || t>L+1 || depth<-.45 || depth>6)continue;
    const h=y-(i?plan.high:plan.low), dist=abs(t-plan.doors[i]);
    const door=bell(max(0,dist-2.76),1.34);
    const skylight=bell(h-2.55,2.47), plane=bell(depth-.64,1.26);
    warm+=door*(.091*bell(depth-1.33,2.55)*skylight+.057*bell(depth-1.12,2.7)*bell(h,.5));
    if(pane && h>.02) {
      const lit=.45+.55*cos(.91*t+.12*y)**2;
      warm+=plane*(.16*door*skylight+.106*lit*bell(h-1.86,2.12));
      cool+=plane*(.114*lit+.039*bell(h-7,3));
    }
    if(pane && abs(t-plan.doors[i])<3 && h<3) {
      const stripes=cos(t*2.27+.4)**2;
      warm*=.32+.6*stripes+.27*bell(h-2.34,.61);
      cool*=.63+.42*stripes;
    }
    if (r>.45 && h>3.5) cool+=.037*plane*bell(h-6,4);
  }
  if(x< -9 && z<-17 && z>-36) {
    const bridge = bell(x+.42*(z+18)+15,4.4);
    warm += bridge*(.15*bell(y-3.43,.55)+.04*bell(y-.4,2.2));
    if(pane){warm+=.072*bridge;cool+=.119*bridge;}
  }
  if (x>=-13 && x<1 && z>=-31 && z<=-24)
    warm+=.044*bell(abs(z+27.5)-2.9,.91);
  for (const [a,d] of [[4,-29],[20,-25]])
    warm+=.098*bell(x-a,3)*bell(z-d,3)*bell(y-plan.high,.42);
  if(y>8 && b>r*.87 && b<r*1.24)cool+=.009*bell(y-16,8);
  if (pane) cool+=.036*(.58+.42*cos((x+z)/2)**2);
  if (max(r,g,b)<.124 && !pane) return [.18*warm,.25*cool];
  return [warm,cool];
}

export function finishConcert(levels,roofs) {
  joinFoyers(levels,roofs);
  levels.everyDevice=true;
  levels.output={finish: doc => bakeEntryLight(doc,id+'_panel',lit)};
  levels.register=() => markHeritageGlb(id,'public/models/heroes/'+id+'.glb');
  return levels;
}

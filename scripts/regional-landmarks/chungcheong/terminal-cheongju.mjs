import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toWorld } from '../../lib/modern-kit.mjs';
import { terminalFinish } from './terminal-cheongju-surfaces.mjs';

const script = fileURLToPath(new URL('../../blender/gen_hero_terminal_cheongju.py',import.meta.url));

// Two terrain tiles meet through the terminal. Start BOTH lists on the
// same physical node at x=40000. Use the relative terrace on the 10 m
// game grid, so missing DEM does not leave the forecourt 5.7 m too low.
// These runs cover the pivot triangle, lobby, chamfer and six coach gates.
// Keep the back lane and the north access road outside the terrace.
export function terminalPads() {
  const nodes=[[40000,104170]];
  for (const [x,a,b] of [
    [39950,18,19], [39960,17,21], [39970,17,22], [39980,18,23],
    [39990,19,22], [40000,19,21], [40010,16,17], [40010,18,21],
    [40020,18,20], [40030,18,19],
  ]) for(let k=a;k<=b;k++) nodes.push([x,104000+10*k]);
  return [{nodes,level:null}];
}

const round = x => +x.toFixed(3);
function wall({pts,h,low}) {
  if (pts.length===4 && pts[0][0]===pts[3][0] && pts[1][0]===pts[2][0]
      && pts[0][1]===pts[1][1] && pts[2][1]===pts[3][1]) {
    const row=[pts[0][0],pts[1][0],pts[0][1],pts[3][1],h];
    if (low!=null) row.push(null,low);
    return row;
  }
  return {pts,h,...(low!=null && {low})};
}

// Keep the inherited high-rise pair intact. The Blender file produces
// the podium envelope, passenger paving and its collision geometry together.
export function cheongjuEntrance({b,d},ry,flats) {
  const folder = mkdtempSync(join(tmpdir(),'cheongju-terminal-'));
  const output = join(folder,'hall.json');
  try {
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',script,'--',output],{stdio:'inherit'});
    const {meshes,solids,plat} = JSON.parse(readFileSync(output,'utf8'));
    const finish = terminalFinish({b,d});
    for (const [i,[corners,index]] of meshes.entries()) {
      const n = (i ? d : b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),
        corners.map(v=>v.slice(3,6)),corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),index);
      if (n*3!==index.length) throw Error('Missing terminal triangles');
    }
    const coll=[...solids.map(wall),flats];
    const site = {
      coll,viewColl:coll.map((_,i)=>i),pads:terminalPads(),
      plat:plat.map(({pts,h})=>({pts:pts.map(([x,z])=>toWorld(x,z,ry).map(round)),d:h})),
    };
    return {site,detail:{d,finish}};
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

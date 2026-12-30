import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bexcoMaterial } from './bexco-material.mjs';

const script = fileURLToPath(new URL('../../blender/gen_hero_civic_busan_bexco.py',import.meta.url));
const entrances = [7,8,11,12,15,16];
const floor = 3/64, round = n => +n.toFixed(3), rounded = a => a.map(p => p.map(round));

// Feed Blender the existing half-bay samples and ridge, not an independent
// outline. Return the very same piers and canopy for sight and collision.
export function gallery(L, at, up, back) {
  const samples = run => Array.from({length:49},(_,i)=>run(i/48));
  const stations = samples(s=>{
    const [x,,z] = at(s,0), [u,,v] = at(s,1);
    return [x,z,u-x,v-z];
  });
  const folder = mkdtempSync(join(tmpdir(),'bexco-'));
  const input = join(folder,'layout.json'), output = join(folder,'gallery.json');
  const finish = bexcoMaterial(L);
  let model;
  try {
    writeFileSync(input,JSON.stringify({stations,ridge:samples(s=>up(s,1)),floor,entrances}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',script,'--',input,output],{stdio:'inherit'});
    model = JSON.parse(readFileSync(output,'utf8'));
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
  for (const [n,[corners,idx]] of model.meshes.entries()) {
    const triangles = (n ? L.d : L.b).pushIndexedMesh(0,corners.map(v=>v.slice(0,3)),corners.map(v=>v.slice(3,6)),
      corners.map(v=>[(248+v[6])/255,v[7]/255,v[8]/255]),idx);
    if (triangles*3!==idx.length) throw Error('BEXCO gallery lost triangles');
  }
  const strip = o => stations.map(([x,z,u,v])=>[x+o*u,z+o*v]);
  const apron = o => strip(o).slice(11,37);
  const plat = [{pts:rounded([...apron(8.18),...apron(-2.06).reverse()]),slope:[floor,0,0]}];
  const facade = strip(-1.16), inset = strip(-1.74);
  // Stop the body and camera at the jambs and the recessed leaves, not
  // across the open 58 cm between them and the line of the outer glass.
  const wall = facade.flatMap((p,i)=>{
    if (!(i%2) || !entrances.includes((i-1)/2)) return [p];
    const corner = (line,d) => line[i].map((v,n)=>v+.474*(line[i+d][n]-v));
    return [corner(facade,-1),corner(inset,-1),inset[i],corner(inset,1),corner(facade,1)];
  });
  const pts = rounded([...wall,...back]);
  return {
    finish, plat, walkSlope:true,
    wall:{pts,h:22}, solids:model.solids.map(p=>({...p,pts:rounded(p.pts)})),
  };
}

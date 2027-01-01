// Public forecourt, interior of the entrance and roof garden.
// Run via node scripts/gen-r7-busan-ulsan-details.mjs ulsan-museum.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { entrance, registerMuseum } from './ulsan-threshold.mjs';
import { paint, finishMuseum } from './ulsan-surfaces.mjs';

export function attachMuseum(levels,building) {
  const dir=mkdtempSync(join(tmpdir(),'ulsan-museum-'));
  try {
    const a=join(dir,'dimensions.json'), b=join(dir,'mesh.json');
    writeFileSync(a,JSON.stringify({...building,...entrance,paint}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',join(import.meta.dirname,'../../blender/ulsan_museum.py'),
      '--',a,b],{stdio:['ignore','inherit','inherit']});
    for(const [near,colour,p,q,r] of JSON.parse(readFileSync(b))) {
      if(!(near?levels.d:levels.b).pushTri(0,p,q,r,colour)) throw Error('Degenerate Ulsan Museum surface');
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
  levels.everyDevice=true;
  levels.fineMargin=126;
  levels.finish=finishMuseum;
  levels.register=registerMuseum;
}

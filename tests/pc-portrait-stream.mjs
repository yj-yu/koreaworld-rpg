// No player session or shared export. Cut two fitted outfits using the
// original wardrobe and run the native reader with the actual curves.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collection } from '../public/avatar/collection.js';
import { lookFrom } from '../public/people/wardrobe.js';
import { fitPerson } from '../tools/pc/world/person.mjs';
import { encodePerson } from '../tools/pc/world/wear.mjs';

const root=mkdtempSync(join(tmpdir(),'koop-portrait-stream-'));
try {
  const exe=join(root,'portrait'+(process.platform==='win32'?'.exe':''));
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fno-omit-frame-pointer','-fsanitize=address,undefined','-fno-sanitize-recover=all']
    : ['-O2'];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Wshadow','-Werror',...flags,
    fileURLToPath(new URL('./pc-portrait-stream.cpp',import.meta.url)),'-o',exe],{stdio:'inherit'});
  for (const [i,season,walk,compact] of [[1,'w',0,false],[2,'s',17,true]]) {
    const {label,...avatar}=collection[i];
    const look=lookFrom(avatar,{id:'portrait'+i,age:35,season});
    const level=process.argv.includes('--ultra') && !compact ? 'ultra' : 'mini';
    const model=await fitPerson(look,level,walk);
    try {
      const {out,expression,finish}=encodePerson(model,31,i,level,true,compact);
      assert.equal(out.toString('ascii',0,4),compact?'KWC1':'KWO1');
      const files=['Outfit.kwo','Expression.kwe','Palette.kwp'];
      files.forEach((name,n)=>writeFileSync(join(root,name),[out,expression,finish][n]));
      execFileSync(exe,files,{stdio:'inherit',cwd:root});
    } finally {model.dispose();}
  }
} finally {
  rmSync(root,{recursive:true,force:true});
}

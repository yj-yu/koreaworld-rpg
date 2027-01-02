import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dir=mkdtempSync(join(tmpdir(),'koop-walk-sight-'));
try {
  const output=join(dir,process.platform==='win32'?'sight.exe':'sight');
  const sanitize=process.argv.includes('--sanitize');
  const args=sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++20','-Wall','-Wextra','-Werror','-O2',...args,
    'tests/pc-walk-sight.cpp','-o',output],{stdio:'inherit'});
  execFileSync(output,process.argv.slice(2).filter(x=>x!=='--sanitize'),{stdio:'inherit'});
} finally {
  rmSync(dir,{recursive:true,force:true});
}

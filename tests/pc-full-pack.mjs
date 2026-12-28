// The whole Unreal pack from today's game, once a night. Web changes used to break the conversion without any check noticing
// (three times by 2026-12-24), because the checks of a PR convert only a few models. It takes about six minutes, so the
// rules in scripts/ci-tests.mjs do not pick it for a PR unless this file changes. Nothing here opens Unreal.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { npm } from '../scripts/lib/npm.mjs';

const system='/usr/bin/google-chrome'; // GitHub's runners
const CHROME_PATH=process.env.CHROME_PATH || process.env.CHROMIUM_PATH || (existsSync(system) ? system : '');
const env={...process.env,CHROME_PATH,NODE_OPTIONS:'--max-old-space-size=6144'};
function step(name,args=[]) {
  const from=performance.now();
  return new Promise((ok,fail)=>{
    const child=spawn(npm[0],[...npm[1],'run','-s',name,...args],{env,stdio:['ignore','pipe','pipe']});
    let tail='';
    for(const pipe of [child.stdout,child.stderr]) pipe.on('data',d=>{ tail=(tail+d).slice(-6000); });
    child.on('error',fail);
    child.on('close',code=>{
      const seconds=((performance.now()-from)/1000).toFixed(0);
      if (code) { console.error(tail); return fail(Error('npm run '+[name,...args].join(' ')+' failed after '+seconds+' s')); }
      console.log('PASS '+name+' ('+seconds+' s)');
      ok();
    });
  });
}

// Report every broken part, not only the first.
const results=await Promise.allSettled([
  step('pc:sync',['--','--target','unreal']).then(()=>step('test:unreal')),
  step('test:pc-faces').then(()=>step('test:pc-layers')),
]);
const broken=results.filter(r=>r.status==='rejected').map(r=>r.reason.message);
if (broken.length) { console.error('The PC version no longer follows the game: '+broken.join('; ')); process.exit(1); }
console.log('PASS The Unreal pack builds from today\'s game.');

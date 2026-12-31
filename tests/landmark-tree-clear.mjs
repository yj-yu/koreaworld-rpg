// Rebuild two sites in both orders without displacing garden clearings.
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {clearLandmarkTrees} from '../scripts/lib/landmark-tree-clear.mjs';

const cwd=process.cwd(),dir=mkdtempSync(join(tmpdir(),'landmark-clear-'));
try{
  process.chdir(dir);
  mkdirSync('public/chunks',{recursive:true});
  mkdirSync('public/data',{recursive:true});
  const origin={lat:37,lon:127,kx:90000,kz:110000};
  writeFileSync('public/chunks/manifest.json',JSON.stringify({origin}));
  const file='public/data/landmark-tree-clear.json';
  const tail=[[36,126,5,'주제원 길'],[36,126,9,'방사장 숲'],[36,126,7,'역 광장']];
  writeFileSync(file,JSON.stringify({circles:[[36,126,5,'전시장 앞문'],...tail]}));
  const hall=()=>clearLandmarkTrees({name:'전시장',x:0,z:0,ry:Math.PI/2},[
    [0,90,6,'서관'],[110,0,4,'앞문'],[0,-90,3,'동관'],[0,90,9,'서관'],
  ]);
  const station=()=>clearLandmarkTrees({name:'역',x:0,z:0,ry:0},[[90,110,6,'앞문']]);
  hall();
  station();
  const full=readFileSync(file,'utf8');
  assert.deepEqual(JSON.parse(full).circles,[
    [36.999,127.001,6,'역 앞문'],[37,127.001,9,'전시장 서관'],
    [37,126.999,3,'전시장 동관'],[37.001,127,4,'전시장 앞문'],...tail,
  ]);
  station();
  hall();
  assert.equal(readFileSync(file,'utf8'),full);
}finally{
  process.chdir(cwd);
  rmSync(dir,{recursive:true,force:true});
}
console.log('[PASS] Landmark tree clearings retain garden order and stable site labels');

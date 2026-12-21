// Exercise the staged graph, not a source import which could reach files
// left out of the downloadable build. Use only generated, anonymous data.
import assert from 'node:assert/strict';
import { dirname,join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,unlinkSync,writeFileSync } from 'node:fs';
import { runtimeFiles } from '../tools/pc/runtime-index.mjs';
import { stageRules } from '../tools/pc/runtime.mjs';
import { dailyNeeds,sleepPeriod } from '../public/npc/daily-life.js';
import { planAt } from '../public/npc/core.js';
import { residents } from '../tools/pc/world/roster.mjs';

const folder=mkdtempSync(join(tmpdir(),'KO-OP local '));
const put=(path,text)=>{
  mkdirSync(dirname(join(folder,path)),{recursive:true});
  writeFileSync(join(folder,path),text);
};
try {
  const entry='public/npc/test.js';
  put('tools/pc/runtime-files.json',JSON.stringify([entry]));
  put(entry,"// 새 게임 규칙\nimport { rate } from '../lib/pay.js'; export { rate };");
  put('public/lib/pay.js',"export { rate } from './wage.js';");
  put('public/lib/wage.js',"import '../npc/test.js'; export const rate=12; import('./bonus.mjs');");
  put('public/lib/bonus.mjs',"throw Error('never execute while reading');");
  put('public/lib/unused.js','');
  assert.deepEqual(runtimeFiles(folder),['public/lib/bonus.mjs','public/lib/pay.js','public/lib/wage.js',entry]);
  put('public/lib/pay.js','export const rate=25;');
  assert.deepEqual(runtimeFiles(folder),['public/lib/pay.js',entry]);
  for (const invalid of ["import 'external';","import('../../private.js');","import(next);",
    "import './missing.js';","import '../lib/payload.json';","import './bad' + x;"]) {
    put(entry,invalid);
    assert.throws(()=>runtimeFiles(folder),undefined,invalid);
  }
  if (process.platform!=='win32') {
    put(entry,"import './linked.js';");
    const path=join(folder,'public/npc/linked.js');
    symlinkSync(join(folder,'public/lib/pay.js'),path);
    assert.throws(()=>runtimeFiles(folder),/Linked/);
    unlinkSync(path);
  }
  stageRules(folder,{});
  const copied=path=>join(folder,'simulation',path);
  for (const file of runtimeFiles()) assert.deepEqual(readFileSync(copied(file)),readFileSync(file));
  // No models, census cells, individual records, browser or node_modules
  // are present in the isolated rule directory.
  const {regions,residentDay}=await import(pathToFileURL(copied('tools/pc/world/roster.mjs')));
  const area=regions.find(r=>r.sido==='부산').key;
  const meta={schema:1,world:'seoulworld-rpg',area,utcMs:Date.parse('2026-12-18T23:59:00+09:00')};
  for (const utcMs of [meta.utcMs,meta.utcMs+60000]) {
    const batch=residents(area,utcMs);
    const n=batch.find(p=>p.age>=40 && p.age<60 && p.plan?.some(row=>row[2]==='home_rest'));
    assert.ok(n);
    const request={...meta,utcMs,id:n.uuid};
    const day=residentDay(request);
    assert.deepEqual(day,residentDay(request));
    assert.equal(day.now.id,n.uuid);
    assert.equal(day.kst.date,utcMs===meta.utcMs?'2026-12-18':'2026-12-19');
    assert.equal(day.samples.length,48);
    assert.deepEqual(day.now.needs,dailyNeeds(n,day.kst.hour));
    for (const [j,sample] of day.samples.entries()) {
      const hour=j/2,block=planAt(n,hour);
      assert.deepEqual(sample,{hour,activity:block?.[2]??null,
        sleeping:!!block && sleepPeriod(n,block,hour),needs:dailyNeeds(n,hour)});
    }
    assert.ok(!JSON.stringify(day).includes(n.displayName));
    assert.throws(()=>residentDay({...request,id:'unknown'}),/Unknown citizen/);
  }
  // Derive the meal time from the actual roster. Shifts and the
  // corresponding break can move together when the web data is rebaked.
  const day=Date.parse('2027-01-04T00:00:00+09:00');
  for (const key of [area,'seoul']) {
    const shifted=residents(key,day).find(n=>n.plan.some(b=>b[6]==='work_dinner'));
    assert.ok(shifted);
    const [a,b,activity]=shifted.plan.find(block=>block[6]==='work_dinner');
    const utcMs=day+Math.round((a+b)*1800000);
    const {now}=residentDay({...meta,area:key,utcMs,id:shifted.uuid});
    assert.equal(now.activity,activity);
    assert.equal(now.firstHourEstimate,null);
    assert.deepEqual(now.planTarget,[shifted.anchors.work.lat,shifted.anchors.work.lon]);
    assert.deepEqual(now.needs,dailyNeeds(shifted,(utcMs-day)/3600000));
  }
  assert.throws(()=>residentDay({...meta,area:'../'}),/invalid area/);
  assert.throws(()=>residentDay({...meta,utcMs:Infinity}),/invalid area/);
  assert.throws(()=>residentDay({...meta,world:'other'}),/unknown world/);
  console.log('[PASS] Isolated resident sleep, needs and schedule across KST midnight');
  const {stageLife,captureLife,QUEST}=await import(pathToFileURL(copied('tools/pc/life-state.mjs')));
  const file=await captureLife({[QUEST]:'{"won":13500}'});
  const rows=await stageLife(file);
  assert.deepEqual(await captureLife(rows),file);
  console.log('[PASS] Staged life rules, transitive imports, cycles, exports, invalid paths and stale dependencies');
} finally {rmSync(folder,{recursive:true,force:true});}

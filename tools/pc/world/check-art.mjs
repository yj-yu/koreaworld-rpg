// Local developer check. Resolve record IDs through today's source only.
// A recognised mesh is necessary but never evidence of an on-screen draw.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { assets,siteChanges } from '../asset-index.mjs';
import { meshCache } from '../mesh-cache.mjs';
import { locations } from './landmarks.mjs';
import { stadium } from './landmark-stands.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const out=join(root,'out/pc-ue');
const json=path=>JSON.parse(readFileSync(path));

function select(options) {
  if (Number(!!options.id)+Number(!!options.all)+Number(options.from!==undefined)>1)
    throw Error('Use one of --id, --all, --from');
  if (options.all) return {targets:locations,removed:[]};
  const byId=new Map(locations.map(p=>[p.row.id,p]));
  if (options.id) {
    const targets=[...new Set(options.id)].map(id=>{
      if (!byId.has(id)) throw Error('Unknown source landmark');
      return byId.get(id);
    });
    return {targets,removed:[]};
  }
  const previous=json(options.from??join(root,'out/pc-coverage/trace.json'));
  const changed=siteChanges(previous.assets,assets(root));
  if (!changed) throw Error('Run npm run pc:source:check -- --trace before editing');
  if (!changed.placementsCompared)
    console.log('이전 기록은 파일 변경만 비교 가능 / Prior trace supports file changes only');
  const targets=[],removed=[];
  for (const {id,change} of changed.rows) {
    if (change==='removed') removed.push(id);
    else targets.push(byId.get(id));
  }
  return {targets,removed};
}

async function check({targets,removed},all) {
  const world=json(join(out,'Unreal/World.json'));
  assert.equal(world.profile,'atlas','Run npm run pc:sync -- --target unreal');
  const index=rows=>{
    const map=new Map(rows.map(row=>[row.id,row]));
    assert.equal(map.size,rows.length,'Duplicate ID');
    return map;
  };
  const sites=index(world.landmarks),models=index(world.groups);
  if (all) assert.equal(sites.size,locations.length,'Stale placement count');
  for (const id of removed) assert.ok(!sites.has(id),'Retired placement still present '+id);
  const cache=meshCache(out),seen=new Set();
  const buckets=new Map();
  const parks=targets.some(p=>p.site.park)
    ? await (await import('./landmark-parks.mjs')).parkEntries(targets) : new Map();
  let parts=0,triangles=0,build;
  for (const {row,site} of targets) {
    const {id,asset}=row;
    assert.deepEqual(sites.get(id),JSON.parse(JSON.stringify(row)),'Stale placement '+id);
    if (seen.has(asset)) continue;
    seen.add(asset);
    const group=models.get(asset);
    assert.equal(group?.category,'prop','Missing model '+id);
    if (!site.glb && !site.park && !build)
      build=await (await import('./procedural-landmarks.mjs')).proceduralModels();
    const entry=site.glb
      ? {sha256:createHash('sha256').update(readFileSync(join(root,'public',site.glb))).digest('hex'),
        parkCut:site.parkCut}
      : parks.get(asset)?.entry ?? (await build(id)).entry;
    if (asset===stadium)
      entry.gateCook=(await import('./landmark-gate.mjs')).gateKey(row.light.ramp);
    // The same receipt used by incremental builds checks converter version,
    // World.json, the source hash and all referenced KWM and KWT bytes.
    const base=cache.get(asset,'base',entry);
    assert.ok(base,'Rebuild the base model for '+id);
    if (site.parkCut) assert.ok(!base.parts.some(p=>p.sourceNode===site.parkCut),'Stale stadium '+id);
    if (site.park && group.variants.some(v=>v.parkCook && v.tier==='detail'))
      assert.ok(cache.frames(asset,base),'Stale stadium seating '+id);
    if (site.yard) {
      const detail=group.variants.find(v=>v.tier==='detail');
      if (detail?.yardFinish) {
        const {yardRecipe}=await import('./yard-finish.mjs');
        const entry=yardRecipe(id,base);
        assert.ok(entry && cache.get(asset,'detail',entry),'Stale outdoor finish '+id);
        assert.equal(detail.baseHash,base.sourceHash);
        assert.deepEqual(detail.parts.slice(0,base.parts.length),base.parts);
        const add=detail.parts.slice(base.parts.length);
        assert.equal(add.reduce((n,p)=>n+p.indices,0),3*detail.yardFinish.triangles);
        console.log('Outdoor detail',id,detail.yardFinish);
      }
    }
    if (!site.glb) buckets.set(id,base.parts);
    assert.equal(group.variants.find(v=>v.tier==='base')?.sourceHash,entry.sha256,id);
    for (const part of base.parts) {parts++;triangles+=part.indices/3;}
  }
  console.log('기본 모델과 배치 / Base assets and placements',
    {checked:targets.length,removed:removed.length,models:seen.size,parts,triangles});
  return buckets;
}

const {values}=parseArgs({options:{all:{type:'boolean'},from:{type:'string'},
  id:{type:'string',multiple:true},visit:{type:'boolean'}}});
const selection=select(values);
const buckets=await check(selection,values.all);
if (values.visit && selection.targets.length) {
  const {visitSites}=await import('./visit-art.mjs');
  await visitSites(selection.targets,buckets);
  console.log('게임 화면까지 대조한 장소 수 / Sites submitted to the game camera',selection.targets.length);
}

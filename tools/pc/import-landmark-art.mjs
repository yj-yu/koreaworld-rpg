// Offline, opt-in asset upgrade. This reads blobs from the same local game
// repository, never imports code from that revision and never changes a site.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as equal, parseArgs } from 'node:util';
import { inspect } from './catalog.mjs';
import { fitsLandmark } from './world/landmark-fit-inputs.mjs';
import { resolveSites } from './world/landmark-rows.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const current=path=>readFileSync(join(root,'public',path));
function historical(commit) {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw Error('Expected a pinned local revision');
  return path=>execFileSync('git',['cat-file','blob',commit+':public/'+path],{
    cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:32*1024*1024
  });
}

export function sourceSites(read) {
  const json=name=>JSON.parse(read(name));
  const entries=resolveSites(json('data/landmarks-meta.json'),json('data/world-static.json'),
    json('chunks/manifest.json').origin);
  const sites=new Map();
  for (const entry of entries) {
    const key=entry.row.asset;
    // Shared assets require checking every owner. Leave them to a separate review.
    sites.set(key,sites.has(key)?null:entry);
  }
  return sites;
}

export async function verifyUpgrade(id,rule,a,b,base,detail) {
  // The resolved row includes ground, approach, rotation, scale and light ramp.
  // Keep the entire site too, including collision, view walls and walk slopes.
  if (!/^models\/heroes\/[\w-]+$/.test(id) || !a || !b || a.row.asset!==id ||
      !equal(a,b) || fitsLandmark(a.site)) throw Error('Changed or fitted site '+id);
  if (sha(base)!==rule.baseSha256 || sha(detail)!==rule.webSha256)
    throw Error('Review changed art '+id);
  const original=await inspect(base,id),upgrade=await inspect(detail,id);
  if (original.bounds.some((x,i)=>Math.abs(x-upgrade.bounds[i])>.002) ||
      upgrade.triangles<=original.triangles) throw Error('Unexpected geometry '+id);
  return {before:original.triangles,after:upgrade.triangles};
}

export function installUpgrade(path,bytes,check=false) {
  if (existsSync(path)) {
    if (!readFileSync(path).equals(bytes)) throw Error('Preserving existing PC work at '+path);
    return false;
  }
  if (!check) {
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,bytes,{flag:'wx'});
  }
  return true;
}

export async function importLandmarks(check) {
  const rules=JSON.parse(readFileSync(new URL('variants.json',import.meta.url)));
  const local=sourceSites(current),snapshots=new Map(),plan=[];
  for (const [id,{detail:rule}] of Object.entries(rules)) {
    if (!rule?.webCommit) continue;
    if (!local.get(id)) throw Error('Missing or shared asset '+id);
    const base=current(id+'.glb');
    // A promoted model already has the reviewed high-resolution bytes.
    // This also works in a shallow checkout without the historic objects.
    if (rule.baseSha256===rule.webSha256) {
      if (sha(base)!==rule.webSha256) throw Error('Review changed art '+id);
      const {triangles}=await inspect(base,id);
      plan.push({id,sizes:{triangles},shipped:true});
      continue;
    }
    if (!snapshots.has(rule.webCommit)) {
      const read=historical(rule.webCommit);
      snapshots.set(rule.webCommit,{read,sites:sourceSites(read)});
    }
    const {read,sites}=snapshots.get(rule.webCommit);
    const path=join(root,'out/pc/detail',id+'.glb');
    const detail=read(id+'.glb');
    const sizes=await verifyUpgrade(id,rule,local.get(id),sites.get(id),base,detail);
    plan.push({id,path,detail,sizes,pending:installUpgrade(path,detail,true)});
  }
  for (const {id,path,detail,sizes,pending,shipped} of plan) {
    if (pending && !check) installUpgrade(path,detail);
    console.log(id,sizes,shipped?'shipped':pending ? (check?'available':'installed') : 'present');
  }
  return plan.length;
}

if (import.meta.main) {
  const {values}=parseArgs({options:{check:{type:'boolean'}}});
  console.log('검증한 랜드마크 / Verified landmarks',await importLandmarks(values.check));
}

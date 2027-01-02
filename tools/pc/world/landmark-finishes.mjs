// Per-landmark paint runs after a cache hit as well as a fresh conversion.
// Keep its dependencies out of the shared KWM writer. Each registration
// also identifies which base to reopen when the effect changes or leaves.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readModel } from '../gltf.mjs';
import { finishStoneLight,observatoryModel } from './landmark-light.mjs';

export function landmarkFinishes(pack,sites) {
  const bindings=new Map(),revisions=new Map(),files=new Map();
  function digest(url) {
    if (!files.has(url)) files.set(url,createHash('sha256').update(readFileSync(new URL(url,import.meta.url))).digest('hex'));
    return files.get(url);
  }
  function bind(id,dependencies,finish) {
    // Use the actual registration and its adapter files. Neither a new
    // neighbouring landmark nor a per-visit intensity affects this key.
    const source=[finish.toString(),...dependencies.map(digest)];
    revisions.set(id,createHash('sha256').update(JSON.stringify(source)).digest('hex'));
    bindings.set(id,finish);
  }
  bind(observatoryModel,['landmark-light.mjs'],(id,variants)=>finishStoneLight(id,variants));
  bind('models/heroes/namsan-tower',['tower-wash.mjs'],async (id,variants)=>{
    const {towerLight}=await import('./tower-wash.mjs');
    towerLight(pack,variants);
  });
  const halls=new Set(['jongmyo','changdeokgung']);
  for (const {row} of sites) {
    if (!halls.has(row.id) || row.asset!=='models/heroes/'+row.id) continue;
    const dependencies=['hall-light.mjs'];
    if (row.id==='changdeokgung') dependencies.push('palace-ink.mjs');
    bind(row.asset,dependencies,async (id,variants,readBase)=>{
      const {finishHall}=await import('./hall-light.mjs');
      finishHall(id,variants,await readModel(readBase(),id));
      if (id==='models/heroes/changdeokgung') {
        const {palaceInk}=await import('./palace-ink.mjs');
        await palaceInk(pack,variants);
      }
    });
  }
  return {revisions,bindings};
}

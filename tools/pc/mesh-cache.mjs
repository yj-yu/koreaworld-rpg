// Reuse only outputs from this converter and this model. A changed
// licence or a replacement art tier never changes the physics identity.
// Water flow crosses mesh seams and must always be calculated as a set.
import { readFileSync,readdirSync,writeFileSync,mkdirSync,renameSync,unlinkSync } from 'node:fs';
import { createHash,randomUUID } from 'node:crypto';
import { dirname,join } from 'node:path';
import { unpackInput } from './editor-input.mjs';
import { headerEnd,heroImages } from './hero-images.mjs';
import { fanInputs,hallId } from './world/hall-inputs.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function read(file) {
  try {return readFileSync(file);}
  catch(e) { if (e.code!=='ENOENT') throw e; }
}
export function writeChanged(path,data) {
  const bytes=Buffer.isBuffer(data)?data:Buffer.from(data);
  if (read(path)?.equals(bytes)) return false;
  const temp=path+'.'+randomUUID();
  writeFileSync(temp,bytes,{flag:'wx'});
  try {renameSync(temp,path);}
  catch(error) {unlinkSync(temp);throw error;}
  return true;
}

const heroFolder=new URL('../../public/models/heroes/',import.meta.url);
export function meshCache(out,{force=false,heroes=heroFolder,finishes=new Map()}={}) {
  const folder=join(out,'Unreal'),world=join(folder,'World.json');
  const receipt=join(out,'..','pc-sync','meshes.json');
  // The GLB decoder is common. The image registry is checked per reference
  // in currentImage, so a new atlas need not evict every unrelated mesh.
  const converter=sha(JSON.stringify([process.platform,process.arch,process.versions.node,headerEnd.toString(),
    ...['mesh-cache.mjs','editor-input.mjs','unreal.mjs','ue-mesh.mjs','ue-textures.mjs','gltf.mjs','../../package-lock.json',
      'world/landmark-emission.mjs','world/landmark-panes.mjs','../../src/landmarks/glow.js']
      .map(file=>sha(readFileSync(new URL(file,import.meta.url))))]));
  // Reprofiling a mullion need not invalidate every prop in the country.
  const frameRules=sha(['world/landmark-art.mjs','world/tower-art.mjs']
    .map(file=>sha(readFileSync(new URL(file,import.meta.url)))).join('/'));
  const stand=(...files)=>sha(['world/landmark-stands.mjs',...files]
    .map(file=>sha(readFileSync(new URL(file,import.meta.url)))).join('/'));
  const landmarks='../../src/landmarks/';
  const jamsil=readdirSync(new URL(landmarks,import.meta.url)).sort()
    .filter(name=>/^jamsil-[\w-]+\.js$/.test(name));
  const standRules={
    'models/heroes/jamsil-stadium':stand(...jamsil.map(name=>landmarks+name),
      'world/stand-fans.mjs',...fanInputs.map(name=>'../../'+name)),
    'models/heroes/worldcup':stand('world/landmark-sangam.mjs','../../src/landmarks/worldcup.js',
      '../../src/landmarks/worldcup-layout.json','../../src/landmarks/grandstand.js'),
  };
  let reuseFrames=false, priorStands;
  const models=new Map(),verified=new Map(),surfaces=new Map();
  let hit=0,miss=0;
  if (!force) {
    try {
      const proof=JSON.parse(read(receipt)??'null');
      const bytes=proof?.converter===converter && read(world);
      if (bytes && proof.hash===sha(bytes)) {
        const scene=JSON.parse(bytes);
        reuseFrames=proof.frameRules===frameRules;
        priorStands=proof.standRules;
        // World.json holds the finished appearance. Drop the previous base
        // even on removal of a finish. Its colour and lamp bindings could
        // otherwise survive invisibly in a clean model of the same bytes.
        const prior=new Map(Object.entries(proof.finishes??{}));
        for (const group of scene.groups) {
          if (!['studio','prop'].includes(group.category)) continue;
          const changed=prior.get(group.id)!==finishes.get(group.id);
          for (const v of group.variants) {
            if (v.package || !v.parts?.length || (changed && (v.tier==='base' || v.baseHash))) continue;
            models.set(group.id+'/'+v.tier,v);
          }
        }
        for (const set of [scene.districtPaint,scene.liveries]) {
          if (!Array.isArray(set)) continue;
          for (const item of set) for (const ref of Object.values(item?.maps??{})) {
            if (ref?.uv===0 && /^[a-f0-9]{64}$/.test(ref.inputHash) &&
                /^[a-f0-9]{64}$/.test(ref.hash) && ref.name==='T_1_'+ref.hash.slice(0,24))
              surfaces.set(ref.inputHash,ref);
          }
        }
      }
    } catch(e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  function check(ref,texture) {
    if (!ref?.name || !/^[A-Za-z0-9_]+$/.test(ref.name) || !/^[a-f0-9]{64}$/.test(ref.hash)) return false;
    const file=texture?join(folder,'Textures',ref.name+'.kwt'):join(folder,'Meshes',ref.name+'.kwm');
    if (!verified.has(file)) {
      const bytes=read(file);
      // A partial or damaged input is a local cache miss. Let real I/O errors propagate.
      let raw;
      try { raw=bytes && unpackInput(bytes); }
      catch { raw=undefined; }
      verified.set(file,raw && sha(raw));
    }
    return verified.get(file)===ref.hash;
  }
  // An unchanged GLB and a matching cooked texture can still contain yesterday's
  // atlas. Never read a path supplied by a receipt or an unregistered model.
  function currentImage([uri,hash]) {
    if (!heroImages.includes(uri) || !/^[a-f0-9]{64}$/.test(hash)) return false;
    if (!verified.has(uri)) {
      const bytes=read(new URL(uri,heroes));
      verified.set(uri,bytes && sha(bytes));
    }
    return verified.get(uri)===hash;
  }
  function get(id,tier,entry) {
    // This one base material also depends on the frame reader. A change
    // of glass layout must not keep a stale optical profile on the tower.
    if (tier==='base' && id==='models/heroes/lotte-tower' && !reuseFrames) return;
    const v=models.get(id+'/'+tier);
    if (v && v.sourceHash===entry.sha256 && v.parkCook===entry.parkCook && v.parkCut===entry.parkCut &&
        v.gateCook===entry.gateCook && v.groundHash===entry.groundHash &&
        Object.entries(v.images??{}).every(currentImage) &&
        v.parts.every(p=>check(p,false) &&
      Object.values(p.maps??{}).every(m=>check(m,true)))) {
      ++hit;
      return {...v,credit:entry.credit??'KO-OP',license:entry.license??'Review LICENSE-DATA.md'};
    }
    ++miss;
  }
  function frames(id,base,casts=0) {
    const prior=models.get(id+'/detail');
    if (!prior?.baseHash || prior.baseHash!==base.sourceHash || prior.groundHash!==base.groundHash || base.images) return;
    const extra=prior.parts.slice(base.parts.length);
    const seats=extra.at(-1)?.seatPlan;
    const visitor=id===hallId || base.parkCook;
    if (prior.parkCook!==base.parkCook || prior.parkSeats!==base.parkSeats ||
        (visitor && (!seats || extra.length!==1))) return;
    if (seats) {
      // Source visitors already include all generator digests. Plain
      // outdoor GLBs use their own attachment rules.
      // Retry the optional crowd after a chair-only fallback. A small
      // inspection scene without citizens must never take a live cast.
      if (!!prior.supporters!==!!casts) return;
      if (!visitor && (!Object.hasOwn(standRules,id) ||
          priorStands?.[id]!==standRules[id] || extra.length!==2+casts)) return;
      if (casts && (typeof prior.supporters!=='string' || new Set(extra.slice(0,casts).map(p=>p.name)).size!==1 ||
          extra.slice(0,casts).some(p=>p.sourceNode!=='Jamsil supporters'))) return;
      if (!/^[a-f0-9]{64}$/.test(seats)) return;
      const bytes=read(join(folder,'Meshes',seats+'.kst'));
      if (!bytes || sha(bytes)!==seats) return;
      if (base.parkCook && (bytes.length<16 || bytes.toString('ascii',0,4)!=='KST2' ||
          bytes.readUInt32LE(4)!==base.parkSeats)) return;
    } else if (casts || prior.supporters || !reuseFrames || extra.length!==1) return;
    if (extra.some(p=>!check(p,false) || p.maps && (p.sourceNode!=='Jamsil supporters' ||
        !p.maps.albedo || !Object.values(p.maps).every(m=>check(m,true))))) return;
    ++hit;
    // Only reuse the overlay. Live base parts own all material bindings.
    return {...prior,parts:[...base.parts,...extra]};
  }
  function finish() {
    mkdirSync(dirname(receipt),{recursive:true});
    writeChanged(receipt,JSON.stringify({converter,frameRules,standRules,
      finishes:Object.fromEntries(finishes),hash:sha(readFileSync(world))})+'\n');
    return {hit,miss};
  }
  // The source painter still runs. Reuse the expensive upload format
  // only after checking both the exact canvas bytes and the stored KWT.
  function paint(inputHash) {
    const ref=surfaces.get(inputHash);
    if (ref && check(ref,true)) return {hash:ref.hash,name:ref.name};
  }
  return {get,frames,paint,finish};
}

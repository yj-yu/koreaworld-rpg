// Opt-in, local, offline handoff. A portable file contains private game
// state, including both the player and the currently inhabited citizen.
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync,
  unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseGameRecord, validateLife } from '../life-state.mjs';
import { captureProgress, checkPlayer, restoreProgress } from './progress.mjs';

const maxFile=64*1024*1024;
const maxParents=128;
const format='koop-handoff';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const revision=({life,player})=>digest([format,1,life.revision,player]);

function encode({life,player},parents) {
  restoreProgress({life,player});
  return {format,version:1,life,player,parents,stamp:digest([revision({life,player}),parents])};
}

export async function openTransfer(path) {
  const stat=lstatSync(path);
  if (!stat.isFile() || stat.size>maxFile) throw Error('Expected a local handoff file under 64 MiB');
  const row=parseGameRecord(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path)));
  const parents=row?.parents;
  if (row?.format!==format || row.version!==1 || Object.keys(row).length!==6 ||
      !Array.isArray(parents) || parents.length>maxParents || new Set(parents).size!==parents.length ||
      !parents.every(p=>typeof p==='string' && /^[0-9a-f]{64}$/.test(p)))
    throw Error('Unknown or incomplete handoff');
  checkPlayer(row.player);
  const file=encode({life:await validateLife(row.life),player:row.player},parents);
  if (row.stamp!==file.stamp || parents.includes(row.stamp)) throw Error('Damaged handoff');
  return file;
}

// The temporary file and final name are on the same volume. link() is
// atomic and fails if another process already published that generation.
// On unsupported filesystems fail closed. Never replace the old save.
function publish(path,row) {
  const tmp=join(dirname(path),'.'+randomUUID()+'.tmp');
  const text=JSON.stringify(row)+'\n';
  if (Buffer.byteLength(text)>maxFile) throw Error('Handoff exceeds 64 MiB');
  const fd=openSync(tmp,'wx',0o600);
  try {
    try {
      writeFileSync(fd,text);
      fsyncSync(fd);
    } finally { closeSync(fd); }
    linkSync(tmp,path);
  } finally { unlinkSync(tmp); }
}

function defaultRoot() {
  const home=homedir();
  const local=process.platform==='win32' ? process.env.LOCALAPPDATA || join(home,'AppData','Local')
    :process.platform==='darwin' ? join(home,'Library','Application Support')
    :process.env.XDG_DATA_HOME || join(home,'.local','share');
  return join(local,'KO-OP','Lives');
}

function history(dir) {
  return readdirSync(dir).filter(file=>/^[0-9]{12}\.json$/.test(file)).sort();
}

export async function openSlot(name,root=defaultRoot()) {
  if (typeof name!=='string' || !/^[a-z0-9가-힣][a-z0-9가-힣_-]{0,39}$/u.test(name))
    throw Error('Use 1-40 lowercase letters, Hangul, digits, _ or - for a slot');
  const dir=join(root,'slot-'+name);
  mkdirSync(dir,{recursive:true,mode:0o700});
  if (!lstatSync(dir).isDirectory()) throw Error('Expected a private slot directory');
  let previous=history(dir).at(-1);
  let head=previous ? await openTransfer(join(dir,previous)) : null;
  // The common ancestor is the beginning of a play session. A long drive
  // may checkpoint thousands of times without losing its handoff point.
  let origin=head;
  const conflict=row=>{
    const path=join(dir,'conflict-'+randomUUID()+'.json');
    publish(path,row);
    throw Error('Concurrent edit. Kept the current slot. Import the other copy into an empty slot: '+path);
  };
  function commit(row) {
    if (history(dir).at(-1)!==previous) return conflict(row);
    const next=(previous ? Number(previous.slice(0,12)) : 0)+1;
    if (next>=1e12) throw Error('Export this slot and continue in a new one');
    const file=String(next).padStart(12,'0')+'.json';
    try { publish(join(dir,file),row); }
    catch (e) {
      if (e.code==='EEXIST') return conflict(row);
      throw e;
    }
    previous=file;
    head=row;
    // Retain four local rollback copies. Conflict files are never pruned.
    if (next>5) {
      const expired=join(dir,String(next-5).padStart(12,'0')+'.json');
      try { unlinkSync(expired); }
      catch (e) { if(e.code!=='ENOENT') console.warn('Could not prune old slot generation',e.code); }
    }
    return true;
  }
  return {
    get revision(){return head ? revision(head) : null;},
    get stamp(){return head?.stamp??null;},
    follows(stamp){return head?.parents.includes(stamp)??false;},
    get rows(){return head ? restoreProgress(head) : {};},
    get latest(){return previous && join(dir,previous);},
    async save(records) {
      const start=head;
      const progress=await captureProgress(records);
      if (head && revision(progress)===revision(head)) return false;
      const parents=origin ? [origin.stamp,...origin.parents].slice(0,maxParents) : [];
      const row=encode(progress,parents);
      if (head!==start) return conflict(row);
      return commit(row);
    },
    exportTo(path) {
      if (!head) throw Error('Empty slot');
      if (history(dir).at(-1)!==previous) throw Error('Slot changed. Reopen before exporting');
      if (resolve(dirname(path))===resolve(dir)) throw Error('Choose a path outside the live slot');
      publish(resolve(path),head);
      origin=head;
    },
    async importFrom(path,expected) {
      const row=await openTransfer(path);
      if (expected!==undefined && row.stamp!==expected) throw Error('Handoff changed during transfer');
      if (head?.stamp===row.stamp) return false;
      // Never sum wallets or merge payment histories. A return trip must
      // descend from this exact snapshot, including its own prior history.
      if (head && !row.parents.includes(head.stamp))
        throw Error('Different histories. Keep both by importing into an empty slot');
      const saved=commit(row);
      origin=row;
      return saved;
    }
  };
}

if (import.meta.main) {
  const {values:{slot,file},positionals}=parseArgs({allowPositionals:true,
    options:{slot:{type:'string'},file:{type:'string'}}});
  const op=positionals[0];
  if (positionals.length!==1 || !['status','import','export'].includes(op) ||
      (op==='status' ? file!==undefined : !file))
    throw Error('Use status --slot NAME, import --slot NAME --file FILE, or export --slot NAME --file FILE');
  const local=await openSlot(slot);
  if (op==='export') local.exportTo(file);
  if (op==='import') await local.importFrom(file);
  console.log(local.revision ? '저장 위치 / Local save '+local.latest : '빈 칸 / Empty slot');
}

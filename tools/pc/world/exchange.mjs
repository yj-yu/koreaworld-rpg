// Optional folder handoff. The player chooses a private directory already
// shared between their devices. No login, network requests, watcher or daemon.
// Immutable names preserve two divergent saves even on a delayed file share.
import { lstatSync,mkdirSync,readdirSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { openSlot,openTransfer } from './slots.mjs';

const file=/^(\d{12})-([0-9a-f]{64})\.json$/;
const conflict='Different play histories. Keep both slots. Import a chosen file into a new empty slot.';
const pending='Incomplete or conflicting exchange. Wait for all files or import a chosen file into an empty slot.';

async function readLatest(dir) {
  // No wall-clock comparison. Two versions of the same turn must never
  // silently select one writer. Read the newest body, not the full history.
  const entries=readdirSync(dir).filter(x=>x.endsWith('.json')).sort();
  let stamp=null,previous=null;
  for (const [i,name] of entries.entries()) {
    const match=file.exec(name);
    if (!match || Number(match[1])!==i+1) throw Error(pending);
    previous=stamp;
    stamp=match[2];
  }
  const count=entries.length;
  if (!count) return {count,stamp};
  const path=join(dir,entries.at(-1));
  const row=await openTransfer(path);
  if (row.stamp!==stamp || (previous && !row.parents.includes(previous))) throw Error(pending);
  return {count,stamp,path,row};
}

export async function openPlaySlot(name,exchange,root) {
  if (exchange===undefined) return name===undefined?undefined:openSlot(name,root);
  if (name===undefined || !exchange || !lstatSync(exchange,{throwIfNoEntry:false})?.isDirectory())
    throw Error('Use --slot NAME with --exchange PRIVATE_DIRECTORY');
  const slot=await openSlot(name,root);
  const dir=join(resolve(exchange),'KO-OP-'+name);
  mkdirSync(dir,{recursive:true,mode:0o700});
  if (!lstatSync(dir).isDirectory()) throw Error('Expected a private exchange folder');

  async function sync() {
    const tip=await readLatest(dir);
    if (tip.stamp===slot.stamp) return 'current';
    if (tip.stamp && (!slot.stamp || tip.row.parents.includes(slot.stamp))) {
      await slot.importFrom(tip.path,tip.stamp);
      // Recheck both the revision and history before allowing a new session.
      if (slot.stamp!==tip.stamp || (await readLatest(dir)).stamp!==tip.stamp) throw Error(pending);
      return 'received';
    }
    if (tip.stamp && !slot.follows(tip.stamp)) throw Error(conflict);
    if (tip.count>=999999999999) throw Error('Start a new exchange directory');
    const out=join(dir,String(tip.count+1).padStart(12,'0')+'-'+slot.stamp+'.json');
    try { slot.exportTo(out); }
    catch(e) { if (e.code!=='EEXIST') throw e; }
    if ((await readLatest(dir)).stamp!==slot.stamp) throw Error(pending);
    return 'published';
  }
  const result=await sync();
  // Only expose the same constrained methods used by the game. Exchange
  // on a clean exit. The local checkpoints during a trip stay private.
  return {
    get revision(){return slot.revision;},
    get rows(){return slot.rows;},
    save:rows=>slot.save(rows),
    exchangeOnOpen:result,
    finishExchange:sync
  };
}

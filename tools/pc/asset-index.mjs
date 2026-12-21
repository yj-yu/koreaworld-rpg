// Development only. Fingerprint the same original data the web server
// serves plus its authoring inputs. Keep reports local. Never use a URL,
// a previous report, a save or an environment variable as a file name.
import { createHash } from 'node:crypto';
import { closeSync,constants,fstatSync,lstatSync,openSync,readdirSync,readSync } from 'node:fs';
import { join } from 'node:path';
import { runtimeFiles } from './runtime-index.mjs';

const roots=['public','src','data'],entries=['world.json','index.html'];
const part=s=>s==='.well-known'||(!s.startsWith('.')&&/^[\p{L}\p{M}\p{N} _.,+@&!()-]+$/u.test(s));
const script=/^(public|src)\/.*\.m?js$/;
function inputPath(path) {
  if (entries.includes(path)) return true;
  if (!path || typeof path!=='string' || path.length>1024 || script.test(path)) return false;
  const [root,...names]=path.split('/');
  return roots.includes(root) && names.length>0 && names.every(part);
}

// Vite exposes public/ at the root. Only successful responses that map to
// a file in the inventory become evidence. Ignore parameters and fragments.
export function assetPath(origin,address) {
  if (!address) return;
  let u,name;
  try { u=new URL(address);name=decodeURIComponent(u.pathname).slice(1); } catch {return;}
  if (u.origin!==origin || u.hostname!=='127.0.0.1' || u.protocol!=='http:' ||
      u.username || u.password || u.searchParams.has('raw') || u.searchParams.has('url')) return;
  if (!name || name==='index.html') return 'index.html';
  const path=/^(?:src|public)\//.test(name)?name:'public/'+name;
  if (inputPath(path)) return path;
}

function fingerprint(path,temp) {
  const hash=createHash('sha256'),fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
  try {
    const before=fstatSync(fd);
    if (!before.isFile()) throw Error('Expected a regular input');
    let size=0,n;
    while ((n=readSync(fd,temp,0,temp.length,null))) {
      hash.update(temp.subarray(0,n));
      size+=n;
    }
    const after=fstatSync(fd);
    if (size!==before.size || size!==after.size || before.ctimeMs!==after.ctimeMs)
      throw Error('Asset changed during scan. Run again.');
    return {sha256:hash.digest('hex'),size};
  } finally { closeSync(fd); }
}

export function assets(root,loaded=new Set(),activity,offline=new Set(runtimeFiles(root))) {
  const rows=[],scripts=new Set(),temp=Buffer.allocUnsafe(512*1024);
  const total={files:0,bytes:0,observed:0,offline:0};
  function visit(file) {
    const path=join(root,file),s=lstatSync(path,{throwIfNoEntry:false});
    if (!s || s.isSymbolicLink()) throw Error('Missing or linked game input '+file);
    if (s.isDirectory()) {
      for (const name of readdirSync(path).sort()) {
        if (['.DS_Store','.godot','__pycache__'].includes(name)) continue;
        if (!part(name)) throw Error('Unexpected game input name under '+file);
        visit(file+'/'+name);
      }
      return;
    }
    if (script.test(file)) {scripts.add(file);return;}
    if (!s.isFile() || !inputPath(file)) throw Error('Unexpected game input '+file);
    const row={file,...fingerprint(path,temp)};
    total.bytes+=row.size;
    total.files++;
    if (offline.has(file)) {row.offline=true;total.offline++;}
    if (loaded.has(file)) {
      row.observed=true;
      total.observed++;
      const sample=activity?.get(file);
      if (sample) {
        row.phases=[...sample.phases];
        row.requestedBy=[...sample.requestedBy].sort();
      }
    }
    rows.push(row);
  }
  for (const path of [...entries,...roots]) visit(path);
  for (const row of rows) if (row.requestedBy)
    row.requestedBy=row.requestedBy.filter(caller=>scripts.has(caller));
  return {format:1,total,rows};
}

function indexed(data) {
  if (data?.format!==1 || !Array.isArray(data.rows)) throw Error('Expected a game input inventory');
  const map=new Map();
  for (const row of data.rows) {
    if (!inputPath(row?.file) || map.has(row.file) || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        !Number.isSafeInteger(row.size) || row.size<0 ||
        ![row.observed,row.offline].every(v=>v===undefined || typeof v==='boolean') ||
        ![row.phases??[],row.requestedBy??[]].every(list=>Array.isArray(list) &&
          list.every(s=>typeof s==='string' && s.length<=512 && /^[\w./-]+$/.test(s) && !s.includes('..'))))
      throw Error('Invalid game input row');
    map.set(row.file,row);
  }
  return map;
}

export function assetChanges(before,after) {
  // Inventories made before asset tracking have no reference fingerprints.
  if (!before || !after) return;
  const a=indexed(before),b=indexed(after),changes=[];
  for (const file of [...new Set([...a.keys(),...b.keys()])].sort()) {
    const old=a.get(file),next=b.get(file);
    if (old?.sha256===next?.sha256 && old?.size===next?.size) continue;
    changes.push({file,change:!old?'added':!next?'removed':'modified',bytes:(next?.size??0)-(old?.size??0),
      observed:!!old?.observed,offline:!!(old?.offline||next?.offline),
      previous:old?.phases??[],requestedBy:[...new Set([...(old?.requestedBy??[]),...(next?.requestedBy??[])])]});
  }
  return changes;
}

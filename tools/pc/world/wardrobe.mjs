// Only explicit, local KO-OP profiles cross the handoff. A model ID here
// can never designate a URL, file or Unreal object. Resolve IDs against
// the shipped game. The browser's wardrobe still normalises the outfit.
import { readFileSync } from 'node:fs';
import { cleanName,RECORDS } from '../../../public/npc/named-citizen.js';
import { appearanceFields } from '../../../public/avatar/collection.js';
import { parseGameRecord } from '../life-state.mjs';

const json=p=>JSON.parse(readFileSync(new URL('../../../public/'+p,import.meta.url)));
const meta=json('data/avatar-meta.json'),manifest=json(meta.keys[3]);
export const [AVATAR,SKIN]=meta.keys;
export const LOOKS='seoulworld.avatar.looks.v1';
export const wardrobeKeys=Object.freeze([AVATAR,SKIN,RECORDS,LOOKS]);
const parts=new Map(manifest.parts.map(p=>[p.id,p]));
const map=o=>o && typeof o==='object' && !Array.isArray(o);
const fields=(o,list)=>map(o) && Object.keys(o).every(k=>list.includes(k));
const code=v=>typeof v==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const color=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
const allowed=['version','preset','outfit','body',...meta.parts,'hair','trim','sleeve','heightM',
  'colors','acc','irisColor',...appearanceFields.map(([key])=>key)];
function check(ok) {
  if (!ok) throw Error('Invalid local appearance');
}
export function checkLook(p) {
  check(fields(p,allowed) && [undefined,1,2].includes(p.version));
  if (p.body!==undefined) check(Object.hasOwn(manifest.bodies,p.body));
  for (const id of [p.preset,p.outfit]) if (id!=null) check(code(id));
  for (const slot of meta.parts) if (p[slot]!=null) {
    const part=parts.get(p[slot]);
    check(part?.slot===slot && (!p.body || part.body===p.body));
  }
  if (p.hair!=null) check(code(p.hair));
  if (p.trim!==undefined && p.trim!=='') check(code(p.trim));
  if (p.sleeve!==undefined) check(typeof p.sleeve==='boolean');
  if (p.heightM!==undefined) check(Number.isFinite(p.heightM) && p.heightM>=.8 && p.heightM<=2.3);
  for (const [k,n,offset=0] of appearanceFields) if (p[k]!==undefined)
    check(Number.isInteger(p[k]) && p[k]+offset>=0 && p[k]+offset<n);
  if (p.irisColor!=null) check(color(p.irisColor));
  if (p.colors!==undefined) check(fields(p.colors,meta.colors) && Object.values(p.colors).every(color));
  if (p.acc!==undefined) {
    check(fields(p.acc,Object.keys(meta.style.acc)));
    for (const [k,v] of Object.entries(p.acc))
      check(Array.isArray(v) && v.length===2 && color(v[1]) && meta.style.acc[k].items.some(i=>i[0]===v[0]));
  }
  return p;
}

export function checkWardrobe(values) {
  check(fields(values,wardrobeKeys));
  if (values[AVATAR]!==undefined) checkLook(values[AVATAR]);
  // The four web outfit slots are independent of the equipped profile.
  // JSON represents an empty slot before a populated one as null.
  if (values[LOOKS]!==undefined) {
    const looks=values[LOOKS];
    check(Array.isArray(looks) && looks.length<=4);
    for (const look of looks) if (look!==null) checkLook(look);
  }
  if (values[SKIN]!==undefined) check(['casual','avatar','suit'].includes(values[SKIN]));
  const list=values[RECORDS];
  if (list!==undefined) {
    const seen=new Set();
    check(Array.isArray(list));
    for (const row of list) {
      check(fields(row,['id','name','pattern','profile']) && typeof row.id==='string' &&
        /^local:[0-9a-f]{32}$/.test(row.id) && !seen.has(row.id) &&
        !!row.name && row.name===cleanName(row.name) && typeof row.pattern==='string' &&
        /^[a-zA-Z0-9_.:-]{1,160}$/.test(row.pattern));
      if (row.profile!=null) checkLook(row.profile);
      seen.add(row.id);
    }
  }
  return values;
}
export function takeWardrobe(rows) {
  const values={};
  for (const key of wardrobeKeys) if (rows[key]!==undefined) {
    values[key]=parseGameRecord(rows[key]);
    delete rows[key];
  }
  if (Object.keys(values).length) return checkWardrobe(values);
}

export function localResident(rows,id) {
  if (id.startsWith('kr:') && id.includes(':local:')) return parseGameRecord(rows[RECORDS]||'[]');
  if (!id.startsWith('local:')) return;
  const record=parseGameRecord(rows[RECORDS]||'[]').find(n=>n.id===id);
  if (!record) throw Error('Local citizen missing. Reopen the original local slot and save again.');
  return record;
}

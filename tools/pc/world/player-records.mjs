// Only gameplay fields of the player's phone and powers cross a local
// handoff. Contacts and housing are body-owned and already travel in life.
// Keep the original key names to avoid a second implementation of a rule.
import { readFileSync } from 'node:fs';
import { PHONE,parseGameRecord } from '../life-state.mjs';
import { tripRecords,journalPrefix,validJournal } from './travel-records.mjs';
import { DEFAULT_POLICY as rates } from '../../../public/economy/econ-core.js';
import { DEFAULT_POLICY as metro } from '../../../public/gov/gov-model.js';
import { NDEFAULT as nation } from '../../../public/gov/gov-nation.js';
import { COLORS,WISHES,KEEP } from '../../../public/sites/namsan-summit-rules.js';
import { WHO } from '../../../public/sites/shinsegae-square-cathedral.js';

export const GOVERNMENT='seoulworld-rpg.gov.v1',ECONOMY='seoulworld-rpg.econ.v1';
export const POWERS='seoulworld-rpg.god.v1';
export const CHECKUP='seoulworld-rpg.checkup.v1', WORKDAY='seoulworld-rpg.workday.v1';
export const RX='seoulworld-rpg.rx.v1', SCALING='seoulworld-rpg.scaling.v1', CHUNA='seoulworld-rpg.chuna.v1', VACCINES='seoulworld-rpg.vaccines.v1', MAIL='seoulworld-rpg.mail.v1', LIBRARY='seoulworld-rpg.library.v1';
export const TRAINING='seoulworld-rpg.safety-edu.v1', PARTTIME='seoulworld-rpg.parttime.v1';
export const VEHICLE='seoulworld-rpg.carjack.v1', NEEDS='seoulworld-rpg.needs.v1', MIND='seoulworld-rpg.mind.v1';
export const VISITS='seoulworld-rpg.places.v1', SITES='koop.sites', SHOES='seoulworld-rpg.seongsu-shoes.v1';
export const STEPS='seoulworld-rpg.haebangchon.v1', BOWLING='seoulworld-rpg.ci.bowl', ER_DEBT='seoulworld-rpg.er-debt.v1';
// src/walking.js uses the first six slots from the boot manifest. Read
// exactly these slots. A new config entry must not widen the handoff.
const boot=JSON.parse(readFileSync(new URL('../../../public/data/streamer-shaders.json',import.meta.url)));
export const roofKeys=Object.freeze(boot.ui.lsK.slice(0,6));
if (new Set(roofKeys).size!==6 || !roofKeys.every(s=>/^seoulworld\.(?:roof[a-z.]*|tanks|nightspot|giwa)\.v\d+$/.test(s)))
  throw Error('Check the discovery slots used by src/walking.js');
const [ROOFS,BEST,TANKS,NIGHT,TITLES,TILES]=roofKeys;

const count=n=>Number.isSafeInteger(n)&&n>=0;
const key=id=>typeof id==='string' && id.length>0 && id.length<=256;
const table=o=>o && typeof o==='object' && !Array.isArray(o);
const all=(o,test)=>table(o) && Object.entries(o).every(([k,v])=>key(k)&&test(v));
const list=(a,test)=>Array.isArray(a)&&a.length<=100000&&a.every(test);
const day=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const year=n=>count(n)&&n>=1900&&n<=9999;
const flag=x=>x===0||x===1;
const fields=(o,validators)=>table(o)&&Object.entries(o).every(([k,v])=>
  Object.hasOwn(validators,k)&&validators[k](v));
const tap=v=>fields(v,{mode:key,base:count,atMs:count,count})&&
  count(v.atMs)&&count(v.base)&&count(v.count)&&['bus','sub'].includes(v.mode);
// Reuse the policy keys that the actual simulators understand. Keep the
// stored decisions unchanged. Only the original simulator normalises them.
const choices=(v,defaults)=>table(v)&&Object.entries(v).every(([k,x])=>
  Object.hasOwn(defaults,k) && (table(defaults[k]) ? choices(x,defaults[k]) :
    Number.isFinite(x) || (defaults[k]===null && x===null) || typeof x==='boolean' && typeof defaults[k]==='boolean'));
const entry=v=>fields(v,{week:count,patch:x=>choices(x,rates)}) && count(v.week) && table(v.patch);
const event=v=>fields(v,{d:key,t:key}) && key(v.d) && key(v.t);
const shift=v=>fields(v,{d:count,g:key}) && count(v.d) && ['good','ok','bad'].includes(v.g);
const employment=v=>fields(v,{n:count,won:count,rep:o=>all(o,shift)}) && count(v.n) && count(v.won);
const level=v=>Number.isFinite(v) && v>=0 && v<=100;
const need=v=>fields(v,{t:count,n:r=>fields(r,{soc:level,ene:level,fun:level,hun:level,hyg:level})}) &&
  count(v.t) && table(v.n);
const locations=a=>list(a,x=>typeof x==='string' && /^-?\d{1,9},-?\d{1,9}$/.test(x));
const parts={
  [VEHICLE]:{n:count,fares:count,rescues:count,fires:count,escapes:count,busted:count,
    stunt:s=>Number.isFinite(s)&&s>=0},
  [GOVERNMENT]:{policy:v=>choices(v,metro),npolicy:v=>choices(v,nation),log:a=>list(a,event)},
  [ECONOMY]:{tl:a=>list(a,entry),work:employment,newsDay:count},
  [PHONE]:{gift:flag,ach:a=>list(a,key),cnt:r=>all(r,count),paid:r=>all(r,day),
    ckN:r=>all(r,year),bike:count,lastTap:tap},
  [POWERS]:{gift:flag,a:r=>all(r,count)}
};
// 놀이공원은 한국 날짜를 JSON 따옴표 없이 저장한다. 만료 판정은 게임이 맡는다.
const passDay=s=>day(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
// Site objects mix kit.once timestamps with typed notes (including the
// admission ticket and stamped cards). Preserve a set together. Skipping a
// field on an unknown version can pay a bonus or spend a ticket twice.
const pair=a=>list(a,count)&&a.length===2;
const triple=a=>list(a,count)&&a.length===3;
const counts=v=>all(v,count);
const row=(v,checks)=>fields(v,checks)&&Object.keys(checks).every(k=>Object.hasOwn(v,k));
const lock=v=>row(v,{t:count,c:i=>count(i)&&i<COLORS.length,w:i=>count(i)&&i<WISHES.length});
const card=v=>fields(v,{t:count,who:s=>['me','friend','home'].includes(s),h:n=>count(n)&&n<24,
  m:s=>typeof s==='string'&&/^[a-z]{1,24}$/.test(s),g:count,night:flag,read:flag}) &&
  ['t','who','h','m','g','night'].every(k=>Object.hasOwn(v,k));
const shopDay=o=>fields(o,{day:count,tried:counts,asked:a=>list(a,count),got:flag}) &&
  count(o.day)&&table(o.tried)&&Array.isArray(o.asked);
const notes={
  all:{tower:flag},
  'namsan-cable':{ride:v=>row(v,{n:count,day:count}),count,views:count},
  'namsan-summit':{locks:a=>list(a,lock)&&a.length<=KEEP,keeper:count,views:counts},
  'namsan-tower':{blank:count,cards:a=>list(a,card)&&a.length<=12,cities:counts,seen:counts},
  'myeongdong-stalls':{sellers:v=>all(v,pair),best:counts,others:counts},
  'myeongdong-alley':{got:v=>row(v,{day:count,list:a=>list(a,count)})},
  'shinsegae-square':{album:v=>all(v,triple)},
  'myeongdong-cathedral':{candles:a=>list(a,v=>row(v,{day:passDay,who:x=>WHO.some(([w])=>w===x)}))},
  'namdaemun-market':{bag:counts,days:a=>list(a,count)&&a.length<=30,today:shopDay,finds:count,saved:count},
  'namdaemun-alleys':{still:count},
  'ddp-visit':{chair:triple,roof:a=>list(a,count),seen:v=>all(v,a=>list(a,key))},
  'dongdaemun-malls':{dance:count,round:v=>row(v,{night:count,malls:a=>list(a,key)}),style:v=>row(v,{day:count,score:count})},
  'dongdaemun-night':{found:count,finds:a=>list(a,count),runs:pair},
  'street-food':{goods:counts},
  'heunginjimun-park':{}
};
function siteBook(value) {
  return table(value)&&Object.entries(value).every(([site,items])=>Object.hasOwn(notes,site)&&table(items)&&
    Object.entries(items).every(([name,v])=>{
      const rules=notes[site];
      if (Object.hasOwn(rules,name)) return rules[name](v);
      if (site==='dongdaemun-night' && /^ask\d+$/.test(name)) return v===-1||count(v);
      // kit.once dynamically names each first visit, view and object.
      return site!=='all' && key(name) && count(v) && v>0;
    }));
}
const shoes=v=>v===null||row(v,{feet:s=>typeof s==='string'&&/^[mf]-[a-z0-9_-]{1,72}-feet$/i.test(s),
  color:s=>s===null||typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)});
const parkPasses={
  'seoulworld-rpg:rides-pass':passDay,
  'seoulworld-rpg:everland-pass':passDay,
  'seoulworld-rpg:seoulland-pass':passDay,
  'seoulworld-rpg:gyeongju-pass':passDay
};
const whole={
  ...parkPasses,
  ...tripRecords,
  [SITES]:siteBook,
  [VISITS]:o=>table(o)&&Object.entries(o).every(([k,v])=>/^[a-z0-9-]{1,80}\/[a-z0-9_-]{1,80}$/i.test(k)&&pair(v)&&v[0]>0),
  [SHOES]:v=>fields(v,{coupon:flag,old:shoes,errand:count,shine:count}),
  [STEPS]:v=>fields(v,{kid:flag,best:n=>Number.isFinite(n)&&n>=0}),
  [BOWLING]:v=>count(v)&&v<=300,
  [ER_DEBT]:count,
  [ROOFS]:o=>all(o,count),
  [BEST]:count,
  [TANKS]:a=>locations(a) && a.length<=500,
  [NIGHT]:locations,
  [TITLES]:o=>all(o,x=>x===1),
  [TILES]:a=>locations(a) && a.length<=500,
  // When a body slot ages out, the web UI can still remember this
  // character's needs for a day. Leave expiration to that same code.
  [NEEDS]:o=>all(o,need),
  [MIND]:o=>all(o,day),
  [CHECKUP]:o=>all(o,year),
  [SCALING]:o=>all(o,year),
  [CHUNA]:o=>all(o,v=>list(v,count)&&v.length===2&&year(v[0])),
  [VACCINES]:o=>all(o,v=>all(v,r=>list(r,()=>true)&&r.length===3&&count(r[0])&&day(r[1])&&day(r[2]))),
  [MAIL]:o=>all(o,a=>list(a,r=>list(r,()=>true)&&r.length===3&&key(r[0])&&day(r[1])&&flag(r[2]))),
  [LIBRARY]:o=>all(o,v=>fields(v,{loans:a=>list(a,r=>list(r,()=>true)&&r.length===5&&key(r[0])&&count(r[1])&&day(r[2])&&flag(r[3])&&count(r[4])&&r[4]<3),stop:s=>s===''||day(s)})&&Array.isArray(v.loans)),
  [RX]:o=>all(o,day),
  [WORKDAY]:o=>fields(o,{day:count,ids:v=>list(v,key)})&&count(o.day)&&Array.isArray(o.ids),
  [TRAINING]:v=>v===1,
  [PARTTIME]:count
};
export const playerKeys=Object.freeze([...Object.keys(parts).filter(k=>k!==PHONE),...Object.keys(whole)]);

export function checkRecords(values) {
  if (!table(values)) throw Error('Invalid player records');
  for (const [k,v] of Object.entries(values)) {
    const valid=Object.hasOwn(parts,k) ? fields(v,parts[k]) :
      Object.hasOwn(whole,k) ? whole[k](v) : validJournal(k,v);
    if (!valid)
      throw Error('Unexpected local gameplay record');
  }
}

export function takeRecords(rows) {
  const values={};
  // Storage enumeration order can change with the origin. A different
  // order alone must not create a new handoff generation.
  const journals=Object.keys(rows).filter(journalPrefix).sort();
  for(const k of [PHONE,...playerKeys,...journals]) {
    if (rows[k]===undefined) continue;
    const raw=Object.hasOwn(parkPasses,k) ? rows[k] : parseGameRecord(rows[k]);
    if (parts[k]) {
      if (!table(raw)) throw Error('Invalid player record');
      const keep=Object.fromEntries(Object.keys(parts[k]).filter(f=>Object.hasOwn(raw,f)).map(f=>[f,raw[f]]));
      if (Object.keys(keep).length) values[k]=keep;
    } else values[k]=raw;
    if (k!==PHONE) delete rows[k];
  }
  if (!Object.keys(values).length) return;
  checkRecords(values);
  return values;
}

export function restoreRecords(rows,values) {
  checkRecords(values);
  for (const [k,v] of Object.entries(values))
    rows[k]=Object.hasOwn(parkPasses,k) ? v : JSON.stringify(k===PHONE ? {...v,...parseGameRecord(rows[k]??'{}')} : v);
}

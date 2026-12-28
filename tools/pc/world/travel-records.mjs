// The game already owns the journey rules. Check the complete save at the
// local slot boundary, including the parts a forgiving web reader can repair.
import { isDeepStrictEqual } from 'node:util';
import { safeID } from '../life-state.mjs';
import { KEY as FARM } from '../../../public/journey/rural/store.js';
import { valid as validLedger } from '../../../public/journey/rural/ledger.js';
import { KEY as FERRY, readBook, cargo } from '../../../public/journey/islands/log.js';
import { piers } from '../../../public/journey/islands/piers.js';
import { readLog } from '../../../public/journey/regional/log.js';
import { planStore } from '../../../public/journey/regional/plan.js';
import { progressFor } from '../../../public/journey/regional/progress.js';
import { readJournal } from '../../../public/journey/trails/journal.js';
import { maxStages } from '../../../public/journey/trails/day-route.js';
import { validSettings } from '../../../public/journey/trails/day-split.js';

const object = o => o && typeof o==='object' && !Array.isArray(o);
const only = (o, fields) => object(o) && Object.keys(o).every(k=>fields.includes(k));
const stamp = at => Number.isSafeInteger(at) && at>0;
const byActor = (rows, prefix, check) => object(rows) && Object.entries(rows).every(([id,data])=>{
  const actor=id.slice(prefix.length);
  return id.startsWith(prefix) && safeID(actor) && check(data,actor);
});

function farm(state) {
  // The original ledger verifies the balance, earlier payments, supply
  // limits, route and date. Keep its original amounts, even on a later day.
  const cargo=['region','crop','centre','channel','day','slot','pack'];
  return only(state,['rev','day','lot','plan','claimed','packing','points','stats','paidRoutes','receipts','fulfilled']) &&
    validLedger(state) &&
    (!state.lot || only(state.lot,[...cargo,'stage','harvest','quantity'])) &&
    (state.plan==null || only(state.plan,cargo)) &&
    Object.values(state.stats).every(s=>only(s,['loads','kg','points'])) &&
    (state.receipts??[]).every(r=>only(r,['region','crop','centre','quantity','channel','pickup','settled',
      'kg','fresh','metres','quality','unit','freight','commission','harvest','pack']));
}

function ferry(data,actor) {
  if (!only(data,['visits','deliveries','trip','parcel','plan','back','home','revision']) ||
      !object(data.visits) || !object(data.deliveries)) return false;
  // readBook accepts older rows and fills missing optional fields. A value
  // silently reset to null would lose a route, parcel or delivery on resume.
  const {state}=readBook(JSON.stringify({version:1,actors:{['id:'+actor]:data}}),actor);
  return Object.keys(data).every(k=>isDeepStrictEqual(data[k],state[k]) ||
      (k==='parcel' && data.parcel && !Object.hasOwn(data.parcel,'crossed') &&
        isDeepStrictEqual({...data.parcel,crossed:false},state.parcel))) &&
    (!data.trip || only(data.trip,['from','to'])) &&
    (!data.parcel || only(data.parcel,['from','to','crossed'])) &&
    [data.plan,data.back].every(v=>v==null || only(v,['index','stops'])) &&
    Object.entries(data.visits).every(([id,at])=>Object.hasOwn(piers,id) && stamp(at)) &&
    Object.entries(data.deliveries).every(([route,at])=>{
      const pair=route.split('/');
      return pair.length===2 && pair.every(id=>Object.hasOwn(piers,id)) && !!cargo(...pair) && stamp(at);
    });
}

export const tripRecords={
  'seoulworld-rpg.yeouido.ticket.v1':v=>v===1,
  [FARM]:v=>only(v,['version','players']) && v.version===1 && byActor(v.players,'id/',farm),
  [FERRY]:v=>only(v,['version','actors']) && v.version===1 && byActor(v.actors,'id:',ferry)
};
export const travelBooks=Object.freeze([FARM,FERRY]);

const [plan,active,regional,trails]=['plan','active','regional','trails'].map(k=>'seoulworld-rpg.journey.'+k+'.v1.');
export const journalPrefixes=Object.freeze([plan,active,regional,trails]);
export const journalPrefix = key => journalPrefixes.find(prefix=>key.startsWith(prefix));

function trailBook(book) {
  if (!only(book,['version','legs','recent','schedule']) ||
      (book.recent!=null && typeof book.recent!=='string') ||
      !Object.values(book.legs).every(e=>only(e,['revision','at','day','seen']) && typeof e.revision==='string')) return false;
  if (!Object.hasOwn(book,'schedule')) return true;
  const pin=book.schedule;
  // The game checks the route edition and cycling eligibility when opening
  // the actual course. The slot does not require its optional survey.
  return only(pin,['version','key','revisions','pace','budget','climb','pause','priority']) &&
    pin.version===1 && typeof pin.key==='string' && /^\d{1,12}-\d{1,4}-\d{1,4}$/.test(pin.key) &&
    Array.isArray(pin.revisions) && pin.revisions.length>0 && pin.revisions.length<=maxStages &&
    pin.revisions.every(r=>typeof r==='string' && /^[a-f0-9]{12}$/.test(r)) &&
    validSettings(pin,true) && JSON.stringify(pin).length<=512;
}

export function validJournal(key,data) {
  const prefix=journalPrefix(key);
  if (!prefix) return false;
  const suffix=key.slice(prefix.length);
  let actor;
  try { actor=decodeURIComponent(suffix); } catch { return false; }
  if (!safeID(actor) || encodeURIComponent(actor)!==suffix) return false;
  const raw=JSON.stringify(data);
  const db={getItem:k=>k===key?raw:null};
  if (prefix===plan) return Array.isArray(data) && isDeepStrictEqual(planStore(actor,db).read(),data);
  if (prefix===active) {
    if (!only(data,['version','index','stops']) || !Array.isArray(data.stops) ||
        !data.stops.every(s=>only(s,['id','name','suffix']))) return false;
    // Editing a plan leaves an older checklist dormant. Validate it against
    // the references it was written with. Never replace the real plan.
    const ids=JSON.stringify(data.stops.map(s=>s.id));
    return progressFor(actor,{getItem:k=>k===plan+suffix?ids:db.getItem(k)}).current!==null;
  }
  if (prefix===regional) return Array.isArray(data) && data.every(s=>
    only(s,['kind','name','at','key','lat','lon']) && (s.key===undefined || typeof s.key==='string' && /^[a-z0-9-]{1,60}$/.test(s.key))) &&
    isDeepStrictEqual(readLog(actor,db),data);
  return prefix===trails && object(data) && isDeepStrictEqual(readJournal(actor,db),data) && trailBook(data);
}

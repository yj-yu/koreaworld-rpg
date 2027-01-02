// Keep the player's discoveries separate from the active citizen. New
// browser origins must remember that the first visit already paid out.
import { isDeepStrictEqual } from 'node:util';
import { album as orchardAlbum } from '../../../public/grounds/orchards/visit.js';
import { MAX_JSON,validate } from '../../../public/journey/save-code.js';
import { SHELF } from '../../../public/journey/shelf-core.js';
import { captureLife,lifeKeys,parseGameRecord,QUEST,RESUME,ACTIVE } from '../life-state.mjs';
import { playerKeys,takeRecords,restoreRecords,checkRecords } from './player-records.mjs';
import { energyKeys,checkEnergy } from './energy.mjs';
import { wardrobeKeys,checkWardrobe,takeWardrobe } from './wardrobe.mjs';
import { SCULPT,verifyEdits,facialEdits } from './appearance.mjs';

export const JOURNEY='koreaCityStamps', PENDING=JOURNEY+':held';
// Private to the local playtest. No extra record on the public site.
export const FLIGHT='koop.flight.v1';
export const slotKeys=Object.freeze([...lifeKeys,JOURNEY,PENDING,FLIGHT,...energyKeys,...wardrobeKeys,...playerKeys]);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const map=x=>x && typeof x==='object' && !Array.isArray(x);
const text=x=>typeof x==='string'&&x.length<=512;
const fields=(value,names)=>map(value) && Object.keys(value).every(k=>names.includes(k));
const records=(value,test)=>map(value)&&Object.entries(value).every(([key,x])=>text(key)&&test(x));

function validPasses(rows) {
  const day = n => Number.isSafeInteger(n) && Math.abs(n) <= 100000000;
  const ranges = a => Array.isArray(a) && a.length > 0 && a.length % 2 === 0 &&
    a.every((n,i)=>day(n) && (i === 0 || (i % 2 ? n >= a[i-1] : n > a[i-1] + 1)));
  return map(rows) && Object.entries(rows).every(([id,r])=>text(id) && id.length>1 && id[0]==='@' &&
    fields(r,['rent','rentDays','ticket','ticketDays','voucher']) && ('rent' in r || 'ticket' in r) &&
    ['rent','ticket'].every(key => (key in r ? day(r[key]) : !(key+'Days' in r)) &&
      (!(key+'Days' in r) || ranges(r[key+'Days']))) &&
    (!('voucher' in r) || ('ticket' in r && count(r.voucher))));
}

function validQuest(k,value) {
  if (k==='dayPasses') return validPasses(value);
  if (k==='xp') return count(value);
  // quests.js initializes jumps even on a new game. Both it and the job
  // streak belong to the player, while the wallet stays with the citizen.
  if (['visited','jobsDone','jumps','gates','career'].includes(k)) return records(value,count);
  if (k==='football') return fields(value,['slot','games','ticks','goals','passes','tackles','saves','earned','fixture','through','bonus']) &&
    Object.values(value).every(count) && value.slot<22;
  if (k==='baseball') return fields(value,['club','order','games','pa','hits','hr','rbi','walks','bf','pitches','so','steals','catches','earned']) &&
    Object.values(value).every(count) && value.club<10 && value.order<10;
  if (k==='shift') return fields(value,['n','at']) && count(value.n) && value.n>0 && count(value.at);
  if (k==='photos') return records(value,x=>fields(x,['name','takenAt'])&&text(x.name)&&count(x.takenAt));
  // The walk writes one ordered prefix per season. Reject any row the
  // game's reader would discard or reorder instead of changing a save.
  if (k==='orchard') return Array.isArray(value) && isDeepStrictEqual(value,orchardAlbum(value).flat());
  if (k==='lastMeal') return text(value);
  if (k==='returnTrip') return fields(value,['shop','file','x','z','atX','atZ']) &&
    text(value.shop)&&text(value.file)&&/^[a-zA-Z0-9_.-]+$/.test(value.file)&&!value.file.includes('..')&&
    [value.x,value.z,value.atX,value.atZ].every(Number.isFinite);
  return false;
}

function journey(raw) {
  if (!map(raw)) throw Error('Invalid discovery history');
  // shelf is a derived display excluded from the web journey code. The
  // local slot also records which shelf completions already paid a bonus.
  const {shelf,...input}=raw;
  if (shelf!==undefined && (!fields(shelf,SHELF.map(s=>s[0]))||!Object.values(shelf).every(count)))
    throw Error('Unknown souvenir record');
  const {data,dropped}=validate(input);
  if (dropped.length || !isDeepStrictEqual(input,data)) throw Error('Unsupported discovery history');
}

function held(rows) {
  if (!Array.isArray(rows) || rows.length>5000 || rows.some(row=>
    !fields(row,['xp','won','gift','msg']) || !count(row.xp) || !count(row.won??0) ||
    (row.gift!==undefined && !text(row.gift)) || (row.msg!==undefined && !text(row.msg))))
    throw Error('Invalid pending journey reward');
}

function flight(f,rows) {
  const c=rows[RESUME] && parseGameRecord(rows[RESUME]);
  if (!c || !fields(f,['v','u','lat','lon','alt','yaw','camYaw','camPitch']) ||
      f.v!==1 || !f.u || f.u!==rows[ACTIVE] || f.u!==c.u || f.lat!==c.lat || f.lon!==c.lon ||
      ![f.alt,f.yaw,f.camYaw,f.camPitch].every(Number.isFinite) ||
      f.alt< -500 || f.alt>5000 || Math.abs(f.yaw)>Math.PI || Math.abs(f.camYaw)>Math.PI ||
      Math.abs(f.camPitch)>Math.PI/2) throw Error('Invalid flight continuation');
}

export function checkPlayer(player) {
  if (!fields(player,['quest','journey','pending','flight','energy','wardrobe','portraits','records'])) throw Error('Invalid player state');
  if (player.records!==undefined) checkRecords(player.records);
  if (player.portraits!==undefined) verifyEdits(player.portraits);
  if (player.wardrobe!==undefined) checkWardrobe(player.wardrobe);
  if (player.energy!==undefined) checkEnergy(player.energy);
  if (player.quest!==undefined && (!map(player.quest) ||
      !Object.entries(player.quest).every(([k,v])=>validQuest(k,v)))) throw Error('Unexpected quest state');
  if (player.journey!==undefined) journey(player.journey);
  if (player.pending!==undefined) held(player.pending);
  if (Buffer.byteLength(JSON.stringify(player))>5*MAX_JSON) throw Error('Player progress too large');
}

export async function captureProgress(records) {
  const {[JOURNEY]:history,[PENDING]:pending,[FLIGHT]:pose,...rows}=records;
  const player={};
  const gameplay=takeRecords(rows);
  if (gameplay) player.records=gameplay;
  if (rows[SCULPT]!==undefined) {
    player.portraits=facialEdits(rows);
    delete rows[SCULPT];
  }
  const wardrobe=takeWardrobe(rows);
  if (wardrobe) player.wardrobe=wardrobe;
  for (const key of energyKeys) if (rows[key]!==undefined) {
    (player.energy??={})[key]=parseGameRecord(rows[key]);
    delete rows[key];
  }
  if (rows[QUEST]!==undefined) {
    const q=parseGameRecord(rows[QUEST]);
    if (!map(q)) throw Error('Invalid quest state');
    delete q.won;
    if (Object.keys(q).length) player.quest=q;
  }
  if (history!==undefined) player.journey=parseGameRecord(history);
  if (pending!==undefined) player.pending=parseGameRecord(pending);
  if (pose!==undefined) {
    player.flight=parseGameRecord(pose);
    flight(player.flight,rows);
  }
  checkPlayer(player);
  return {life:await captureLife(rows),player};
}

export function restoreProgress({life,player}) {
  const rows={...life.rows};
  if (player.records!==undefined) restoreRecords(rows,player.records);
  if (player.portraits!==undefined) rows[SCULPT]=JSON.stringify(verifyEdits(player.portraits));
  if (player.wardrobe!==undefined) {
    for (const [k,v] of Object.entries(checkWardrobe(player.wardrobe))) rows[k]=JSON.stringify(v);
  }
  if (player.energy!==undefined) {
    checkEnergy(player.energy);
    for (const [key,v] of Object.entries(player.energy)) rows[key]=JSON.stringify(v);
  }
  if (player.quest) rows[QUEST]=JSON.stringify({...player.quest,...JSON.parse(rows[QUEST]||'{}')});
  if (player.journey) rows[JOURNEY]=JSON.stringify(player.journey);
  if (player.pending) rows[PENDING]=JSON.stringify(player.pending);
  if (player.flight!==undefined) {
    flight(player.flight,rows);
    rows[FLIGHT]=JSON.stringify(player.flight);
  }
  if (Object.entries(rows).reduce((n,[k,v])=>n+k.length+v.length,0)>5_242_880)
    throw Error('Slot exceeds the browser storage limit');
  return rows;
}

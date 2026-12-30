// Load one synthetic resident by ID and their original home cell. The
// player's position can be in another province. Never persist the
// population row, the server record or a copy of the household.
import { clock,codeBlock,decodeCodes,decodeTile,censusRow,tileKey } from './population-clock.js';
import { readPopulation } from './population-stream.js';
import { today,censusCitizen } from './npc-sim.js';
import { isSchoolBreak,isRestDay,kstDate } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';

export function censusKeys(id,fix) {
  if (fix?.u!==id || !/^census:[1-9]\d{0,9}$/.test(id) ||
      typeof fix.cell!=='string' || !/^-?\d{1,3}_-?\d{1,3}$/.test(fix.cell) ||
      !Number.isFinite(fix.h) || fix.h<0 || fix.h>24) return;
  return ['index','clock',fix.cell];
}

// parts: index, codes and home tile. The codes are the whole clock file, or a Map of the codes near the home (decodeCodes).
export function readResident(id,fix,time,rest,parts) {
  if (!censusKeys(id,fix)) return;
  const [index,codes,bytes]=parts;
  const meta=JSON.parse(new TextDecoder().decode(index));
  if (!meta.tiles.includes(fix.cell)) return;
  const tile=decodeTile(bytes, meta), i=tile.id.indexOf(Number(id.slice(7)));
  if (i<0 || 'census:'+tile.id[i]!==id || tileKey(tile.x[i]/500,tile.z[i]/500)!==fix.cell) return;
  const sim=clock(codes instanceof Map ? Uint8Array.from(atob(meta.clock), c => c.charCodeAt(0)) : new Uint8Array(codes), meta.walks);
  if (sim.head) {
    if (!codes.has(fix.cell)) return;
    sim.put(tile.index,codes.get(fix.cell));
  }
  sim.advance({day:today(time), slot:Math.floor(fix.h*4)%96,
    weekend:rest??isRestDay(time), vacation:isSchoolBreak(time,false), dow:kstDate(time).wd});
  return censusCitizen(censusRow(tile,meta,sim,i));
}

export async function restoreCensus(id,fix,time=gameNow(),rest,load=readPopulation) { // 31차: 게임 날짜의 일과
  const keys=censusKeys(id,fix);
  if (!keys) return;
  const [index,bytes]=await Promise.all([load(keys[0]),load(keys[2])]);
  // The built game keeps the codes of a few home tiles in a file of their own (8 KB). Only the sources read all 400,000.
  const near=JSON.parse(new TextDecoder().decode(index)).clock;
  const codes=near ? decodeCodes(await load(codeBlock(fix.cell))) : await load(keys[1]);
  return readResident(id,fix,time,rest,[index,codes,bytes]);
}

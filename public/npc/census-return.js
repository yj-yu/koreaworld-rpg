// Load one synthetic resident by ID and their original home cell. The
// player's position can be in another province. Never persist the
// population row, the server record or a copy of the household.
import { clock,decodeTile,censusRow,tileKey } from './population-clock.js';
import { readPopulation } from './population-stream.js';
import { today,censusCitizen } from './npc-sim.js';
import { isSchoolBreak,isRestDay,kstDate } from '../lib/kr-holidays.js';

export function censusKeys(id,fix) {
  if (fix?.u!==id || !/^census:[1-9]\d{0,9}$/.test(id) ||
      typeof fix.cell!=='string' || !/^-?\d{1,3}_-?\d{1,3}$/.test(fix.cell) ||
      !Number.isFinite(fix.h) || fix.h<0 || fix.h>24) return;
  return ['index','clock',fix.cell];
}

export function readResident(id,fix,time,rest,parts) {
  if (!censusKeys(id,fix)) return;
  const [index,codes,bytes]=parts;
  const meta=JSON.parse(new TextDecoder().decode(index));
  if (!meta.tiles.includes(fix.cell)) return;
  const tile=decodeTile(bytes), i=tile.id.indexOf(Number(id.slice(7)));
  if (i<0 || 'census:'+tile.id[i]!==id || tileKey(tile.x[i]/500,tile.z[i]/500)!==fix.cell) return;
  const sim=clock(new Uint8Array(codes));
  sim.advance({day:today(time), slot:Math.floor(fix.h*4)%96,
    weekend:rest??isRestDay(time), vacation:isSchoolBreak(time,false), dow:kstDate(time).wd});
  return censusCitizen(censusRow(tile,meta,sim,i));
}

export async function restoreCensus(id,fix,time=Date.now(),rest,load=readPopulation) {
  const keys=censusKeys(id,fix);
  if (!keys) return;
  return readResident(id,fix,time,rest,await Promise.all(keys.map(load)));
}

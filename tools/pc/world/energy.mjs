// Carry only the fleet's four player records. Price, capacity, consumption,
// charging, climate penalties and EV roadside assistance belong to the game.
import { BATT,FUEL,TANK,EV,tankOf,capOf } from '../../../public/app-ext/fleet.js';
import { parseGameRecord as parse } from '../life-state.mjs';

const vehicles=[
  [FUEL.keyBy,'_fid','fuel',id=>Object.hasOwn(TANK,id),tankOf],
  [BATT.keyBy,'_bid','batt',id=>EV.has(id),capOf]
];
export const energyKeys=Object.freeze([FUEL.key,BATT.key,FUEL.keyBy,BATT.keyBy]);
const record=o=>o && typeof o==='object' && !Array.isArray(o);
function amount(v,max) {
  if (!Number.isFinite(v) || v<0 || v>max) throw Error('Invalid vehicle energy');
}
export function checkEnergy(e) {
  if (!record(e) || !Object.keys(e).length || Object.keys(e).some(k=>!energyKeys.includes(k)))
    throw Error('Unexpected fleet record');
  for (const [key,max] of [[FUEL.key,FUEL.tank],[BATT.key,BATT.kWh]])
    if (e[key]!==undefined) amount(e[key],max);
  for (const [key,,,accept,limit] of vehicles) {
    if (e[key]===undefined) continue;
    if (!record(e[key])) throw Error('Invalid vehicle amounts');
    for (const [id,v] of Object.entries(e[key])) {
      if (!accept(id)) throw Error('Unsupported energy source for vehicle');
      amount(v,limit(id));
    }
  }
}

// Flush fractional consumption even when closing before the game's 5s
// write. Never grant a full tank by reloading after a short trip. The
// original loader accepts both full precision and the old 2-decimal maps.
export function saveGauges(rows,car) {
  for (const [key,field,value,accept,limit] of vehicles) {
    const id=car?.[field];
    if (id==null) continue;
    if (!accept(id)) throw Error('Unexpected vehicle gauge');
    amount(car[value],limit(id));
    const stored=rows[key]===undefined ? {} : parse(rows[key]);
    if (!record(stored)) throw Error('Invalid vehicle amounts');
    rows[key]=JSON.stringify({...stored,[id]:car[value]});
  }
}

// Sandbox the whole headless session, including temporary drives, from
// any host Node storage. No player wallets or other slot data go in here.
export function memory(values=new Map()) {
  return {get length(){return values.size;},getItem:k=>values.get(String(k))??null,
    setItem:(k,v)=>values.set(String(k),String(v)),removeItem:k=>values.delete(String(k)),
    key:i=>Array.from(values.keys())[i]??null,clear:()=>values.clear()};
}
export function fleetStorage(rows={}) {
  const storage=memory(new Map(energyKeys.filter(k=>rows[k]!==undefined).map(k=>[k,rows[k]])));
  let current;
  function attach(car) {
    if (current) throw Error('Fleet already active');
    const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
    Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
    current=car;
    return ()=>{
      current=undefined;
      if (old) Object.defineProperty(globalThis,'localStorage',old);
      else delete globalThis.localStorage;
    };
  }
  function snapshot() {
    for (const key of energyKeys) {
      const raw=storage.getItem(key);
      if (raw!==null) rows[key]=raw;
    }
    saveGauges(rows,current);
  }
  return {attach,snapshot};
}

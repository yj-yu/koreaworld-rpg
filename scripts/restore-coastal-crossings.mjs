#!/usr/bin/env node
// After fitting the address roads, repair only the documented breaks.
// node scripts/restore-coastal-crossings.mjs --write  (default: check only)
// Rebuild posted speed samples and coverage after changing any SKRR tiles.
import { fileURLToPath } from 'node:url';
import { readPacks, savePacks } from './lib/regional-packs.mjs';
import { joinMyeongchon } from './lib/myeongchon-approach.mjs';
import { samnangjin, myeongchon } from './lib/southern-bridges.mjs';
import { jindo } from './lib/jindo-bridge.mjs';
import { kimDaejung, dongbaek } from './lib/coastal-crossings.mjs';

const root = fileURLToPath(new URL('../public/korea/', import.meta.url));
const write = process.argv.includes('--write');
if (write && process.argv.includes('--check')) throw Error('Choose --write or --check');

// The Gunsan elevated approach ends 0.4 m off another elevated road.
// Coach baking can snap there, but regionalWays joins two decks only at
// shared ends. Preserve the game's two-way simplification of the ramps.
function joinGunsan(tiles) {
  const roads = tiles.get('-49,349').roads;
  const exit = [-24002.9,174517.7];
  const row = [-23994.1,174519.7,-24008.3,174517.1,-24022,174518.9,-24031,174522.3,
    -24037.9,174526.7,-24046.2,174534.8,-24052.7,174542.7];
  const matches = (r, points) => r.c === 2 && r.fl === 1 && r.w10 === 173 &&
    r.pts.length === points.length && points.every((x,i) => x === r.pts[i]);
  if (!tiles.get('-48,349').roads.some(r => matches(r,[...exit,-23995.7,174493.8])))
    throw Error('Gunsan exit changed');
  const halves = [[...row.slice(0,2),...exit],[...exit,...row.slice(2)]];
  const old = roads.filter(r => matches(r,row));
  const counts = halves.map(part => roads.filter(r => matches(r,part)).length);
  if (!old.length && counts.every(n => n === 1)) return;
  if (old.length !== 1 || counts.some(Boolean)) throw Error('Unexpected Gunsan junction');
  roads.splice(roads.indexOf(old[0]),1,...halves.map(pts => ({...old[0],pts})));
}

function plan(name,{index,old,fresh,anchors}) {
  const tiles = readPacks(root,index);
  if (fresh === dongbaek.fresh) joinGunsan(tiles);
  if (fresh === myeongchon.fresh) joinMyeongchon(tiles);
  const matches = ([id,r]) => (tiles.get(id)?.roads ?? []).filter(p => p.c === r.c && p.fl === r.fl &&
    p.w10 === r.w10 && p.pts.length === r.pts.length && p.pts.every((x,i) => x === r.pts[i]));
  const original = old.every(r => matches(r).length === 1) && fresh.every(r => !matches(r).length);
  if (original) {
    for (const row of old) {
      const roads = tiles.get(row[0]).roads;
      roads.splice(roads.indexOf(matches(row)[0]), 1);
    }
  } else if (old.some(r => matches(r).length) || fresh.some(r => matches(r).length !== 1)) {
    throw Error('Unrecognized crossing, inspect the source before replacing geometry at ' + name);
  }

  // Require exact contact with an independent road. A new deck alone cannot satisfy this.
  const installed = new Set(fresh.flatMap(matches));
  for (const [id,[x,z]] of anchors) {
    const shared = p => (p[0] === x && p[1] === z) || (p.at(-2) === x && p.at(-1) === z);
    if (!tiles.get(id).roads.some(r => !installed.has(r) && shared(r.pts)) ||
        !fresh.some(([,r]) => shared(r.pts))) throw Error('Detached approach at ' + name + ' ' + id);
  }
  if (original) for (const [id,r] of fresh) {
    const [tx,tz] = id.split(',').map(Number);
    if (!tiles.has(id)) tiles.set(id,{tx,tz,roads:[]});
    tiles.get(id).roads.push(r);
  }
  const result = savePacks(root,root,index,tiles,false);
  if (result.changed && !write) throw Error('Missing crossing at ' + name + ', run with --write');
  return () => console.log(name, write ? savePacks(root,root,index,tiles,true) : result);
}

// Complete all checks before writing the first pack.
const plans = Object.entries({jindo,kimDaejung,dongbaek,samnangjin,myeongchon}).map(([name,spec]) => plan(name,spec));
for (const apply of plans) apply();

import {distance} from '../../public/journey/regional-pass/planner.js';
import {categoryFor} from '../../public/journey/regional-pass/atlas-index.js';
import {reach} from '../../public/journey/regional-pass/progress.js';

// One public record per playable route. The identity of a checkpoint in
// passTrip is (category, id, index). Save files do not contain coordinates.
export function snapshot(routes) {
  const rows = routes.map(r=>({
    id:r.id,
    category:categoryFor(r.id),
    stops:r.stops.map(([ko,en,lat,lon,day])=>{
      const point = [ko,en,lat,lon];
      if (day!==undefined) point.push(day);
      return point;
    })
  }));
  rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const doc = {version:1,rows};
  validateSnapshot(doc);
  return doc;
}

function validateStop(stop,delivery) {
  if (!Array.isArray(stop) || stop.length!==(delivery?5:4)) return false;
  const [ko,en,lat,lon,day] = stop;
  if (![ko,en].every(s=>typeof s==='string' && s.trim() && s.length<=160)) return false;
  if (!Number.isFinite(lat) || lat<33 || lat>39) return false;
  if (!Number.isFinite(lon) || lon<124 || lon>132) return false;
  return !delivery || (Number.isInteger(day) && day>=1 && day<=5);
}

export function validateSnapshot(doc) {
  if (doc?.version!==1 || !Array.isArray(doc.rows) || !doc.rows.length || doc.rows.length>500) {
    throw Error('Expected a regional checkpoint snapshot');
  }
  const records = new Map();
  for (const row of doc.rows) {
    if (!row || !row.category || row.category!==categoryFor(row.id)) {
      throw Error('Invalid or mismatched journey category');
    }
    if (records.has(row.id)) throw Error('Repeated route '+row.id);
    if (!Array.isArray(row.stops) || row.stops.length<2 || row.stops.length>50) {
      throw Error('Invalid stop count for '+row.id);
    }
    const delivery = row.category==='delivery';
    if (!row.stops.every(s=>validateStop(s,delivery))) throw Error('Invalid stop in '+row.id);
    records.set(row.id,row);
  }
  return records;
}

function metres(a,b) {
  return distance(a,b)*1000;
}

function movedTo(old,stops) {
  // Coordinates alone can be ambiguous at a bus interchange. Prefer a
  // matching stop label if more than one candidate lies inside the radius.
  const nearby = [];
  for (const [index,stop] of stops.entries()) {
    const d = metres(old,stop);
    if (d<=reach) nearby.push({index,d,same:old[0]===stop[0] || old[1]===stop[1]});
  }
  nearby.sort((a,b)=>Number(b.same)-Number(a.same) || a.d-b.d);
  return nearby[0]?.index??null;
}

function inspectRoute(old,next) {
  const problems = [];
  const edits = [];
  const count = old.stops.length;
  const add = (index,kind,details={})=>problems.push({index,kind,...details});
  for (let index=0;index<count;index++) {
    const before = old.stops[index];
    const after = next.stops[index];
    const newIndex = movedTo(before,next.stops);
    if (!after) {
      add(index,'save-out-of-range',{newIndex});
      continue;
    }
    const drift = metres(before,after);
    if (newIndex!==null && newIndex!==index) {
      add(index,'reordered',{newIndex});
    } else if (drift>reach) {
      add(index,'relocated',{metres:Math.round(drift)});
    } else {
      if (drift>0) edits.push({index,kind:'coordinate',metres:Math.round(drift*10)/10});
      if (before[0]!==after[0] || before[1]!==after[1]) {
        edits.push({index,kind:'renamed',from:before.slice(0,2),to:after.slice(0,2)});
      }
    }
    if (before[4]!==after[4]) edits.push({index,kind:'market-day',from:before[4],to:after[4]});
  }
  if (next.stops.length>count) {
    edits.push({index:count,kind:'extended',additional:next.stops.length-count});
  }
  return {id:old.id,category:old.category,problems,edits};
}

// No automatic substitution. A station name can refer to both sides of a
// road. A changed order or destination needs a maintainer's migration decision.
export function compareSnapshots(before,after) {
  const old = validateSnapshot(before);
  const current = validateSnapshot(after);
  const added = [];
  const retired = [];
  const changed = [];
  let unchanged = 0;
  for (const [id,prior] of old) {
    const route = current.get(id);
    if (!route) {
      retired.push({id,category:prior.category,checkpoints:prior.stops.length});
      continue;
    }
    const change = inspectRoute(prior,route);
    if (change.problems.length || change.edits.length) changed.push(change);
    else unchanged++;
  }
  for (const id of current.keys()) if (!old.has(id)) added.push(id);
  const impacts = changed.reduce((count,row)=>count+row.problems.length,0);
  const lost = retired.reduce((count,row)=>count+row.checkpoints,0);
  return {
    previous:old.size,current:current.size,unchanged,
    affectedSavePositions:impacts+lost,added,retired,changed
  };
}

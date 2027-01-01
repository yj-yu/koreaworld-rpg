import { fieldCourse, sight } from './field-course.js';
import { fingerprint } from './city-chain.js';

export const widths = [250, 500, 1000, 2000];
const valid = (n, size) => Number.isInteger(n) && n >= 0 && n < size;
const same = (a,b) => a.length === b.length && a.every((v,i) => v === b[i]);

// Each strip records direction, distance and (after the first leg)
// the change in octant. A turn is relative to the printed bearings,
// never the difference between two unrounded floating-point angles.
export function proofs(sites, districts, area, legs, scale) {
  if (!valid(area,districts.length) || !valid(legs-2,4) || !valid(scale,widths.length)) return null;
  const district = districts[area];
  const map = fieldCourse(sites,district);
  if (!map) return null;
  const { stops } = map;
  const unit = widths[scale];
  const edges = stops.map(a => stops.map(b => {
    const { sector, metres } = sight(a.place,b.place);
    return { sector, metres, band:Math.floor(metres/unit) };
  }));
  const columns = [];
  for (let leg = 0; leg < legs; leg++) {
    columns.push({leg,kind:'bearing',cost:2},{leg,kind:'range',cost:3});
    if (leg) columns.push({leg,kind:'turn',cost:1});
  }
  const rows = [];
  function visit(path, cells, previous, length) {
    if (path.length > legs) {
      rows.push({ path,cells,length });
      return;
    }
    for (let i = 1; i < stops.length; i++) {
      if (path.includes(i)) continue;
      const { sector, metres, band } = edges[path.at(-1)][i];
      const next = [...cells,sector,band];
      if (previous != null) next.push((8+sector-previous)%8);
      visit([...path,i],next,sector,length+metres);
    }
  }
  visit([0],[],null,0);
  const all = (1 << columns.length)-1;
  const stamp = fingerprint([district,unit,legs,stops.map(s => s.place),rows.map(r => r.cells)]);
  return { area,legs,scale,unit,stops,edges,columns,rows,all,stamp };
}

export function ink(sheet,mask) {
  return sheet.columns.reduce((total,col,i) => total + (mask & (1<<i) ? col.cost : 0),0);
}

function difference(a,b) {
  return a.reduce((mask,x,i) => x === b[i] ? mask : mask | (1<<i),0);
}

// Distinguishing one itinerary is a weighted hitting set problem.
// Each rival must disagree on at least one retained column. A rival
// with a superset of another rival's differences adds no constraint.
export function cheapest(sheet,row,allowed = sheet.all) {
  if (!sheet.rows.includes(row) || !valid(allowed,sheet.all+1)) return null;
  const masks = new Set();
  for (const rival of sheet.rows) {
    if (rival === row) continue;
    const diff = difference(row.cells,rival.cells) & allowed;
    if (!diff) return null;
    masks.add(diff);
  }
  const needs = [...masks].filter(a => ![...masks].some(b => a !== b && (a & b) === b));
  const seen = new Set();
  let best = allowed, cost = ink(sheet,best);
  function search(mask, paid) {
    if (seen.has(mask) || paid > cost) return;
    seen.add(mask);
    const missing = needs.find(bits => !(mask & bits));
    if (!missing) {
      if (paid < cost || (paid === cost && mask < best)) {
        best = mask;
        cost = paid;
      }
      return;
    }
    for (let rest = missing; rest; rest &= rest-1) {
      const bit = rest & -rest;
      search(mask | bit,paid + sheet.columns[31-Math.clz32(bit)].cost);
    }
  }
  search(0,0);
  return { mask:best,cost };
}

export function edition(sheet,path,mask) {
  if (!sheet || !Array.isArray(path) || !valid(mask,sheet.all+1)) return null;
  const row = sheet.rows.find(r => same(r.path,path));
  if (!row) return null;
  const alternatives = sheet.rows.filter(r => r !== row && !(difference(row.cells,r.cells)&mask));
  const visible = row.cells.map((v,i) => mask & (1<<i) ? v : null);
  const price = ink(sheet,mask);
  let code = null;
  if (!alternatives.length) {
    // The packet contains only the visible clues. The recipient must
    // independently establish uniqueness against their local geography.
    const body = ['INK1',sheet.area,sheet.legs,sheet.scale,sheet.stamp,
      visible.map(v => v == null ? '_' : v.toString(36)).join('.')].join('-');
    code = body + '-' + fingerprint(body).toString(36);
  }
  return { sheet,row,alternatives,visible,price,mask,code };
}

export function readEdition(sites,districts,text) {
  if (typeof text !== 'string' || text.length > 180) return null;
  const code = text.trim();
  const parts = code.split('-');
  if (parts.length !== 7 || parts[0] !== 'INK1') return null;
  const [area,legs,scale,stamp] = parts.slice(1,5).map(Number);
  if (fingerprint(parts.slice(0,6).join('-')).toString(36) !== parts[6]) return null;
  const sheet = proofs(sites,districts,area,legs,scale);
  if (!sheet || sheet.stamp !== stamp) return null;
  const cells = parts[5].split('.');
  if (cells.length !== sheet.columns.length) return null;
  const matches = sheet.rows.filter(r => cells.every((c,i) => c === '_' || c === r.cells[i].toString(36)));
  if (matches.length !== 1) return null;
  const mask = cells.reduce((m,c,i) => c === '_' ? m : m | (1<<i),0);
  const paper = edition(sheet,matches[0].path,mask);
  return paper?.code === code ? paper : null;
}

// Every desk needs at least one printable example, including after
// changes to the citizen schedule. Do not assume the first path works.
export function sampleProof(sheet) {
  const groups = new Map();
  for (const row of sheet.rows) {
    const key = row.cells.join('/');
    groups.set(key,groups.has(key) ? null : row);
  }
  const rows = [...groups.values()].filter(Boolean);
  return rows.length ? rows[sheet.stamp % rows.length] : null;
}

export function solveEdition(paper) {
  if (!paper?.code || paper.alternatives.length) return null;
  const { sheet, row, visible } = paper;
  let draft = [0], attempts = 0, hints = 0, done = false;
  let note = null;
  const path = () => draft.slice();
  const fits = r => draft.every((v,i) => r.path[i] === v);
  function inspect() {
    if (done || draft.length < 2) return false;
    hints++;
    const sample = sheet.rows.find(fits);
    const conflict = sheet.columns.findIndex((col,i) =>
      col.leg < draft.length-1 && visible[i] != null && visible[i] !== sample.cells[i]);
    if (conflict >= 0) {
      note = { type:'conflict',column:conflict,actual:sample.cells[conflict] };
    } else if (!fits(row)) {
      // All completed legs fit, but every suffix is impossible.
      const remaining = sheet.rows.filter(fits);
      let candidates = remaining;
      for (let i = 0; i < visible.length; i++) {
        if (visible[i] == null) continue;
        candidates = candidates.filter(r => r.cells[i] === visible[i]);
        if (!candidates.length) {
          note = { type:'dead',column:i };
          break;
        }
      }
    } else note = { type:'possible' };
    return true;
  }
  return {
    view:() => ({ draft:path(),attempts,hints,done,note:note && {...note} }),
    push(n) {
      if (done || !valid(n,sheet.stops.length) || draft.includes(n) || draft.length > sheet.legs) return false;
      draft.push(n);
      note = null;
      return true;
    },
    undo() {
      if (done || draft.length <= 1) return false;
      draft.pop();
      note = null;
      return true;
    },
    submit() {
      if (done || draft.length !== row.path.length) return false;
      attempts++;
      done = same(draft,row.path);
      note = { type:done ? 'done' : 'miss' };
      return done;
    },
    inspect,
  };
}

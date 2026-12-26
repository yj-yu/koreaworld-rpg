// Where the public places of the eup and myeon towns are, from lists in the repository:
//   data/gov/overture-korea-services.json   offices, health posts, police boxes, fire stations and schools (Overture Maps, CDLA-Permissive 2.0, in parts ODbL)
//   data/bus/official/stops.tsv.gz          bus stops named after an office, a health post, a machine rental, a monument or a grain store (Korea Transportation
//                                           Safety Authority, data.go.kr, no restrictions on use). The place meant lies beside the stop, not on it.
import fs from 'node:fs';
import path from 'node:path';
import { nationalStops } from '../../bus/lib.mjs';
import { xz } from '../korea-cells.mjs';
import { builtUp } from './town-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const HOME = 13000; // the area of Seoul, public/countryside/index.js
const RURAL = /[읍면]$/;
const OFFICE = /([가-힣]+\d?[읍면])\s?(?:사무소|행정복지센터|주민센터|주민자치센터|맞춤형복지센터)/;
const STOPS = [
  ['rental', /농기계\s?임대|농업기술센터/],
  // halls and museums of independence have buildings and grounds of their own in the game
  ['memorial', /충혼탑|현충탑|(삼일|3\.?1)운동기념(비|탑)|만세(운동기념)?(탑|비)/],
  ['store', /(농협|양곡|정부)\s?창고|미곡처리장|미곡종합처리장/],
  ['health', /보건지소|보건소/],
];
const KINDS = { dong_office: 'office', gu_office: 'post', health_center: 'health', police: 'post', fire: 'post', school: 'school' };
const CENTRE = 150; // metres round a school in which its buildings are counted
const SAME = 400; // metres: stops of both directions, or stops in a row, mean one place

const outside = p => Math.hypot(p.x, p.z) > HOME;

function overture() {
  const { rows } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gov/overture-korea-services.json'), 'utf8'));
  return rows.filter(([kind]) => KINDS[kind]).map(([kind, lat, lon]) => {
    const [x, z] = xz(lon, lat);
    return { kind: KINDS[kind], x, z };
  });
}

function stops() {
  const out = [];
  for (const { name, lat, lon } of nationalStops()) {
    const [x, z] = xz(lon, lat);
    const office = OFFICE.exec(name);
    if (office) out.push({ kind: 'office', x, z, stop: true, named: office[1] });
    for (const [kind, words] of STOPS) if (words.test(name)) out.push({ kind, x, z, stop: true, march: /운동|만세/.test(name) });
  }
  return out;
}

const empty = () => ({ office: null, health: null, post: null, stores: [], rentals: [], memorials: [] });

/** One place for points of a kind that lie close together, the first one */
function merged(list) {
  const out = [];
  for (const p of list) if (!out.some(q => q.kind === p.kind && Math.hypot(p.x - q.x, p.z - q.z) < SAME)) out.push(p);
  return out;
}

/**
 * towns: createTowns() of towns.mjs, names: every 'sido|county|town' there is.
 * Answers a Map from the name of an eup or myeon to { office, health, stores: [], rentals: [], memorials: [] }, the office being the best guess at the centre
 */
export function anchorsOf(towns, names) {
  const known = new Set(names);
  const out = new Map();
  const nameOf = p => {
    const at = towns.at(p.x, p.z);
    if (!at) return null;
    // a stop says itself which office it means, which is better than the nearest point of the list near a border
    const own = p.named && at.replace(/[^|]*$/, p.named);
    return own && known.has(own) ? own : at;
  };
  const lists = overture();
  const found = [...lists.filter(p => p.kind !== 'school'), ...stops()].filter(outside).sort((a, b) => a.x - b.x || a.z - b.z);
  // offices of Overture first: they are the building itself
  const ranked = [...found.filter(p => !p.stop), ...found.filter(p => p.stop)];
  for (const p of merged(ranked)) {
    const name = nameOf(p);
    if (!name || name.startsWith('서울')) continue;
    // monuments and machine rentals count wherever they are, the rest only in an eup or myeon
    const alone = p.kind === 'rental' || p.kind === 'memorial';
    if (!alone && !RURAL.test(name)) continue;
    if (!out.has(name)) out.set(name, empty());
    const t = out.get(name);
    if (p.kind === 'rental') t.rentals.push(p);
    else if (p.kind === 'memorial') t.memorials.push(p);
    else if (p.kind === 'store') t.stores.push(p);
    else t[p.kind] ||= p;
  }
  for (const t of out.values()) t.office ||= t.health || t.post;
  // the centre of a town no list knows an office of: its school with the most houses round it
  const best = new Map();
  for (const p of lists.filter(q => q.kind === 'school' && outside(q))) {
    const name = nameOf(p);
    if (!name || name.startsWith('서울') || !RURAL.test(name) || out.get(name)?.office) continue;
    const houses = builtUp(p.x, p.z, CENTRE);
    if (houses > (best.get(name)?.houses || 0)) best.set(name, { ...p, houses });
  }
  for (const [name, p] of best) {
    if (!out.has(name)) out.set(name, empty());
    out.get(name).office = p;
  }
  return out;
}

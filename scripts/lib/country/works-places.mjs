// Chooses the yards: first where a stop or the town says what is made, then beside the sheds that stand together, one here and one there.
import { KINDS } from '../../../public/countryside/workshops/places.js';
import { hash } from '../korea-cells.mjs';
import { kerbs, isFree, isWet, pavement } from './town-ground.mjs';
import { stopsOfWorks, tradesOf } from './works-evidence.mjs';
import { yardBeside } from './works-ground.mjs';

const RADIUS = Object.fromEntries(KINDS.map(k => [k.id, k.r]));
const RURAL = /[읍면]$/;
const CELL = 250;
const GAP = 3;         // metres between two yards
const PLANT_REACH = 320; // metres from a stop to the plant it is named after
const GATE_REACH = 160;
const SAME_PARK = 1500;  // metres: stops of one name round a park mean one board
const SAME_PLANT = 350;
const TOGETHER = 170;  // metres in which other sheds make a park
const ENOUGH = 5;      // sheds of the size of a workshop
const WORKSHOP = 600;  // square metres
const APART = 260;     // metres between yards nobody has evidence for
const APART_KNOWN = 90;

/** What an ordinary workshop makes: nobody knows, so the shares are a guess [kind, share] */
const ORDINARY = [['goods', .42], ['metal', .27], ['block', .1], ['saw', .06], ['scrap', .07], ['scale', .08]];

function ordinary(x, z) {
  let q = hash(Math.round(x), Math.round(z));
  for (const [kind, share] of ORDINARY) if ((q -= share) < 0) return kind;
  return 'goods';
}

/** Things by place: near(x, z, r) */
function lookup() {
  const cells = new Map();
  return {
    add(p) {
      const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(p);
    },
    * near(x, z, r) {
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
        for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
          for (const p of cells.get(i + ',' + j) || []) if (Math.hypot(p.x - x, p.z - z) < r) yield p;
        }
      }
    },
  };
}
const some = it => !it.next().done;

/** all: the sheds, towns: createTowns(). Answers [{ x, z, yaw, kind, sign, area: 'sido|county', by }] with by: 'stop', 'town' or 'sheds' */
export function chooseYards(all, towns) {
  const sheds = lookup();
  all.forEach(s => sheds.add(s));
  const chosen = lookup();
  const out = [];
  const names = new Map();
  const nameAt = p => {
    const k = Math.round(p.x) + ',' + Math.round(p.z);
    if (!names.has(k)) names.set(k, towns.at(p.x, p.z) || '');
    return names.get(k);
  };
  const busy = (x, z, r) => some(function* () { for (const p of chosen.near(x, z, r + 14)) if (Math.hypot(p.x - x, p.z - z) < r + RADIUS[p.kind] + GAP) yield p; }());
  const keep = (yard, kind, town, by, sign) => {
    const [sido, county] = town.split('|');
    const p = { ...yard, kind, area: `${sido}|${county.split(' ')[0]}`, by };
    if (sign) p.sign = sign;
    chosen.add(p);
    out.push(p);
    return p;
  };
  const alike = (x, z, r, kind) => some(function* () { for (const p of chosen.near(x, z, r)) if (!kind || p.kind === kind) yield p; }());

  // ---- stops ----
  for (const s of stopsOfWorks()) {
    const town = nameAt(s);
    if (!RURAL.test(town)) continue;
    if (s.kind === 'gate') {
      if (some(function* () { for (const p of chosen.near(s.x, s.z, SAME_PARK)) if (p.sign === s.sign) yield p; }())) continue;
      const gate = gateNear(s, busy);
      if (gate) keep(gate, 'gate', town, 'stop', s.sign);
      continue;
    }
    if (alike(s.x, s.z, SAME_PLANT, s.kind)) continue;
    const near = [...sheds.near(s.x, s.z, PLANT_REACH)].filter(b => b.area > 250)
      .map(b => ({ b, score: Math.hypot(b.x - s.x, b.z - s.z) - (b.plant ? 80 : 0) - Math.min(100, b.area / 15) })).sort((p, q) => p.score - q.score);
    for (const { b } of near.slice(0, 14)) {
      const yard = yardBeside(b, RADIUS[s.kind], busy);
      if (!yard) continue;
      keep(yard, s.kind, town, 'stop');
      break;
    }
  }

  // ---- towns with a trade ----
  const bySize = [...all].sort((a, b) => b.area - a.area || a.x - b.x || a.z - b.z);
  const got = new Map();
  for (const b of bySize) {
    if (b.area > 4000) continue; // the works of a large firm, not of the trade
    const town = nameAt(b);
    for (const { kind, most, least } of tradesOf(town)) {
      const k = town + kind;
      if ((got.get(k) || 0) >= most || b.area < least || alike(b.x, b.z, APART_KNOWN)) continue;
      const yard = yardBeside(b, RADIUS[kind], busy);
      if (!yard) continue;
      got.set(k, (got.get(k) || 0) + 1);
      keep(yard, kind, town, 'town');
    }
  }

  // ---- sheds that stand together ----
  for (const b of bySize) {
    if (!b.plant || b.area < WORKSHOP || alike(b.x, b.z, APART) || !RURAL.test(nameAt(b))) continue;
    let n = 0;
    for (const o of sheds.near(b.x, b.z, TOGETHER)) if (o.plant && o.area >= WORKSHOP) n++;
    if (n < ENOUGH) continue;
    const kind = ordinary(b.x, b.z);
    const yard = yardBeside(b, RADIUS[kind], busy);
    if (yard) keep(yard, kind, nameAt(b), 'sheds');
  }
  return out;
}

/** Free ground at the kerb next to a stop, looking at the road */
function gateNear(stop, busy) {
  const r = RADIUS.gate;
  const list = [...kerbs(stop.x, stop.z, GATE_REACH)].sort((a, b) => a.d - b.d || a.px - b.px || a.pz - b.pz || a.nx - b.nx);
  for (const k of list.slice(0, 150)) {
    const off = k.half + pavement(k.c) + r + .3;
    const x = Math.round(k.px + k.nx * off);
    const z = Math.round(k.pz + k.nz * off);
    if (!busy(x, z, r) && !isWet(x, z) && isFree(x, z, r)) return { x, z, yaw: Math.atan2(-k.nx, -k.nz) };
  }
  return null;
}

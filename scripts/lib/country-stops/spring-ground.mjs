// A hot spring beside its bus stop: which of the real buildings is the bath house, which are inns, and free ground for the sign tower, the foot bath and the well.
//   A building is known for the bath house by the firms in it: the barber, the snack stand and the canteen of a spring carry its name in the table of shops.
//   Where no firm tells, the large building nearest to the stop is taken that no other firm is in. ESTIMATED: that choice, and every piece of free ground.
import { ROOM } from '../../../public/countryside/springs/format.js';
import { kerbs, builtUp, isFree, isWet } from '../country/town-ground.mjs';
import { inPoly } from '../korea-cells.mjs';
import { areaOf, frontOf } from './fronts.mjs';
import { shopNames } from './shop-names.mjs';

const REACH = 280; // metres from a stop to the bath house
const USE = new Set([3, 4]); // kinds of buildings that are neither homes nor greenhouses
const BATH = /온천(?:매점|식당|이발|이용|텔|호텔|관광호텔|랜드|여탕|남탕|휴게소|실내매점|주$|개발|상회)|사우나|목욕|대중탕|원탕(?!분식)|이용[소원]|이발/;
const INN = /호텔|모텔/;
const LEAST = 300; // m2 of a bath house nobody names
const HIGH = 60;   // metres: no bath fills a tower of flats
const TOWN = 40;   // buildings within 120 m of a stop: a quarter of a town, where a well in the open would be a surprise
const QUARTER = 2;  // stops of a place that has more than one bath by a road: only there a foot bath is free for everybody

/** Buildings near the stops with what is known of them */
function candidates(place, raster) {
  const names = shopNames(place.x, place.z, 700);
  const out = [];
  for (const b of raster.buildings) {
    const d = Math.min(...place.stops.map(s => Math.hypot(b.x - s.x, b.z - s.z)));
    if (d > REACH || !USE.has(b.kind) || b.h > HIGH || b.h < 3.6) continue;
    const inside = names.filter(s => Math.hypot(s.x - b.x, s.z - b.z) < 90 && inPoly(s.x, s.z, b.P)).map(s => s.name);
    const area = Math.abs(areaOf(b.P));
    const says = inside.filter(n => BATH.test(n)).length;
    out.push({ ...b, b, d, area, says, inn: inside.some(n => INN.test(n)), others: inside.length - says });
  }
  return out;
}

export const bathValue = b => 70 * Math.min(2, b.says) + 1.3 * Math.sqrt(Math.min(b.area, 2500)) - .35 * b.d;

/** { bath, inns }: the bath house and up to two inns, each with its front, or null */
export function buildingsOf(place, raster) {
  const all = candidates(place, raster);
  const withFront = list => {
    for (const b of list) {
      const front = frontOf(b.b, raster);
      if (front >= 0) return { ...b, front };
    }
    return null;
  };
  const order = (a, b) => bathValue(b) - bathValue(a) || a.x - b.x;
  const bath = withFront(all.filter(b => b.says && b.area > 120).sort(order))
    || withFront(all.filter(b => !b.others && b.area >= LEAST).sort(order));
  if (!bath) return null;
  const inns = [];
  for (const b of all.filter(q => q.inn && q.b !== bath.b && q.area > 120).sort((p, q) => p.d - q.d || p.x - q.x)) {
    const inn = withFront([b]);
    if (inn && inns.length < 2) inns.push(inn);
  }
  return { bath, inns };
}

/** Free places by the roads round the bath house: { tower, foot, well }, each { x, z, yaw } or missing. yaw: towards the road. busy(x, z, r): taken by others */
export function openGround(place, bath, busy) {
  const out = {};
  const taken = [];
  const town = Math.max(...place.stops.map(s => builtUp(s.x, s.z, 120))) > TOWN;
  const spots = [];
  for (const { x, z } of [bath, ...place.stops]) spots.push(...kerbs(x, z, 170));
  const toBath = k => Math.hypot(k.px - bath.x, k.pz - bath.z);
  spots.sort((a, b) => toBath(a) - toBath(b) || a.px - b.px || a.pz - b.pz || a.nx - b.nx);
  for (const [role, r] of Object.entries(ROOM)) {
    if (town && role !== 'tower' || role === 'foot' && place.stops.length < QUARTER) continue;
    for (const k of spots) {
      const off = k.half + r + (k.c <= 4 ? 3.2 : 1);
      const [x, z] = [k.px + k.nx * off, k.pz + k.nz * off];
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + r + 1.5) || busy(x, z, r) || isWet(x, z) || !isFree(x, z, r)) continue;
      out[role] = { x, z, yaw: Math.atan2(-k.nx, -k.nz) };
      taken.push({ x, z, r });
      break;
    }
  }
  return out;
}

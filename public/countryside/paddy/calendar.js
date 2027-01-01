// The year of one paddy: the days on which it is ploughed, flooded, planted, comes into ear and is cut, and the same for barley or ryegrass before the rice.
// Setting out and harvest by latitude, with their sources, are those of ../field/calendar.js, so that transplanters and combines stand on paddies of the right look.
//   Flooding: water is let in some days before transplanting for puddling, a week at least in the trial of JAKO202108149181767.
//   Heading: rice is cut 45 to 50 days after it (Gyeongbuk province, Seoul Shinmun 442627; Gyeonggi trials: 44 to 56 days); the last safe day is 29 August in
//   Hwaseong and 25 August in Yeoncheon (Gyeonggi-do Agricultural Research and Extension Services).
//   Midsummer drainage: 40 to 30 days before heading. Final drainage: 30 to 40 days after it (RDA, nongsaro).
//   Barley: sown in November, cut until early June, rice right after it (Jinbong in Gimje, Jeonbuk Ilbo 2014-06-12). Ryegrass: cut from 4 to 10 May in Gangjin
//   (JAKO202316473305077), 40 days or less before the rice.
// ESTIMATED: the days of ploughing, the spread between neighbours, the ryegrass harvest further north.
import { harvestDays, plantingDays } from '../field/calendar.js';

export const RICE = 1;
export const BARLEY = 2;
export const GRASS = 3;
export const DRAWS = 8; // paddies of one block differ in eight steps from the first to the last

const lerp = (a, b, t) => a + (b - a) * t;
const LAST_EARS = 240;
const CANALS = 112; // no water in the canals before

/** Days of the year of a paddy. draw: 0 (first) to DRAWS - 1 (last) */
export function yearOf(crop, lat, draw) {
  const t = (draw + .5) / DRAWS;
  const own = ((draw * 5 + 3) % DRAWS + .5) / DRAWS; // a second draw, so that not every date runs in the same order
  const [p0, p1] = plantingDays(lat);
  const [h0, h1] = harvestDays(lat);
  let plant = lerp(p0, p1, t);
  let harvest = lerp(h0, h1, t);
  let plough = plant - 46 + 8 * own;
  let flood = Math.max(CANALS, plant - 17 + 6 * own);
  let sow = null;
  let cut = null;
  if (crop === BARLEY) {
    cut = lerp(147, 160, t);
    plough = cut + 3;
    plant = cut + 11 + 5 * own;
    flood = plant - 6;
    harvest = lerp(h0 + 10, h1 + 5, t);
    sow = harvest + 8 + 6 * own;
  } else if (crop === GRASS) {
    cut = lerp(124, 141, t);
    plough = cut + 5;
    plant = Math.max(cut + 16, lerp(p0 + 4, p1, t));
    flood = plant - 8;
    sow = harvest + 4;
  }
  const heading = Math.min(harvest - 48, LAST_EARS);
  // some farmers plough straw in before winter
  const fallow = crop === RICE && draw === 5 ? harvest + 24 : null;
  return { plough, flood, plant, heading, harvest, sow, cut, fallow };
}

/** What a paddy is on a day: { stage, age: days in it }. Stages: winter crop, cut, soil, water, rice, stubble */
export function stageOf(crop, lat, draw, day) {
  const y = yearOf(crop, lat, draw);
  if (day >= y.plant && day < y.harvest) return { stage: 'rice', age: day - y.plant, y };
  if (day >= y.flood && day < y.plant) return { stage: 'water', age: day - y.flood, y };
  if (day >= y.plough && day < y.flood) return { stage: 'soil', age: day - y.plough, y };
  const since = day >= y.harvest ? day - y.harvest : day + 365 - y.harvest;
  if (y.sow !== null) {
    if (day >= y.cut && day < y.plough) return { stage: 'cut', age: day - y.cut, y };
    const sown = day >= y.harvest ? day - y.sow : day + 365 - y.sow;
    if (sown >= 0) return { stage: 'winter', age: sown, y };
  }
  if (y.fallow !== null && since >= y.fallow - y.harvest) return { stage: 'soil', age: since - (y.fallow - y.harvest), y };
  return { stage: 'stubble', age: since, y };
}

// Five-day markets, the data against the map: every market lies in its town, no stall in a building, on a main road, at a bus shelter or at the junction, and a lane of
// 3.5 m stays free along every closed street from end to end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { createMarkets } from '../public/fivedays/markets.js';
import { packPitches, unpackPitches } from '../public/fivedays/format.js';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { nearCar, nearShelter } from '../scripts/lib/country/town-ground.mjs';
import { createTowns } from '../scripts/lib/country/towns.mjs';
import { LANE } from '../scripts/lib/fivedays/pitches.mjs';
import { digitsOf, readMarkets } from '../scripts/lib/fivedays/sources.mjs';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/data/country/' + f, import.meta.url)));
const markets = createMarkets(read('fivedays.json'), async () => read('fivedays-pitches.json'));
markets.near(0, 0, 9e5);
await new Promise(r => setTimeout(r, 20));
const { list } = markets;

// ---- format and source list ----

assert.deepEqual(digitsOf('2'), [2, 7]);
assert.deepEqual(digitsOf('5'), [5, 0]);
assert.deepEqual(digitsOf('5!'), [5]);
const spot = [{ x: 1003.4, z: -20.7, yaw: 6.27 }, { x: 990, z: -31.2, yaw: 1.5 }];
unpackPitches(1000, -25, packPitches(1000, -25, spot)).forEach((p, i) => {
  assert(Math.hypot(p.x - spot[i].x, p.z - spot[i].z) < .08 && Math.cos(p.yaw - spot[i].yaw) > .999);
});
const source = new Map(readMarkets().map(m => [m.name, m]));
assert.equal(source.size, readMarkets().length, 'a name stands for one market: the journey keeps its visits by name');
assert(list.length >= 250, `${list.length} markets`);
for (const m of list) assert.deepEqual(m.days, source.get(m.name).days, m.name);
// days that a second source gives
for (const [name, digit] of [['순천 아랫장', 2], ['순창시장', 1], ['정선 아리랑시장', 2], ['구례 오일장', 3], ['청송시장', 4], ['하동 공설시장', 5], ['선산시장', 2], ['풍기시장', 3], ['함창시장', 1], ['하양공설시장', 4]]) {
  assert.equal(list.find(m => m.name === name).days[0], digit, name);
}
for (let digit = 0; digit < 10; digit++) assert(list.filter(m => m.days.includes(digit)).length > 30, `markets on days with a ${digit}`);

// ---- in its town ----

const towns = createTowns();
let near = 0;
for (const m of list) {
  const [sido, county, town] = (towns.at(m.x, m.z) || `${m.sido}||`).split('|'); // nothing is known more than 4 km from a town
  assert.equal(sido, m.sido, m.name);
  if (county === m.county && (!m.town || town === m.town)) near++;
}
assert(near / list.length > .93, `${near} of ${list.length} markets lie nearest to the point of their own town`);
// the older list of the game, made from other sources, has twenty of them: both mean the same place in the town
const xz = (la, lo) => [(lo - 126.978) * 88237.38, (37.5665 - la) * 110950];
for (const [name, , la, lo, days] of MARKET_DATA.markets) {
  const m = list.find(q => q.name === name);
  if (!m || name === '남해 고현시장') continue; // the older list puts this one into Namhae-eup, 7 km from Gohyeon
  const [x, z] = xz(la, lo);
  assert(Math.hypot(m.x - x, m.z - z) < 1200, `${name}: ${Math.round(Math.hypot(m.x - x, m.z - z))} m from the place of the older list`);
  assert.deepEqual(m.days, days, name);
}

// ---- the ground ----

const box = (p, u, v) => [p.x + Math.cos(p.yaw) * u + Math.sin(p.yaw) * v, p.z - Math.sin(p.yaw) * u + Math.cos(p.yaw) * v];
const covers = (p, x, z) => {
  const [dx, dz] = [x - p.x, z - p.z];
  return Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) < 1.35 && Math.abs(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) < .95;
};
const inHouse = (x, z) => {
  for (const [a, b] of [[0, 0], [-60, 0], [60, 0], [0, -60], [0, 60]]) if (cellOf(Math.floor((x + a) / 500), Math.floor((z + b) / 500)).b.some(P => inPoly(x, z, P))) return true;
  return false;
};
let stalls = 0;
let narrow = 0;
let lanes = 0;
for (const m of list) {
  assert(m.pitches.length >= 6 && m.pitches.length <= 60, m.name);
  stalls += m.pitches.length;
  m.pitches.forEach((p, i) => {
    assert(Math.hypot(p.x - m.x, p.z - m.z) < 230, `${m.name}: a stall far away`);
    for (const [u, v] of [[0, 0], [-1.3, -.8], [1.3, -.8], [1.3, .8], [-1.3, .8]]) assert(!inHouse(...box(p, u, v)), `${m.name}: stall ${i} in a building`);
    for (const q of roadsRound(p.x, p.z, .9)) assert(q.c >= 3, `${m.name}: stall ${i} on a main road`);
    assert(!nearShelter(p.x, p.z, 6) && !nearCar(p.x, p.z, 2.5), `${m.name}: stall ${i} at a bus shelter or on a parked car`);
    for (const q of m.pitches.slice(0, i)) assert(Math.hypot(p.x - q.x, p.z - q.z) > 1.9, `${m.name}: stalls ${i} and ${q.no} in each other`);
  });
  m.lorries.forEach(p => {
    for (const v of [-2.3, 0, 2.3]) for (const u of [-.85, .85]) assert(!inHouse(...box(p, u, v)), `${m.name}: a lorry in a building`);
    for (const q of roadsRound(p.x, p.z, .8)) assert.fail(`${m.name}: a lorry on the road of class ${q.c}`);
  });
  // walk along the closed streets and measure across them
  for (const [ax, az, bx, bz] of m.closed) {
    const l = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / l, (bz - az) / l];
    for (let t = 0; t <= l; t += 1) {
      const [x0, z0] = [ax + ux * t, az + uz * t];
      const road = [...roadsRound(x0, z0, 1)].sort((a, b) => a.d - b.d)[0];
      if (!road) continue; // the straight line leaves a bend
      // the line is written in whole metres: measure from the middle of the street itself
      const [rx, rz] = [road.bx - road.ax, road.bz - road.az];
      const f = Math.max(0, Math.min(1, ((x0 - road.ax) * rx + (z0 - road.az) * rz) / (rx * rx + rz * rz || 1)));
      const [x, z] = [road.ax + rx * f, road.az + rz * f];
      const rl = Math.hypot(rx, rz) || 1;
      let free = 0;
      let widest = 0;
      for (let s = -road.half; s <= road.half; s += .1) {
        const [px, pz] = [x - rz / rl * s, z + rx / rl * s];
        free = m.pitches.some(p => Math.abs(p.x - px) < 2 && Math.abs(p.z - pz) < 2 && covers(p, px, pz)) ? 0 : free + .1;
        widest = Math.max(widest, free);
      }
      lanes++;
      if (widest < Math.min(LANE, road.half * 2) - .25) narrow++;
    }
  }
}
assert.equal(narrow, 0, `${narrow} of ${lanes} places on closed streets are narrower than ${LANE} m`);
console.log(`[PASS] five-day market places: ${list.length} markets, ${stalls} pitches, ${markets.list.reduce((n, m) => n + m.lorries.length, 0)} lorry places clear of buildings, main roads and shelters; ${lanes} m of closed streets keep a lane of ${LANE} m (${narrow} narrower); ${near} in their own town by the nearest town point`);

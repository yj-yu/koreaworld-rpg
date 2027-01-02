// Geometry shared by the approach fits and the upstream levee bake.
// Heights use the game's vertical datum. Only relative survey Z is fitted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathGround } from './han-path-ground.mjs';

export const sample = JSON.parse(fs.readFileSync(new URL('../../data/roads/approach-sections.json',import.meta.url)));
const { x1, z1, ux, uz } = sample.southAndNorth;
const { abs, round } = Math;
const dm = v => round(v * 10) / 10;
export const local = ([x,z]) => [(z-z1)*ux-(x-x1)*uz, (x-x1)*ux+(z-z1)*uz];
export const centre = (name, t) => {
  const {start,lanes} = sample.sections[name];
  const f = (t-start)/sample.step;
  const i = Math.min(Math.floor(f), lanes[0].values.length-2);
  assert.ok(i >= 0 && f-i <= 1, 'Outside survey ' + [name,t]);
  const at = ({values:a}) => a[i]+(a[i+1]-a[i])*(f-i);
  return lanes.length === 3 ? at(lanes[1]) : .5*(at(lanes[0])+at(lanes.at(-1)));
};

// Surveyed beds of the roads on the Han levee (scripts/fit-han-levee.mjs). They replaced the estimated grades that stood here for the
// Noryang and Ichon approaches, which hung on an estimated levee 5 m too high.
// Away from the roads the ground of the cycle paths comes first (grade-han-paths.mjs).
const paths = pathGround();
export const beds = new Map(JSON.parse(fs.readFileSync(new URL('../../data/hangang/han-levee-beds.json',import.meta.url))).rows
  .flatMap(([x,z,...h]) => h.map((v,i) => [(x+i*10)+','+z,(paths.get((x+i*10)+','+z) ?? v)/10])));
export const bedHeight = (x,z,height) => beds.get(x+','+z) ?? height;

export const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
export const sites = [
  // Mapo north, road 70. B2238C800431 between A2238C800706 and A2238C800707.
  // Surveyed drop 0.443 m. Hold the fork beside the 13.775 m ramp lip.
  { tile:'-4_3', chunk:'-7_6', x:-3138.1, z:3304.95, dx:-17.2, dz:-31.1,
    before:'175763620325df46360ecb08fd637f97b1c979b0c7ac4174b63adbd509f335c7',
    // settle-lots (8d8e0a3dd) lowered 38 yard vertices elsewhere in this tile; none under this grade.
    // The ground under raised roads (grade-road-terrain --decks, 2026-12-24) lowered 25 vertices 300 m west of it.
    // ease-cycle-climbs (2027-01-02) moved 75 vertices under the cycle path of the river bank, two of them on the last shoulder of this grade (weight .02 and .16).
    after:'d7deecb24e1aaaeb5e7f442361726b38783d621b18f3662bc6de33bafe224fe3',
    profile:[
      [-143,12.35,-.035945],[-117,11.58,-.021724],[-92,11.15,0],[-69,11.45,.021141],
      [-45,12.82,.054810],[-32,13.51,.001620],[-20,13.52,0],[0,13.04,-.003692],
      [20,13,-.001863],[43,12.96,0],[60,12.98,.001932],[80,13.1,.006974],
      [120,13.45,.003804],[139,13.5,.000661]],
    weight:(s,u)=>smooth((u+35)/8)*smooth((28-u)/12)*smooth((s+125)/35)*smooth((126-s)/35),
    fork:(s,u,y)=>y+(13.73-y)*smooth((-u-2)/10)*smooth((s+24)/43)*smooth((62-s)/25) },
  // Cheonho south, road 88. B2234B610103 between A2239B206360 and A2239B206657.
  // Surveyed rise 0.45 m. Pass under both existing bridge carriageways.
  { tile:'12_2', chunk:'24_5', x:12340.65, z:2827.7, dx:-12.7, dz:14.2,
    before:'a90f066bda1c90c615fd6f03cb1bfb1fd2414e7e70cd3e6f28c1620238a723b7',
    // settle-lots (8d8e0a3dd) lowered 375 yard vertices and estate lawn (f12693089) recovered 11 cells elsewhere in this tile;
    //   grade-road-terrain --decks (2026-12-24) lowered 8 vertices 250 m west of it;
    //   none under this grade. grade-seongsu-south (2026-12-25) brought the streets of the tile to the survey, this one too.
    // ease-cycle-climbs (2027-01-02) moved 31 vertices of the tile, none under this grade.
    after:'0515ee51fe3ae7c488cbd11a58f49767b04b9ba8bab5df5bd071029170d916c9',
    profile:[
      [-190,22.8,0],[-150,22.6,-.009475],[-117,20.65,-.065273],[-85,18.32,-.07241],
      [-50,15.8,-.04223],[-32,15.23,0],[-20,15.28,.006587],[0,15.7,.02218],
      [20,16.17,.029094],[38,16.85,.048745],[70,19.25,.076418],
      [125,23.55,.069858],[165,26.1,.0316],[195,26.75,.003631]],
    weight:(s,u)=>smooth((u+47+Math.max(0,s-50)*.03)/13)*smooth((32-u-Math.max(0,-s-60)*.06)/17)*
      smooth((s+176)/43)*smooth((177-s)/31) }
];

export function siteOffset(site,x,z) {
  const len=Math.hypot(site.dx,site.dz), ux=site.dx/len, uz=site.dz/len;
  return [(x-site.x)*ux+(z-site.z)*uz,(x-site.x)*uz-(z-site.z)*ux];
}

// Independent ground fits own their cut, including shoulder tapers.
// Never restamp the estimated levee on the lower of two stacked roads.
export function fittedBank(x,z) {
  for (const site of sites) {
    if (abs(x-site.x)>220 || abs(z-site.z)>220) continue;
    if (site.weight(...siteOffset(site,x,z))>0) return true;
  }
  return beds.has(x+','+z);
}

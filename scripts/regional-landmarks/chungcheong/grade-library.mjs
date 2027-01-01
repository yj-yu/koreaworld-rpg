// Bake only the library plot, its drive and the adjoining stretch of road.
// Run from the repo root with TERRARIUM_CACHE (see scripts/lib/korea-ground.mjs).
// node scripts/regional-landmarks/chungcheong/grade-library.mjs --write
// node scripts/regional-landmarks/register-bespoke.mjs
// The plaza datum and tapers are model fits, not surveyed ground heights.
import { readFileSync, writeFileSync } from 'node:fs';
import { deepStrictEqual } from 'node:assert';
import { koreaGround } from '../../lib/korea-ground.mjs';

const file = new URL('../bespoke/lib-national-sejong.json',import.meta.url);
const site = JSON.parse(readFileSync(file));
const {origin} = JSON.parse(readFileSync('public/chunks/manifest.json'));
const x0 = (site.hero.lon-origin.lon)*origin.kx, z0 = (origin.lat-site.hero.lat)*origin.kz;
const c = Math.cos(site.meta.ry), s = Math.sin(site.meta.ry);
const {H, cover} = await koreaGround(x0-169,z0-169,x0+169,z0+169,{natural:true});
const level = 35.8;
// Check two approach elevations outside the fallback pad. A previous run
// can already have levelled the plaza, but must not change these samples.
for(const [x,z,y] of [[25550,118460,36],[25620,118530,31.9]]) {
  if(Math.abs(H(x,z)-y)>.15) throw Error('Check Sejong elevation tiles before baking');
}
const heights = new Map(), area = [];
for(let x=Math.ceil((x0-169)/10)*10;x<x0+169;x+=10) {
  for(let z=Math.ceil((z0-169)/10)*10;z<z0+169;z+=10) {
    const u=c*(x-x0)-s*(z-z0), v=s*(x-x0)+c*(z-z0);
    const key=x+','+z, h=H(x,z);
    heights.set(key,h);
    // Local bounds of the paving strips in gen_hero_lib_national_sejong.py.
    const d=Math.hypot(Math.max(0,Math.abs(u)-43.4),Math.max(0,v-36.4,-30.4-v));
    // Keep the curving road behind the library and the two end junctions.
    if(d>=75 || Math.abs(u)>100 || v < -55-Math.min(7,(u/24)**2) || v>108 || cover(x,z)===3) continue;
    const fixed=d<=10.1;
    // Ease out to the existing two approaches along the front road (v=64).
    const road=35.93+.042*Math.max(0,-u-26)+.025*Math.max(0,u-23);
    const t=Math.min(1, Math.max(0, Math.min(110-Math.abs(u),v-39,93-v)/10));
    const target=fixed?level:t*road+(1-t)*h;
    const weight=.05+30*Math.max(0,d/75-.75)**3+27*t*t;
    const near=[(x+10)+','+z,(x-10)+','+z,x+','+(z+10),x+','+(z-10)];
    heights.set(key,target);
    area.push({key,x,z,target,weight,fixed,near});
  }
}
// Relax the remaining 10 m grid against the unchanged boundary. Keep the
// carriageway near its design grade and give the planting beds more freedom.
for(let pass=0;pass<130;pass++) for(const {key,near,weight,target,fixed} of area) {
  if(!fixed) heights.set(key,(weight*target+near.reduce((a,p)=>a+heights.get(p),0))/(4+weight));
}
// JSON writes a rounded -0 as 0. Normalize it for the repeatable bake check.
const nodes=area.map(({x,z,key})=>[x,z,Math.round((heights.get(key)-level)*10)+0]);
if(!nodes.every(p=>Number.isSafeInteger(p[2]))) throw Error('Incomplete tile');
// The overview can sit metres above or below the detailed tile. Keep the
// plaza level with its centre then, leaving the surrounding road unchanged.
// The whole pad is inside one DEM tile. The detailed pad below replaces
// every point of this one, at a common height, once that tile arrives.
const plaza=area.filter(a=>a.fixed).map(({x,z})=>[x,z,0]);
const center=plaza.findIndex(([x,z])=>x===Math.round(x0/10)*10 && z===Math.round(z0/10)*10);
if(center<0) throw Error('Library centre outside its plaza');
plaza.unshift(...plaza.splice(center,1));
const pads=[{level:null,nodes:plaza},{level,needsDem:true,nodes}];
if(process.argv.includes('--write')){
  site.pads=pads;
  // Keep grid points together, one triplet per cell.
  const formatted=JSON.stringify(site,null,1).replace(/\[\s+(\d+),\s+(\d+),\s+(-?\d+)\s+\]/g,'[$1,$2,$3]');
  writeFileSync(file,formatted+'\n');
} else deepStrictEqual(site.pads,pads);
console.log('National Library of Korea, Sejong:',nodes.length,'graded points');

// Run after updating korea/lc_*.bin, the bus stop index or journey data.
// Land cover: ESA WorldCover 2021. Stops: OSM contributors via Overture.
import { readFileSync,writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';
import { groundPixels } from '../src/atlas-ground.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { MARKET_DATA } from '../public/journey/market-data.js';
const read = f => readFileSync('public/'+f);
const json = f => JSON.parse(read(f+'.json'));
const atlas = json('data/korea-atlas'), stops = json('data/korea-bus-stops').k;
function pairs(a) {
  return Array.from({length:a.length/2},(_,i)=>a.slice(2*i,2*i+2));
}
const tiles = pairs(atlas.lcTiles);
const xs = tiles.map(p=>p[0]), zs = tiles.map(p=>p[1]);
const x0 = Math.min(...xs), z0 = Math.min(...zs), side = 80;
const width = (Math.max(...xs)-x0+1)*side, height = (Math.max(...zs)-z0+1)*side;
const pixels = Buffer.alloc(width*height*4);
for (const [x,z] of tiles) {
  const src = groundPixels(inflateRawSync(read('korea/lc_'+x+'_'+z+'.bin')));
  const small = await sharp(src,{raw:{width:400,height:400,channels:4}}).resize(side).raw().toBuffer();
  for(let j=0;j<side;j++)
    small.copy(pixels,(((z-z0)*side+j)*width+(x-x0)*side)*4,j*side*4,(j+1)*side*4);
}
await sharp(pixels,{raw:{width,height,channels:4}}).webp({quality:83}).toFile('public/data/regional-ground.webp');
const names = [], {origin:o} = json('chunks/manifest');
function geo(name,kind,a,b) {
  names.push([name,kind,Math.round((b-o.lon)*o.kx),Math.round((o.lat-a)*o.kz)]);
}
for (const c of CITY_DATA.cities) {
  geo(c.name,'city',c.lat,c.lon);
  for (const [name,k,a,b] of c.spots) geo(name,k,a,b);
}
for (const [name,a,b] of RAIL_DATA.stations) geo(name,'rail',a,b);
for (const [name,,a,b] of MARKET_DATA.markets) geo(name,'market',a,b);
for (const [name,,lines,[x,z]] of METRO_DATA.stations)
  names.push([name.replace(/역?$/,'역'),'metro',x,z,lines]);
const bus = pairs(stops).map(p=>p.join('_'));
for (const key of bus) for (const [x,z,,,name] of json('korea/bs_'+key)) {
  if (name && name.length <= 13 && /(읍|면|동)(행정복지센터|주민센터|사무소)$|시청$|군청$|터미널$|해수욕장$|항구$|기차역$/.test(name))
    names.push([name,'bus',x/10,z/10]);
}
writeFileSync('public/data/regional-names.json',JSON.stringify({
  bounds:[x0*16000,z0*16000,width*200,height*200],names,bus
}));
console.log(width,height,names.length);

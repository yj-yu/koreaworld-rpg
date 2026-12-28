// Re-create the one relative 10 m grid pad in public/data/korea-atlas.json.
// Run from the repository root. The generator does not touch shared data.
// node scripts/patches/gwangyang-museum-ground.mjs [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { deepStrictEqual } from 'node:assert';

const file='public/data/korea-atlas.json', raw=readFileSync(file,'utf8');
const {pads}=JSON.parse(raw).cfg;
const id='gwangyang-jeonnam-art-museum';
const {meta:{ry},hero:{lat,lon}}=JSON.parse(readFileSync('scripts/patches/honam-overrides.json'))[id];
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const x=(lon-origin.lon)*origin.kx,z=(origin.lat-lat)*origin.kz;
const C=Math.cos(ry), S=Math.sin(ry);
// Both floor rectangles follow gen-gwangyang-jeonnam-art-museum.mjs.
// Include the four corners of every supporting quad, even at the tips.
// A 15 cm perimeter keeps the first step clear of interpolation error.
const occupied=new Set();
const cell=(a,b)=>(b-287980)/10*105+(a-52980)/10;
const anchor=cell(53900,288310);
occupied.add(anchor);
for(const [a,b,c,d] of [[-43,43,-9.2,16.2],[-43,14,16.2,25]]){
  for(let u=a-.15;u<=b+.16;u+=.15)for(let v=c-.15;v<=d+.16;v+=.15){
    const p=Math.floor((x+C*u+S*v)/10)*10,q=Math.floor((z-S*u+C*v)/10)*10;
    for(const i of [0,10])for(const j of [0,10]){
      if(p+i<53030 || p+i>53970 || q+j<288030 || q+j>288970)throw Error('Check adjacent terrain tiles');
      occupied.add(cell(p+i,q+j));
    }
  }
}
if(occupied.size!==63)throw Error('Verify museum location against both elevation samples');
// Keep the anchor elevation, whether the streamed 10 m terrain has
// arrived yet or the overview is still in use. No absolute elevation.
const cells=[anchor,...[...occupied].filter(i=>i!==anchor).sort((a,b)=>a%105-b%105||a-b)];
const pad=[53,288,anchor,cells.map(i=>[i-anchor,0]),0,[],[],null];
let found;
for(const row of pads){
  if(row[0]!==53 || row[1]!==288)continue;
  if(row[2]===anchor && !found){
    deepStrictEqual(row,pad);
    found=row;
    continue;
  }
  for(const k of [3,5,6,8])for(const [offset] of row[k]||[]){
    if(occupied.has(row[2]+offset))throw Error('Overlapping ground pad');
  }
}
if(!found && process.argv.includes('--write')){
  // Append the one row without changing the rest of the atlas.
  const old=JSON.stringify(pads), n=raw.indexOf(old);
  if(n<0 || n!==raw.lastIndexOf(old))throw Error('Review atlas formatting');
  pads.push(pad);
  writeFileSync(file,raw.slice(0,n)+JSON.stringify(pads)+raw.slice(n+old.length));
} else deepStrictEqual(found,pad);
console.log(id,cells.length,'ground nodes');

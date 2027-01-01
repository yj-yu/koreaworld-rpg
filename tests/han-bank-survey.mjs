import {laneSpots} from '../scripts/lib/lane-spots.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkNodeul} from './helpers/nodeul-survey.mjs';
import {SQUARE} from '../public/visit/naksan-line.js';
import {decodeTerrainTile,fineHeight,quadH,quadFlip} from '../src/chunk-decode.js';
import {decodeSurfaceTile,buildTerrainTileMesh} from '../src/streamer.js';
import {setHanRiverData} from '../src/hanriver.js';

const data=new URL('../public/',import.meta.url);
const han=JSON.parse(fs.readFileSync(new URL('data/han-river.json',data)));
setHanRiverData(han);
const dir=new URL('chunks/',data), edges=new Map();
// Fixed exclusion corridors used to produce the survey, before main realigned bridges.
const corridors=JSON.parse(fs.readFileSync(new URL('./han-bank-exclusions.json',import.meta.url)));
assert.equal(corridors.length,han.packed.length);
const patches=new Map(),lattice=new Map();
let changes=0,transition;
// The wall and terrace at Naksan now use the same metre grid as the Han.
// Check every seam together and keep the original river coverage separate.
const naksan={tiles:0,patches:0,joins:0,exterior:0};
const haengdang={tiles:0,patches:0,joins:0,exterior:0}; // levelled ground of the estate Haengdang 7 (scripts/haengdang-estate/level.mjs)
const park=t=>t.tx===2 && (t.tz===-1 || t.tz===-2) ? naksan : t.tx===5 && (t.tz===0 || t.tz===1) ? haengdang : null;
let count=0,tiles=0,joins=0,old=0,max=0,largest;
for(const f of fs.readdirSync(dir)){
  if(!/^height_.*\.bin$/.test(f))continue;
  const buf=fs.readFileSync(new URL(f,dir));
  if(buf.length===33091)continue;
  const t=decodeSurfaceTile(buf);
  const base=decodeSurfaceTile(buf.subarray(0,33091));
  for(let k=0;k<t.heights.length;k++){
    if(t.heights[k]===base.heights[k])continue;
    if(t.cover[k]===3)assert(t.heights[k]<=3.551 && base.cover[k]===3,'submerged transition above water');
    const x=t.x0+k%t.n*10,z=t.z0+Math.floor(k/t.n)*10;
    const id=x+','+z;
    if(lattice.has(id))assert.equal(t.heights[k],lattice.get(id));
    lattice.set(id,t.heights[k]);
    changes++;transition=buf;
  }
  let n=0;
  for(const [key,h] of t.fine){
    if(h.length===2601){old++;continue;}
    n++;count++;patches.set(key,[t,h]);
    const i=Math.round(key/2048),j=key-2048*i,x=i*50+25,z=j*50+25;
    assert.equal(Math.floor(x/1000),t.tx);
    assert.equal(Math.floor(z/1000),t.tz);
    assert.equal(fineHeight(t,x,z),h[1300]/100);
    assert.equal(fineHeight(t,x,z,true),undefined);
    for(const row of corridors){
      const [,width,a,b,u,v]=row;
      const s=(x-a)*u+(z-b)*v,l=(z-b)*u-(x-a)*v;
      if(s>=Math.min(0,row[9])-145 && s<=row[13]+145)assert(Math.abs(l)>width/2+80,'bridge '+key);
    }
    for(const [edge,start,d] of [[key+'h',0,1],[(key+1)+'h',2550,1],[key+'v',0,51],[(key+2048)+'v',50,51]]){
      const border=Array.from({length:51},(_,q)=>h[start+q*d]);
      if(edges.has(edge)){
        assert.deepEqual(border,edges.get(edge),edge);
        if(park(t))park(t).joins++;
        joins++;edges.delete(edge);
      }else edges.set(edge,border);
    }
  }
  if(n){
    if(park(t)){park(t).tiles++;park(t).patches+=n;}
    tiles++;
    if(n>max){max=n;largest=buf;}
  }
}
assert(changes>0);
assert.throws(()=>decodeTerrainTile(transition.subarray(0,-1)));
const invalid=Buffer.from(transition);
invalid.writeUInt16LE(65535,invalid.length-4);
assert.throws(()=>decodeTerrainTile(invalid),/transition vertex/);
let exterior=0,peakEdge=0;
// Check every exterior edge against the actual adjoining 10 m triangles.
for(const [key,[t,h]] of patches){
  const i=Math.round(key/2048),j=key-2048*i;
  for(const [offset,start,step] of [[1,2550,1],[-1,0,1],[2048,50,51],[-2048,0,51]]){
    if(patches.has(key+offset))continue;
    for(let k=0;k<51;k++){
      const q=start+k*step,x=i*50+q%51,z=j*50+Math.floor(q/51);
      const u=(x-t.x0)/10,v=(z-t.z0)/10,a=Math.floor(u),b=Math.floor(v);
      const {heights:y,n}=t,l=b*n+a;
      const level=quadH(y[l],y[l+1],y[l+n],y[l+n+1],u-a,v-b,quadFlip(y,t.cover,l,n));
      peakEdge=Math.max(peakEdge,Math.abs(level-h[q]/100));
      if(park(t))park(t).exterior++;
      exterior++;
    }
  }
}
console.log({changes,exterior,peakEdge});
assert.equal(exterior-naksan.exterior-haengdang.exterior,233376);
assert.deepEqual(naksan,{tiles:2,patches:53,joins:71,exterior:3570});
assert.deepEqual(haengdang,{tiles:2,patches:18,joins:27,exterior:918});
assert(peakEdge<.006);
const nodeul=decodeSurfaceTile(fs.readFileSync(new URL('height_-2_5.bin',dir)));
checkNodeul(nodeul,['-4_10','-3_10'].map(key=>fs.readFileSync(new URL('c_'+key+'.bin',dir))));
// The infill under the north path adds two shared edges. Both exposed
// edges are still tested against the neighbouring 10 m triangles above.
assert.equal(joins-naksan.joins-haengdang.joins,19992);

// Follow the middle of the south path and both handrails from the
// terrace to the foot. The last six metres used to drop by up to 2.83 m.
const [hill]=patches.get(51*2048-31), length=Math.hypot(6,11.5);
for(const offset of [-1.68,0,1.68]){
  let last;
  for(let j=0;j<=23;j++){
    const x=2566+6*j/23+offset*11.5/length,z=-1505.5+j/2-offset*6/length;
    const y=fineHeight(hill,x,z);
    assert.ok(Number.isFinite(y) && (j===0 || Math.abs(y-last)<.15),'Naksan path '+[x,z,y]);
    last=y;
  }
}

// Terrain triangles just outside the square crossed the edge of
// the granite by up to 9 mm, visible when looking along the paving.
for(let i=0;i<SQUARE.line.length;i++){
  const [x,z]=SQUARE.line[i],[u,v]=SQUARE.line[(i+1)%SQUARE.line.length];
  const n=Math.ceil(Math.hypot(u-x,v-z)*25);
  for(let j=0;j<=n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
    assert(level(hill,a,b)<SQUARE.y+.07,'ground through paving '+[a,b]);
  }
}

// The north-west corner used to drop 3.68 m in two metres and
// the rock bank east of the building rose 3.55 m over the same run.
// Check through the last fine samples and onto the coarse hillside.
for(let x=2544;x<=2548;x++)for(let z=-1540;z>=-1548;z--){
  const fall=level(hill,x,z)-level(hill,x,z-2);
  assert(Math.abs(fall)<=2.01,'Naksan north shoulder '+[x,z,fall]);
}
for(let z=-1526;z<=-1518;z++)for(let x=2590;x<=2598;x++){
  const rise=level(hill,x+2,z)-level(hill,x,z);
  assert(Math.abs(rise)<=(x===2598?1.6:2.01),'Naksan east bank '+[x,z,rise]);
}
assert(Math.abs(level(hill,2546,-1542)-72.4)<.01);
assert(level(hill,2599,-1521)-level(hill,2590,-1521)>7);

// Compare all 81 perimeter patches on the same original dry mask. Sample
// across neighbouring patches, including the coarse side of a transition.
const rim=JSON.parse(fs.readFileSync(new URL('./han-bank-rim.json',import.meta.url)));
assert.equal(rim.length,81);
function coarse(t,x,z){
  const u=(x-t.x0)/10,v=(z-t.z0)/10,a=Math.floor(u),b=Math.floor(v);
  const {heights:h,n}=t,l=b*n+a;
  return quadH(h[l],h[l+1],h[l+n],h[l+n+1],u-a,v-b,quadFlip(h,t.cover,l,n));
}
function level(t,x,z){return fineHeight(t,x,z)??coarse(t,x,z);}
// Bit mask from the original 441576d5 DEM, in rim order (x, then z).
const mask=fs.readFileSync(new URL('./han-bank-dry.bin',import.meta.url));
assert.equal(mask.length,Math.ceil(81*2500/8));
let bit=0;
let dry=0;
const excess=[0,0,0,0],limits=[.1,.2,.4,1];
// The last two fields store the count over 20% in 13e3aac9 and
// whether this patch regressed in the preceding terrain update.
let recovered=0;
for(const [i,j,prior,regressed] of rim){
  const start=excess[1];
  const [t]=patches.get(i*2048+j);
  for(let x=i*50;x<i*50+50;x++)for(let z=j*50;z<j*50+50;z++){
    const b=bit++;
    if(!(mask[b>>3] & (1<<(b&7))))continue;
    dry++;
    const dx=x===t.tx*1000?level(t,x+1,z)-level(t,x,z):(level(t,x+1,z)-level(t,x-1,z))/2;
    const dz=z===t.tz*1000?level(t,x,z+1)-level(t,x,z):(level(t,x,z+1)-level(t,x,z-1))/2;
    const g=Math.hypot(dx,dz);
    limits.forEach((v,k)=>{if(g>v)excess[k]++;});
  }
  const current=excess[1]-start;
  assert(current<=prior,'steeper transition '+[i,j,prior,current]);
  if(regressed && current<prior)recovered++;
}
console.log({dry,excess,recovered});
assert.equal(recovered,32);
assert(dry>190000);
assert(excess.every((v,k)=>v<[135042,97530,43164,23][k]));
for(const [x,z,h,maxGap] of [[-8424,1950,45,20],[-8396,1950,45,12],[11900,724,90,8],[11460,722,90,7.63]]){
  const [t]=patches.get(Math.floor(x/50)*2048+Math.floor(z/50))??
    patches.get(Math.floor(x/50)*2048+Math.floor(z/50)-1)??
    patches.get((Math.floor(x/50)-1)*2048+Math.floor(z/50));
  assert(Math.abs(level(t,x,z)-h)<maxGap);
}
assert.equal(han.packed.length,27);
assert.equal(old,1242); // 1,209 park cells and 33 interpolated approach cells.
// These are calibration residuals, not unseen elevation error.
// Re-run scripts/han_bank.py with --holdout for the 69 excluded points.
const anchors=JSON.parse(fs.readFileSync(new URL('./han-bank-anchors.json',import.meta.url)));
assert.equal(anchors.length,348);
const extension=JSON.parse(fs.readFileSync(new URL('./han-bank-extension.json',import.meta.url)));
assert.equal(extension.length,49);
const cache=new Map();
let peak=0,lanes=0;
for(const [x,z,y] of [...anchors,...extension]){
  const f='height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin';
  if(!cache.has(f))cache.set(f,decodeTerrainTile(fs.readFileSync(new URL(f,dir))));
  // Three spots on lanes, where the ground follows the lane height of the HD road map instead.
  const lane=laneSpots.find(s=>Math.hypot(s.x-x,s.z-z)<1);
  if(lane){lanes++;const off=Math.abs(fineHeight(cache.get(f),x,z)-lane.y);assert(off<.5,'lane height '+[x,z,lane.y,off]);continue;}
  const error=Math.abs(fineHeight(cache.get(f),x,z)-y);
  assert(error<0.006,'bank anchor '+[x,z,y,error]);
  peak=Math.max(peak,error);
}
console.log({peak});
assert(lanes===3&&laneSpots.length===3);
assert.equal(count-naksan.patches-haengdang.patches,11140);
assert.equal(tiles-naksan.tiles-haengdang.tiles,105);
assert.throws(()=>decodeTerrainTile(largest.subarray(0,-1)));
const mesh=await buildTerrainTileMesh(largest,true,true);
// The largest survey has 126 additional vertical faces. The full
// ground triangulation keeps the original vertex and index ranges.
const size=decodeTerrainTile(largest).fine.size;
const first=60000+14850*size,top=101*101+2601*size;
assert.equal(mesh.idx.length,first+3*126);
assert.equal(mesh.pos.length,3*(top+144));
assert(mesh.idx.subarray(0,first).every(i=>i<top));
assert(mesh.idx.subarray(first).every(i=>i>=top && mesh.norm[3*i+1]===0));
for(const a of [mesh.pos,mesh.norm,mesh.col])assert(a.every(Number.isFinite));
console.log({count,tiles,joins,old,max});

// No wall across a road: 4 m along the middle of a ground road on the 1 m patches, or of a main carriageway anywhere along the river, rise or fall by 3 m at most. The steep streets below had
// more before the levee roads were laid at their surveyed heights: [x, z, step then]. They may not get more than .4 m worse.
{
  const {decodeChunk}=await import('../src/chunk-format.js'),{heightAt:ground}=await import('../scripts/bake-props.mjs'); // as the game draws it
  const known=[[-7803, -397, 6.1], [-9502, -1159, 5.4], [-9506, -1158, 5.2], [-13991, -2028, 2.9], [-13993, -2024, 2.9], [-1638, 6272, 3.0], [-1808, 6438, 3.1], [-3099, 5545, 3.3], [-3303, 5609, 3.4], [-3102, 5570, 3.5], [10968, 2755, 3.3], [11708, 919, 4.5], [11711, 921, 4.8], [11715, 922, 3.1], [11727, 905, 6.0], [11650, 1692, 4.5], [11641, 1684, 3.8], [11638, 1681, 5.3], [1448, 4764, 7.0], [1450, 4761, 7.0], [1456, 4755, 3.1], [1458, 4752, 7.8], [1461, 4749, 6.1], [2642, 3992, 3.1], [2811, 3748, 4.0], [2809, 3738, 4.0], [3358, 2465, 3.5], [3360, 2475, 3.1], [3285, 3138, 4.5], [3287, 3142, 3.4], [3714, 2375, 5.7], [3711, 2373, 14.5], [3708, 2370, 10.3], [3702, 2365, 9.0], [3734, 2378, 7.0], [3696, 2361, 9.9], [3710, 2358, 8.2], [3714, 2360, 10.2], [3604, 2385, 11.8], [3608, 2385, 11.9], [3612, 2386, 3.0], [3616, 2387, 3.7], [3622, 2388, 13.6], [3626, 2388, 5.4], [3692, 2363, 8.6], [-7947, 245, 3.2], [9734, 4183, 3.1]]; // the last two are new: a side street beside the levee road, and lanes that a ramp crosses at another height
  const all=new Set(fs.readdirSync(dir).filter(f=>/^height_/.test(f)).flatMap(f=>{const b=fs.readFileSync(new URL(f,dir));return b.length===33091?[]:[...decodeSurfaceTile(b).fine.keys()];})); // with Yeouido
  const on=(x,z)=>all.has(Math.floor(x/50)*2048+Math.floor(z/50));let tried=0;
  const levee=new Set(JSON.parse(fs.readFileSync(new URL('../data/hangang/han-levee.json',import.meta.url))).lines.flatMap(l=>l.slice(1).flatMap((v,i,a)=>i%3?[]:[Math.floor(v/200)+','+Math.floor(a[i+1]/200)]))); // 200 m squares
  const river=(x,z)=>[-1,0,1].some(i=>[-1,0,1].some(j=>levee.has((Math.floor(x/200)+i)+','+(Math.floor(z/200)+j))));
  for(const f of fs.readdirSync(dir)){
    const m=/^c_(-?\d+)_(-?\d+)\.bin$/.exec(f);if(!m||Math.abs(m[1])>40||m[2]< -12||m[2]>18)continue;
    for(const {pts:p,c,flags} of decodeChunk(Uint8Array.from(fs.readFileSync(new URL(f,dir))).buffer).roads)if(c<=4&&!(flags&1))for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2),L=Math.hypot(u-x,v-z);
      for(let s=0;s+4<=L;s+=4){const X=x+(u-x)*s/L,Z=z+(v-z)*s/L,U=X+(u-x)*4/L,V=Z+(v-z)*4/L;if(!on(X,Z)&&!on(U,V)&&(c||!river(X,Z)))continue;tried++;
        const step=Math.abs(ground(X,Z)-ground(U,V));assert(step<=3||known.some(([a,b,h])=>Math.hypot(a-X,b-Z)<8&&step<h+.4),'wall across a road '+[X,Z,c,step].map(a=>+a.toFixed(1)));}
    }
  }
  assert(tried>50000);
}

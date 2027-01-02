// No terrain, imports into the browser build or frame traffic in Seoul.
// A site keeps its original catalogue ordinal and per-rotor phase. Group
// a few neighbouring sites per bucket once, on the first regional visit.
import {SEEN,windMs,tipSpeed,facing} from '../../../public/nature/wind-farms.js';
import {hash} from '../../../public/nature/kit.js';
import {readFileSync} from './build-inputs.mjs';

let source;
const bucket=x=>Math.floor(x/SEEN);
const catalogue=new URL('../../../public/data/nature/wind-farms.json',import.meta.url);
function sites() {
  if (source) return source;
  const {at,size}=JSON.parse(readFileSync(catalogue));
  if (size.length!==8 || !size.every(([,h,r])=>h>=30 && h<=120 && r>=15 && r<=80) ||
      !at.length || at.length%4 || at.length/4>4096) throw Error('Invalid wind farm catalogue');
  const cells=new Map();
  for (let i=0;i<at.length;i+=4) {
    const x=at[i],z=at[i+1],c=at[i+2],sea=at[i+3],index=i/4;
    if (![x,z,c,sea].every(Number.isSafeInteger) || !size[c] || (sea!==0 && sea!==1))
      throw Error('Invalid wind farm site');
    const key=bucket(x)+','+bucket(z);
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push({index,x,z,c,sea,phase:Math.fround(hash(index,7)*2*Math.PI)});
  }
  return source={cells,sizes:size.map(([,h,r])=>[h,r])};
}

export function windSites(x,z,side=0,probe=false) {
  if (Math.hypot(x+side/2,z+side/2)+side*Math.SQRT1_2<=32500-SEEN) return;
  const {cells,sizes}=sites(),rows=probe?null:[];
  for (let a=bucket(x-SEEN);a<=bucket(x+side+SEEN);a++) {
    for (let b=bucket(z-SEEN);b<=bucket(z+side+SEEN);b++) {
      const list=cells.get(a+','+b);
      if (!list) continue;
      for (const site of list) {
        const dx=Math.max(0,x-site.x,site.x-x-side),dz=Math.max(0,z-site.z,site.z-z-side);
        if (dx*dx+dz*dz>=SEEN*SEEN) continue;
        if (probe) return true;
        rows.push(site);
      }
    }
  }
  if (rows?.length) return {sizes,rows:rows.sort((a,b)=>a.index-b.index)};
}

// WND1 uses the browser's monotonic render clock, never the accelerated
// solar calendar. Send two shared controls, not one transform per rotor.
export function windBlock(frame) {
  const sample=frame.sky?.turbines;
  if (!sample || frame.player?.inside || !frame.tile || !frame.player?.position) return;
  const [east,,south]=frame.player.position;
  const x=frame.tile[0]*1000+east,z=frame.tile[1]*1000+south;
  if (!Number.isFinite(x) || !Number.isFinite(z) || !windSites(x,z,0,true)) return;
  const [ms,v,d,liveOn]=sample;
  if (!Number.isFinite(ms) || ms<0 || (v!=null && !Number.isFinite(v)) ||
      (d!=null && !Number.isFinite(d))) return;
  const weather={mode:frame.sky.weather,liveOn,liveData:{windSpeedMs:v??undefined}};
  const out=Buffer.alloc(16);
  out.writeDoubleLE(ms);
  out.writeFloatLE(tipSpeed(windMs(weather)),8);
  // Half turns are exact, unlike a rounded float PI which would change
  // the chosen side of a 180 degree heading reversal.
  out.writeFloatLE(facing((d||0)%360)/(2*Math.PI),12);
  return out;
}

// Reserve the carriageways of other chunks when placing piers. Test the
// same clipped and rounded deck vertices that piers() visits in the worker.
import fs from 'node:fs';
import {segmentGrid} from './lib/road-reference.mjs';
import {manifest,roadWorker} from './lib/seoul-road-worker.mjs';

const build=await roadWorker(),grid=segmentGrid(32),decks=[];
let radius=0;
for(const key of Object.keys(manifest.chunks).sort()) {
  const [tx,tz]=key.split(',').map(Number);
  const {roads,roadSegs}=build(tx,tz,true);
  for(const {c,flags,w,pts} of roads)if(c<=4 && !(flags&1)) {
    grid.add({key,w,pts});
    radius=Math.max(radius,w*.5+1.4);
  }
  for(const s of roadSegs || []) if(s.ys && s.bridge && s.c<=4)decks.push([key,s]);
}
const veto={};
let count=0;
for(const [key,{pts:P,w}] of decks) {
  for(let i=1;i+1<P.length;i++) {
    const [x,z]=P[i],dx=P[i+1][0]-P[i-1][0],dz=P[i+1][1]-P[i-1][1];
    const len=Math.hypot(dx,dz)||1;
    let blocked=false,own=false;
    for(const o of w>16?[-w*.22,w*.22]:[0]) {
      grid.near(x-o*dz/len,z+o*dx/len,radius,(s,d)=>{
        if(d<s.r.w*.5+1.4) {
          if(s.r.key===key)own=true;
          else blocked=true;
        }
      });
    }
    if(blocked && !own) {
      (veto[key]??=[]).push(Math.round(x*2),Math.round(z*2));
      count++;
    }
  }
}
const file=new URL('../public/data/pier-veto.json',import.meta.url);
const data=JSON.stringify(veto);
if(process.argv.includes('--check')) {
  if(fs.readFileSync(file,'utf8')!==data)throw Error('Rebuild pier-veto.json');
} else fs.writeFileSync(file,data);
console.log('veto vertices',count,'chunks',Object.keys(veto).length,'bytes',data.length);

// Fit the estimated vertical alignment to the actual worker geometry.
// Always replay with overrides disabled. No read-back of fitted heights.
//   node scripts/build-deck-profiles.mjs --write | --check | --dry-run [--out=DIR]
import fs from 'node:fs';
import path from 'node:path';
import {roadWorker,manifest,terrainY,water} from './lib/seoul-road-worker.mjs';
import {segmentGrid} from './lib/road-reference.mjs';
import {coarse,fitDeckGrades,inspectProfile,sample,simplify} from './lib/deck-grades.mjs';
import {solveDecks} from './lib/deck-solve.mjs';
import {PAINT_FIT,SITE_PINS} from './lib/road-pins.mjs';
import {applyRiverGrades,applyGrades,meetControls} from './lib/han-approaches.mjs';
import {viaductControls} from './lib/viaduct-controls.mjs';
import {isIn,settled} from './lib/settled-decks.mjs';
import {deckKey,applyProfile} from '../public/structs/deck-profiles.js';
import {bridgeSurfaceAt} from '../src/han-geo.js';

const write=process.argv.includes('--write'),check=process.argv.includes('--check'),dry=process.argv.includes('--dry-run');
if (write+check+dry!==1) throw Error('Choose --write, --check or --dry-run');
const deckPins=new Set();
const build=await roadWorker({deckProfiles:{},deckPins});
const rows=[],ground=segmentGrid(40);
const elevation=(x,z)=>{
  const y=terrainY(x,z);
  return y==null ? null : y+.15;
};
for (const {tx,tz} of Object.values(manifest.chunks)) {
  const {roads,roadSegs}=build(tx,tz,true);
  for (const r of roads) if (r.c<=4 && !(r.flags & 1)) {
    r.elevation=elevation;
    ground.add(r);
  }
  for (const {pts:P,ys,w,c,f} of roadSegs||[]) {
    if (c>4 || !ys || !(f&128)) continue;
    const d=[0];
    for (let i=1;i<P.length;i++) d.push(d.at(-1)+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    // A crest between two samples must stay under the asphalt too (Olympic-daero at Dongjak). Lift a sample only by what
    // the straight line from it to its neighbour misses the ground by (every metre), so flat stretches keep their fit.
    const G=P.map(([x,z])=>terrainY(x,z));
    // not on roads that pass under a Han bridge deck: there the headroom to the deck above wins (Gangbyeonbuk-ro under Gwangjin Bridge)
    const underHan=P.some(([x,z])=>bridgeSurfaceAt(x,z,0)!=null);
    for(let i=1;i<P.length;i++){
      const a=G[i-1],b=G[i];
      if(a==null||b==null)continue;
      const L=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),n=Math.ceil(L);
      let need=0;
      for(let k=1;k<n;k++){const t=k/n,g=terrainY(P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t);if(g!=null)need=Math.max(need,g-(a+(b-a)*t));}
      // samples keep .18 m over the ground, which covers a crest up to .1 m above the line
      if(need>.1 && !underHan){G[i-1]=Math.max(G[i-1],a+need);G[i]=Math.max(G[i],b+need);}
    }
    const wet=P.map(([x,z])=>water(x,z));
    const Y=Array.from(ys);
    const pinned=deckPins.has(deckKey(P,{w,f}));
    rows.push({P,Y,w,c,f,d,G,wet,pinned,original:inspectProfile(d,Y)});
  }
}
const banks=applyRiverGrades(rows)+applyGrades(rows,viaductControls,true);
const met=meetControls(rows);
const {profiles}=fitDeckGrades(rows,ground);
// Hand-fitted chunks stay, and so do the places in settled-decks.mjs.
const pins=new Set([...PAINT_FIT,...SITE_PINS]);
const solved=solveDecks(rows,{ground,terrain:terrainY,bridge:(x,z,pad)=>bridgeSurfaceAt(x,z,pad),river:16,
  freeze:(x,z)=>isIn(settled,x,z) || pins.has(Math.floor(x/500)+','+Math.floor(z/500)),log:console.log});
for (const [r,p] of solved.profiles) profiles.set(r,p);
// A deck still under a bump of the ground keeps its height as a number. grade-road-terrain can then take the bump off;
// without this the deck would follow the ground down. Run that step after this one.
for (const r of rows) if (!r.pinned && !profiles.has(r) && r.v.some((v,i)=>v.ground>(r.target||r.Y)[i]-.02)) {
  const p=coarse(simplify(r.d,r.Y,.03));
  profiles.set(r,p);r.target=sample(p,r.d);
}
const out={},stats={banks,met,pinned:deckPins.size,roads:rows.length,profiles:profiles.size};
const keys=new Set(),ambiguous=new Set();
for (const r of rows) {
  const k=deckKey(r.P,r);
  if (keys.has(k)) ambiguous.add(k);
  keys.add(k);
}
for (const [r,fine] of profiles) {
  const p=r.constrained ? fine : coarse(fine);
  if(r.pinned && !r.constrained) throw Error('Locally fitted grade at '+deckKey(r.P,r));
  const key=deckKey(r.P,r);
  if (ambiguous.has(key)) throw Error('Indistinguishable roads '+key);
  const y=[];
  y.length=r.Y.length;
  applyProfile(r.P,y,p);
  if (y.some((v,i)=>!Number.isFinite(v) || Math.abs(v-r.target[i])>.015))
    throw Error('Profile mismatch '+key);
  if (r.met && inspectProfile(r.d,y).peak>.12) console.warn('Steep beside a fitted ramp '+key+' '+inspectProfile(r.d,y).peak.toFixed(3));
  if (r.constrained && !r.met && inspectProfile(r.d,y).peak>.10) throw Error('Steep ramp '+key);
  out[key]=p;
}
for (const [name,get] of [['original',r=>r.original],['fitted',r=>inspectProfile(r.d,r.target||r.Y)]]) {
  const count=stats[name]={steep:0,kinks:0};
  for (const r of rows) {
    const s=get(r);
    count.steep+=s.steep;count.kinks+=s.kinks;
  }
}
// Steps between points, in 0.1 m and 1 cm, are a third of the size of absolute millimetres.
const steps={};
for (const k in out) steps[k]=out[k].map((v,i,p)=>(v-(i>1?p[i-2]:0))/(i%2?10:100));
const data='// Generated by scripts/build-deck-profiles.mjs. Heights estimated.\nconst grades='+JSON.stringify(steps)+
  ';\nfor (const k in grades) for (let i=0,p=grades[k];i<p.length;i++) p[i]=p[i]*(i%2?10:100)+(i>1?p[i-2]:0);\nexport default grades;\n';
const root=path.resolve(import.meta.dirname,'..'),to=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
const dest=path.join(to ? path.resolve(to) : root,'public/structs/grades.js');
if (write) { fs.mkdirSync(path.dirname(dest),{recursive:true}); fs.writeFileSync(dest,data); }
else if (check && fs.readFileSync(dest,'utf8')!==data) throw Error('Rebuild profiles');
console.log(JSON.stringify({...stats,bytes:data.length}));
